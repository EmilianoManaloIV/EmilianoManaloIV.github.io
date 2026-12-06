import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { companionMatches, discussionUrl, hasGardenLabel } from "./garden.mjs";
import { AMODEUS } from "./studio-jobs.mjs";
import { escapeHtml } from "./render.mjs";
import {
  CHANNELS, COVER, DISCORD_BOT_UNVERIFIED, DISCORD_DESTINATION_UNVERIFIED, PHOTO_LIMITS, WAIT_FOR_GARDEN_PHOTO, WAIT_FOR_DISCORD, WAIT_FOR_GALLERY, WAIT_FOR_PROJECT_PHOTO,
  coverImage, revisionMarker, runSocial, socialKind, socialPath, wantsDiscord, wantsLinkedInGallery, wantsSocial,
} from "./social.mjs";

const SITE = "https://emilianomanaloiv.github.io";
const REPO = "EmilianoManaloIV/EmilianoManaloIV.github.io";
const STATE_BRANCH = "social-publishing-state";
const BUFFER_API = "https://api.buffer.com";
const SERVICES = { linkedin: "linkedin", x: "twitter", instagram: "instagram" };
const NAMES = { linkedin: "LinkedIn", x: "X", instagram: "Instagram", discord: "Discord" };
const CURRENT_DISCUSSION = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    discussion(number: $number) {
      number title body createdAt updatedAt author { login } category { name }
      labels(first: 100, after: $after) { pageInfo { hasNextPage endCursor } nodes { name } }
    }
  }
}`;
const BUFFER_CHANNELS = `query($organization: OrganizationId!) {
  channels(input: { organizationId: $organization }) { id service type isDisconnected }
}`;
const CREATE_POST = `mutation($input: CreatePostInput!) {
  createPost(input: $input) {
    __typename
    ... on PostActionSuccess { post { id } }
    ... on InvalidInputError { message }
  }
}`;
class PublishingError extends Error {}

function reportLine(post, channel, status, message) {
  const heading = `Discussion #${post.number}${channel ? " · " + NAMES[channel] : ""}${": " + status}`;
  if (!message) return "- " + heading + "\n";
  const card = message.photos?.length ? undefined : message.linkAttachment;
  const photo = card?.thumbnail ?? message.image;
  const photos = (message.photos ?? (photo ? [photo] : [])).slice(0, PHOTO_LIMITS[channel] ?? 1);
  const format = channel === "instagram" && !photos.length && post.kind === "garden" ? WAIT_FOR_GARDEN_PHOTO
    : post.kind === "project" && channel === "instagram" && !photos.length ? WAIT_FOR_PROJECT_PHOTO
    : card ? "Link card" : photos.length > 1 ? `Photo gallery (${photos.length})` : photos.length ? "Single photo" : "Text and link";
  const images = photos.map(({ url }, index) => `![${NAMES[channel]} ${card ? "card thumbnail" : "image " + (index + 1)}](${url})`).join("\n\n");
  const link = card ? `\n\n<strong>Link card:</strong> <a href="${escapeHtml(card.url)}">${escapeHtml(card.title)}</a>`
    + (card.description ? `<p>${escapeHtml(card.description)}</p>` : "") : "";
  const rolePreview = message.role ? "**Notification role:** " + escapeHtml(message.role) + "\n\n" : "";
  const actions = message.discussion ? "\n\n[Read in the Garden](" + card.url + ") · [Discuss this entry](" + message.discussion + ")" : "";
  return "### " + heading + "\n\n" + rolePreview + "**Format:** " + format + "\n\n<pre>" + escapeHtml(message.text) + "</pre>" + link + actions + "\n\n" + images + "\n\n";
}

function githubClient(auth, request) {
  return async (path, body, method = body ? "POST" : "GET") => {
    const response = await request("https://api.github.com" + path, {
      method,
      headers: {
        Authorization: "Bearer " + auth, Accept: "application/vnd.github+json", "Content-Type": "application/json",
      },
      ...(body && { body: JSON.stringify(body) }),
    });
    if (response.status === 404 && method === "GET") return null;
    if (!response.ok) throw new PublishingError("GitHub publishing request returned HTTP " + response.status);
    return response.json();
  };
}

async function loadState(github, number, legacyNumber) {
  const path = `/repos/${REPO}/contents/${number}.json`;
  const file = await github(path + "?ref=" + STATE_BRANCH);
  let sha = file?.sha;
  const entries = file ? JSON.parse(Buffer.from(file.content, "base64").toString("utf8")) : {};
  if (!entries || Array.isArray(entries) || typeof entries !== "object" ||
      Object.values(entries).some((entry) => !["pending", "rejected", "accepted", "not_sent"].includes(entry?.status))) {
    throw new PublishingError("Invalid publishing status for discussion #" + number);
  }

  const state = { entries, async save(channel, result) {
    const next = { ...entries, [channel]: result };
    const saved = await github(path, {
      branch: STATE_BRANCH,
      sha,
      message: `Record ${channel} publishing status for discussion #${number}`,
      content: Buffer.from(JSON.stringify(next, null, 2) + "\n").toString("base64"),
    }, "PUT");
    sha = saved.content.sha;
    entries[channel] = result;
  } };
  if (legacyNumber) {
    const legacy = await loadState(github, legacyNumber);
    for (const [channel, result] of Object.entries(legacy.entries)) {
      if ((!entries[channel] || entries[channel].status === "not_sent") && result.status !== "not_sent") {
        await state.save(channel, result);
      }
    }
  }
  return state;
}

async function eligibility(post, channel, github, request, sharedLabelRequired = false) {
  const [owner, name] = REPO.split("/");
  let after = null;
  let discussion;
  let social = false;
  let gallery = false;
  let gardenPublished = false;
  do {
    const { data, errors } = await github("/graphql", {
      query: CURRENT_DISCUSSION, variables: { owner, name, number: post.number, after },
    });
    if (errors || !data?.repository) throw new PublishingError("Could not verify the discussion label");
    discussion = data.repository.discussion;
    if (!discussion || discussion.number !== post.number) return "discussion removed or renamed";
    const kind = socialKind(discussion);
    if (!kind) return "discussion no longer eligible";
    if (kind !== (post.kind ?? "rd")) return "discussion moved or renamed";
    if (post.kind === "garden") {
      if (!companionMatches(discussion, { id: post.gardenId, slug: post.slug })) return "Garden companion changed";
      gardenPublished ||= hasGardenLabel(discussion);
    }
    if (SITE + socialPath({ ...discussion, kind }) !== post.url) return "discussion moved or renamed";
    social ||= channel === "discord" && !sharedLabelRequired ? wantsDiscord(discussion) : wantsSocial(discussion);
    gallery ||= wantsLinkedInGallery(discussion);
    if (social && (channel !== "linkedin" || gallery) && (!post.gardenDiscussionSource || gardenPublished)) break;
    const { pageInfo } = discussion.labels;
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (after);
  if (!social || (post.gardenDiscussionSource && !gardenPublished)) return "discussion no longer eligible";
  if ((discussion.updatedAt ?? discussion.createdAt) !== post.updatedAt) return "waiting for live page";
  if (channel === "linkedin" && gallery !== (post.linkedinGallery === true)) return WAIT_FOR_GALLERY;
  const canonical = `<link rel="canonical" href="${post.url}">`;
  try {
    const page = await request(post.url);
    if (page.ok) {
      const html = await page.text();
      if (html.includes(canonical) && html.includes(revisionMarker(post.revision))) return "ready";
    }
  } catch {
    // Pages can take time to serve a new deployment. A later run will check again.
  }
  return "waiting for live page";
}

async function liveImage({ url }, request) {
  try {
    const photo = await request(url, { method: "HEAD" });
    const type = url.endsWith(".png") ? "image/png" : "image/jpeg";
    return photo.ok && photo.headers.get("content-type")?.split(";")[0] === type;
  } catch {
    return false;
  }
}

function bufferClient({ key, organization, channelIds }, request) {
  const queryBuffer = async (query, variables) => {
    const response = await request(BUFFER_API, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw new Error("Buffer returned HTTP " + response.status);
    return response.json();
  };
  let channels;

  const reject = (reason) => ({ rejection: { status: "rejected", reason } });
  async function availablePhotos(photos, limit) {
    const reachable = await Promise.all(photos.map(async (photo) => await liveImage(photo, request) ? photo : null));
    return reachable.filter(Boolean).slice(0, limit);
  }
  async function prepare(channel, { text, image, photos = image ? [image] : [], linkAttachment }, post) {
    const needsProjectPhoto = channel === "instagram" && ["project", "garden"].includes(post.kind);
    const projectPhotos = needsProjectPhoto ? await availablePhotos(photos, PHOTO_LIMITS.instagram) : null;
    if (projectPhotos?.length === 0) return { waiting: post.kind === "garden" ? WAIT_FOR_GARDEN_PHOTO : WAIT_FOR_PROJECT_PHOTO };
    const channelId = channelIds[channel];
    const input = { channelId, text, assets: [], mode: "shareNow", schedulingType: "automatic", needsApproval: false };
    try {
      channels ??= queryBuffer(BUFFER_CHANNELS, { organization }).then((response) => response.data?.channels);
      const connection = (await channels)?.find(({ id, service }) => id === channelId && service === SERVICES[channel]);
      if (!connection || connection.isDisconnected) {
        return reject("Check the configured Buffer channel and its connection.");
      }
      if (channel === "instagram" && connection.type === "profile") {
        return reject("Instagram automatic publishing needs a professional connection.");
      }
      const available = projectPhotos ?? await availablePhotos(photos, PHOTO_LIMITS[channel]);
      if (channel === "linkedin" && !available.length) {
        const { thumbnail, ...card } = linkAttachment;
        // In gallery mode, an unavailable thumbnail was already checked with the other photos.
        if (!photos.length && thumbnail && await liveImage(thumbnail, request)) card.thumbnail = thumbnail;
        input.metadata = { linkedin: { linkAttachment: card } };
      } else if (channel === "instagram") {
        if (!available.length) {
          const fallback = coverImage(SITE);
          if (photos.some(({ url }) => url === fallback.url) || !(await liveImage(fallback, request))) {
            return reject("The Instagram JPEG and fallback are unavailable on the live site.");
          }
          available.push(fallback);
        }
        input.metadata = { instagram: { type: "post", shouldShareToFeed: true } };
      }
      input.assets = available.map(({ url, alt }) => ({ image: { url, ...(alt && { metadata: { altText: alt } }) } }));
    } catch {
      return reject("Could not verify the Buffer channel or live image.");
    }
    return { input };
  }
  async function send(input, checkEligibility) {
    let response = await queryBuffer(CREATE_POST, { input });
    const card = input.metadata?.linkedin?.linkAttachment;
    const failure = response.data?.createPost;
    // An explicit input rejection confirms there is no post to duplicate.
    if (card?.thumbnail && !response.errors?.length && failure?.__typename === "InvalidInputError" &&
        /thumbnail/i.test(failure.message)) {
      const eligibility = await checkEligibility();
      if (eligibility !== "ready") return { status: "not_sent", reason: eligibility };
      const { thumbnail, ...linkAttachment } = card;
      response = await queryBuffer(CREATE_POST, { input: { ...input, metadata: { linkedin: { linkAttachment } } } });
    }
    const result = response.data?.createPost;
    if (result?.__typename === "PostActionSuccess" && result.post?.id) {
      return { status: "accepted", bufferId: result.post.id };
    }
    if (["InvalidInputError", "LimitReachedError"].includes(result?.__typename) && !response.errors?.length) {
      return { status: "rejected", reason: "Buffer declined the create-post request." };
    }
    throw new Error("Could not confirm the Buffer submission");
  }
  return { prepare, send };
}

const DISCORD_DESTINATION = { guild: "1576818387529637888", channel: "1576818436602990672" };

const DISCORD_API = "https://discord.com/api/v10";
const PING_ROLES = { rd: "R&D Updates", project: "Project Updates" };
const snowflake = (id) => typeof id === "string" && /^\d{17,20}$/.test(id);
const roleKind = (kind) => kind === "project" ? "project" : "rd";

function discordRoles(value) {
  if (!value) return null;
  try {
    const { rd, project } = JSON.parse(value);
    if (snowflake(rd) && snowflake(project) && rd !== project &&
        ![rd, project].includes(DISCORD_DESTINATION.guild)) return { rd, project };
  } catch {
    // Configuration errors must never echo input.
  }
  throw new PublishingError("Set DISCORD_PING_ROLES to distinct Studio R&D and Project role IDs");
}

async function checkDiscordBot(roleId, kind, headers, request) {
  const get = (path) => request(DISCORD_API + path, { headers }).then((response) => response.ok ? response.json() : null);
  const [bot, role, channel] = await Promise.all([
    get("/users/@me"),
    roleId ? get("/guilds/" + DISCORD_DESTINATION.guild + "/roles/" + roleId) : null,
    get("/channels/" + DISCORD_DESTINATION.channel),
  ]).catch(() => []);
  if (bot?.bot !== true || (kind === "garden" ? bot.id !== AMODEUS : bot.username !== "Amodeus" || !snowflake(bot.id)) ||
      (roleId && (role?.id !== roleId || role.name !== PING_ROLES[roleKind(kind)] || role.permissions !== "0" || role.mentionable !== false)) ||
      channel?.id !== DISCORD_DESTINATION.channel || channel.guild_id !== DISCORD_DESTINATION.guild) return null;
  if (!Array.isArray(channel.permission_overwrites)) return null;
  const overwrite = channel.permission_overwrites.find(({ type, id }) => type === 1 && id === bot.id);
  const scopes = roleId ? 150528n : 19456n; // View Channel, Send Messages, Embed Links, Mention Everyone.
  return overwrite && /^\d+$/.test(overwrite.allow) && (BigInt(overwrite.allow) & scopes) === scopes &&
    (kind !== "garden" || (typeof overwrite.deny === "string" && /^\d+$/.test(overwrite.deny) && (BigInt(overwrite.deny) & scopes) === 0n)) ? bot.id : null;
}

function discordPreview(post, role) {
  const clip = (text, limit) => text.length > limit ? text.slice(0, limit - 1).toWellFormed() + "…" : text;
  const thumbnail = post.images?.x ?? post.images?.linkedin;
  return { discord: {
    text: post.kind === "garden" ? "Virtual Garden" : post.kind === "project" ? "Projects" : "R&D",
    ...(post.kind === "garden" && { discussion: discussionUrl(post.number) }),
    ...(role && { role: PING_ROLES[roleKind(post.kind)] }),
    linkAttachment: {
      url: post.url, title: clip(post.title, 256), description: clip(post.summary ?? "", 450), thumbnail,
    },
  } };
}

function discordClient(webhook, botToken, roleFor, request) {
  return {
    async prepare(_channel, { text, linkAttachment, discussion }, post) {
      const { title, description, url, thumbnail } = linkAttachment;
      const embed = { title, url, color: 0x45e8a2, footer: { text }, ...(description && { description }) };
      if (thumbnail && await liveImage(thumbnail, request)) embed.image = { url: thumbnail.url };
      if (discussion) embed.fields = [{ name: "Garden entry", value: "[Read in the Garden](" + url + ") · [Discuss this entry](" + discussion + ")" }];
      const roleId = roleFor(post);
      const mentions = roleId ? { content: `<@&${roleId}>` } : {};
      const allowed_mentions = { parse: [], ...(roleId && { roles: [roleId] }) };
      const message = { ...mentions, allowed_mentions, embeds: [embed] };
      return { input: { message, roleId, kind: discussion ? "garden" : roleKind(post.kind), useBot: Boolean(roleId || discussion) } };
    },
    async send({ message: input, roleId, kind, useBot }, recheck) {
      const headers = { "Content-Type": "application/json" };
      let url = webhook + "?wait=true";
      let botId;
      if (useBot) {
        headers.Authorization = "Bot " + botToken;
        botId = await checkDiscordBot(roleId, kind, headers, request);
        if (!botId) return { status: "not_sent", reason: DISCORD_BOT_UNVERIFIED };
        const eligibility = await recheck();
        if (eligibility !== "ready") return { status: "not_sent", reason: eligibility };
        url = DISCORD_API + "/channels/" + DISCORD_DESTINATION.channel + "/messages";
      } else {
        // Check after the claim and final page lookup so a webhook move cannot reuse an earlier check.
        const info = await request(webhook).then((response) => response.ok ? response.json() : null).catch(() => null);
        if (info?.type !== 1 || info.guild_id !== DISCORD_DESTINATION.guild || info.channel_id !== DISCORD_DESTINATION.channel) {
          return { status: "not_sent", reason: DISCORD_DESTINATION_UNVERIFIED };
        }
      }
      const response = await request(url, { method: "POST", headers, body: JSON.stringify(input) });
      if (response.status === 429) return { status: "not_sent", reason: WAIT_FOR_DISCORD };
      if ([400, 401, 403, 404].includes(response.status)) {
        return { status: "rejected", reason: useBot ? "Discord declined the Amodeus bot request." : "Discord declined the webhook request." };
      }
      if (response.ok) {
        const message = await response.json();
        if (snowflake(message?.id)) {
          if (message.channel_id === DISCORD_DESTINATION.channel) {
            if (useBot && (message.author?.id !== botId || (roleId ? message.mention_roles?.length !== 1 || message.mention_roles[0] !== roleId : message.mention_roles?.length !== 0))) {
              return { status: "pending", discordId: message.id, reason: "Discord delivered the announcement but did not confirm the expected sender and mentions." };
            }
            return { status: "accepted", discordId: message.id, ...(roleId && { roleId }) };
          }
          if (typeof message.channel_id === "string" && /^\d{17,20}$/.test(message.channel_id)) {
            return { status: "pending", reason: "Discord confirmed delivery to a different channel; check the recorded message ID.",
              discordId: message.id, deliveredChannelId: message.channel_id };
          }
        }
      }
      throw new Error("Could not confirm the Discord submission");
    },
  };
}

function requireProduction(env) {
  if (env.GITHUB_ACTIONS !== "true" || env.GITHUB_REPOSITORY !== REPO || env.GITHUB_REF !== "refs/heads/main") {
    throw new PublishingError("Social publishing requires this repository's production workflow");
  }
}

const makeRequest = (fetch) => (url, options) =>
  fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(15000) });

// Entry point shared with the mock integration test. Production endpoints are fixed.
export async function publishSocial(posts, env, { fetch = globalThis.fetch, report } = {}) {
  if (env.PAGES_DEPLOYED !== "success") return true;
  posts = posts.filter((post) => post.buffer !== false);
  validatePosts(posts);
  const enabled = env.SOCIAL_PUBLISH === "true";
  let channelIds;
  const gardenEnabled = enabled && env.GARDEN_PUBLISH === "true";
  if (posts.some((post) => post.kind === "garden" ? gardenEnabled : enabled)) {
    requireProduction(env);
    try {
      channelIds = JSON.parse(env.BUFFER_CHANNEL_IDS || "{}");
    } catch {
      throw new PublishingError("BUFFER_CHANNEL_IDS must be a JSON object");
    }
    if (!env.BUFFER_API_KEY || !env.BUFFER_ORGANIZATION_ID || !env.GITHUB_TOKEN ||
        !CHANNELS.every((channel) => typeof channelIds?.[channel] === "string" && channelIds[channel].trim())) {
      throw new PublishingError("Configure the Buffer key, organization and three channel IDs before enabling social publishing");
    }
  }

  const request = makeRequest(fetch);
  const github = githubClient(env.GITHUB_TOKEN, request);
  return runSocial({
    posts, enabled, gardenEnabled, report, channelIds,
    eligible: (post, channel) => eligibility(post, channel, github, request),
    loadState: (number, legacyNumber) => loadState(github, number, legacyNumber),
    ...bufferClient({ key: env.BUFFER_API_KEY, organization: env.BUFFER_ORGANIZATION_ID, channelIds }, request),
  });
}

function validatePosts(posts) {
  for (const post of posts) {
    const prefix = SITE + socialPath(post);
    const garden = post.kind === "garden";
    const key = (value) => typeof value === "string" && value.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
    const localPhoto = (photo, pattern) => typeof photo?.url === "string" &&
      photo.url.startsWith(prefix) && pattern.test(photo.url.slice(prefix.length));
    const optionalPhotos = [post.images?.linkedin, post.images?.x].filter(Boolean);
    const galleryEntries = Object.entries(post.galleries ?? {});
    const validGalleries = galleryEntries.every(([channel, photos]) => CHANNELS.includes(channel) &&
      Array.isArray(photos) && photos.length > 0 && photos.length <= 20 &&
      new Set(photos.map((photo) => photo?.url)).size === photos.length &&
      photos.every((photo) => localPhoto(photo, channel === "instagram" ? /^social-[a-f0-9]{64}\.jpg$/ : /^social-[a-f0-9]{64}\.(jpg|png)$/)));
    const instagramImage = localPhoto(post.image, /^social-[a-f0-9]{64}\.jpg$/) ||
      (post.kind === "project" || garden ? post.image === undefined : post.image?.url === SITE + COVER);
    if (![undefined, "project", "garden"].includes(post.kind) ||
        (garden && (!key(post.slug) || !key(post.gardenId) || typeof post.gardenDiscussionSource !== "boolean")) || !Number.isSafeInteger(post.number) || post.number < 1 ||
        !/^[a-f0-9]{64}$/.test(post.revision) || !Number.isFinite(Date.parse(post.updatedAt)) ||
        prefix !== post.url ||
        !instagramImage ||
        !optionalPhotos.every((photo) => localPhoto(photo, /^social-[a-f0-9]{64}\.(jpg|png)$/)) ||
        !validGalleries || (post.linkedinGallery !== undefined && typeof post.linkedinGallery !== "boolean") ||
        ![undefined, true].includes(post.discord) ||
        (post.buffer !== undefined && (post.buffer !== false || post.discord !== true))) {
      throw new PublishingError("Invalid article or image URL in the social manifest");
    }
  }
}

export async function publishDiscord(posts, env, { fetch = globalThis.fetch, report } = {}) {
  if (env.PAGES_DEPLOYED !== "success") return true;
  const selected = posts.filter((post) => post.discord === true);
  validatePosts(selected);
  const enabled = env.DISCORD_PUBLISH === "true";
  const webhook = env.DISCORD_WEBHOOK_URL ?? "";
  const gardenEnabled = enabled && env.GARDEN_PUBLISH === "true";
  const liveGarden = gardenEnabled && selected.some((post) => post.kind === "garden");
  const roles = selected.some((post) => post.buffer !== false) ? discordRoles(env.DISCORD_PING_ROLES) : null;
  const roleFor = (post) => post.buffer === false ? null : roles?.[roleKind(post.kind)];
  const liveOthers = enabled && selected.some((post) => post.kind !== "garden");
  if (liveOthers || liveGarden) {
    requireProduction(env);
    if ((liveGarden || selected.some((post) => post.kind !== "garden" && roleFor(post))) && !env.DISCORD_BOT_TOKEN) throw new PublishingError("Save the Amodeus token as DISCORD_BOT_TOKEN");
    if (!env.GITHUB_TOKEN || (liveOthers && !/^https:\/\/discord\.com\/api\/webhooks\/[0-9]+\/[A-Za-z0-9_-]+$/.test(webhook))) {
      throw new PublishingError("Configure the Studio webhook secret before enabling Discord publishing");
    }
  }
  const request = makeRequest(fetch);
  const github = githubClient(env.GITHUB_TOKEN, request);
  return runSocial({
    posts: selected, enabled, gardenEnabled, report, channels: ["discord"],
    messagesFor: (post) => discordPreview(post, roleFor(post)),
    channelIds: { discord: DISCORD_DESTINATION.channel },
    eligible: (post, channel) => eligibility(post, channel, github, request, !!roleFor(post)),
    loadState: (number, legacyNumber) => loadState(github, number, legacyNumber),
    ...discordClient(webhook, env.DISCORD_BOT_TOKEN, roleFor, request),
  });
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const summary = process.env.GITHUB_STEP_SUMMARY;
  const output = (text) => summary ? appendFileSync(summary, text) : process.stdout.write(text);
  try {
    const posts = JSON.parse(readFileSync(process.argv[2], "utf8"));
    const discord = process.argv[3] === "--discord";
    output(discord ? "## Discord announcements\n\n" : "## Social announcements\n\n");
    if (!posts.some((post) => discord ? post.discord === true : post.buffer !== false)) {
      output("No tagged R&D, Project or Garden entries in this deployment.\n");
    }
    const publish = discord ? publishDiscord : publishSocial;
    const done = await publish(posts, process.env, {
      report: (...args) => output(reportLine(...args)),
    });
    if (!done) process.exitCode = 1;
  } catch (error) {
    // API response bodies and credentials belong in neither the job summary nor logs.
    const message = error instanceof PublishingError ? error.message : "Check the job configuration and status branch before retrying.";
    output("Social publishing stopped. " + message + "\n");
    console.error("Social publishing stopped. " + message);
    process.exitCode = 1;
  }
}
