import { pathToFileURL } from "node:url";

const REPO = "EmilianoManaloIV/EmilianoManaloIV.github.io";
const STATE_BRANCH = "social-publishing-state";
const STATE_URL = `https://api.github.com/repos/${REPO}/contents/studio-jobs.json`;
const DISCORD_API = "https://discord.com/api/v10";
export const AMODEUS = "1576862150499242056";
const JOB_CHANNEL_PERMISSIONS = 3072n; // View Channel and Send Messages.
const STUDIO_GUILD = "1576818387529637888";
const MAX_JOBS = 5;
const SUPPRESS_EMBEDS = 4;
const CURRENT_EDITION = "current-openings";

const BOARDS = {
  riotgames: "Riot Games",
  naughtydog: "Naughty Dog",
  sonyinteractiveentertainmentglobal: "Sony Interactive Entertainment",
  scopely: "Scopely",
  crystaldynamics: "Crystal Dynamics",
  absurdventures: "Absurd Ventures",
};
const FEEDS = {
  // Only the two deleted webhook editions can be withdrawn for this cutover (task 0024).
  software: { channel: "software-jobs", id: "1576835792121233548", replaceableMessageId: "1577023743870636167" },
  technicalArt: { channel: "technical-art-jobs", id: "1576835836706693140", replaceableMessageId: "1577023756990152848" },
};
const LOCAL = /^(?:united states, )?(?:los angeles(?: county)?|hollywood|santa monica|culver city|burbank|glendale|pasadena|el segundo|long beach|playa vista|west hollywood|beverly hills|manhattan beach|sherman oaks|woodland hills|santa clarita|orange county|irvine|aliso viejo|anaheim|costa mesa|fullerton|huntington beach|laguna beach|lake forest|newport beach|santa ana|tustin)(?:, (?:ca|california|usa|united states))(?:, (?:usa|united states))?$/i;
const US_REMOTE = /^(?:remote(?: based|\/flexible)?[ ,/-]+(?:u\.?s\.?a?\.?|united states)|remote \((?:u\.?s\.?a?\.?|united states)\)|(?:u\.?s\.?a?\.?|united states)[ ,/-]+remote(?: based)?)$/i;
const TECHNICAL_ART = /\b(?:tech(?:nical)? (?:artists?|art interns?(?:hips)?|animators?)|(?:rigging|shader|pipeline) artists?|(?:rigging|pipeline) (?:td|technical directors?)|technical (?:game )?(?:designers?|design interns?)|game designers?, technical)\b/i;
const VFX = /\b(?:vfx|visual effects) (?:artists?|artist interns?|interns?)\b/i;
const SCREEN_PRODUCTION = /\b(?:feature films?|animated (?:films?|series|features?)|television|tv|live[- ]action)\b/i;
const SOFTWARE = /\b(?:(?:software(?: development)?|data|machine learning|anti[- ]cheat|gameplay|graphics|rendering|engine|tools|pipeline(?: tools)?|backend|back[- ]end|frontend|front[- ]end|full[- ]stack|firmware|application security|software security|site reliability|devops) (?:engineer(?:s|ing)?|developers?|programmers?)|(?:game|gameplay|graphics|rendering|tools|engine) programmers?|data scientists?|data science interns?|engineers?, game systems|sdet)\b/i;
const EARLY = /\b(?:interns?(?:hips)?|junior|jr\.?|associate|entry[- ]level|early[- ]career|new[- ]grad(?:uate)?s?|graduate engineer|(?:engineer|developer|programmer|artist) i)\b/i;
const SENIOR = /\b(?:senior|sr\.?|lead|staff|principal|(?:engineer|developer|programmer|artist) (?:iii|iv|v))\b/i;
const SNOWFLAKE = /^\d{17,20}$/;
const SHA = /^[a-f0-9]{40}$/;

class JobFeedError extends Error {}

// Trust only the location label and role title supplied by the board (task 0020).
function category(board, title, location) {
  const locations = location.replace(/[–—]/g, "-").split(";").map((part) => part.trim());
  if (!locations.some((part) => part === "Los Angeles" ||
    (board === "absurdventures" && part === "Santa Monica") ||
    LOCAL.test(board === "scopely" ? part.replace(/^US - /i, "") : part) ||
    US_REMOTE.test(part))) return null;
  if (/\b(?:manager|vice president|head of|chief|recruiter|producer|coordinator|talent acquisition)\b/i.test(title)) return null;
  if (TECHNICAL_ART.test(title) || (VFX.test(title) && !SCREEN_PRODUCTION.test(title))) return "technicalArt";
  if (SOFTWARE.test(title) && !/\bdirector\b/i.test(title)) return "software";
  return null;
}

function officialLink(board, id, value) {
  const greenhouse = `/${board}/jobs/${id}`;
  const riot = `/en/work-with-us/job/${id}`;
  if (value === `https://www.riotgames.com${riot}` ||
      value === `https://www.riotgames.com${riot}?gh_jid=${id}`) {
    return board === "riotgames" ? value : null;
  }
  for (const host of ["job-boards.greenhouse.io", "boards.greenhouse.io"]) {
    const url = `https://${host}${greenhouse}`;
    if (value === url || value === `${url}?gh_jid=${id}`) return url;
  }
  return null;
}

function cleanText(value) {
  return value.replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim();
}

const validId = (id) => Number.isSafeInteger(id) && id > 0;

function boardSnapshot(board, data) {
  if (!Array.isArray(data?.jobs) || data.meta?.total !== data.jobs.length ||
      data.jobs.some((job) => !validId(job?.id) || (job.internal_job_id !== null && !validId(job.internal_job_id)) ||
        typeof job.title !== "string" ||
        typeof job.location?.name !== "string" || typeof job.absolute_url !== "string")) {
    throw new JobFeedError("incomplete Greenhouse response");
  }

  const ids = new Set();
  const jobs = new Map();
  for (const job of data.jobs) {
    if (job.internal_job_id === null) continue; // Greenhouse prospect form, not an open requisition.
    ids.add(job.internal_job_id);
    const title = cleanText(job.title);
    const location = cleanText(job.location.name);
    const feed = category(board, title, location);
    const url = officialLink(board, job.id, job.absolute_url);
    if (!feed || !url || jobs.has(job.internal_job_id)) continue;
    const priority = SENIOR.test(title) ? 2 : EARLY.test(title) ? 0 : 1;
    jobs.set(job.internal_job_id, { key: `${board}:${job.internal_job_id}`, title, location, feed, url, priority, employer: BOARDS[board] });
  }
  return { board, ids: [...ids], jobs: [...jobs.values()] };
}

function markdown(text, limit) {
  // The verified application URL is the only clickable link in a listing.
  const plain = text.replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+|\b(?:mailto|tel):\S+/gi, "[link removed]")
    .replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi, (domain) => domain.replaceAll(".", ".\u200B"));
  const clipped = plain.length > limit ? plain.slice(0, limit - 1).toWellFormed() + "…" : plain;
  return clipped.replace(/[\\`*_~|<>\[\]]/g, "\\$&");
}

function digest(feed, jobs, current) {
  const heading = current ? "Currently open in Studio" : "New Studio openings";
  let content = `${heading} · #${FEEDS[feed].channel}`;
  const keys = [];
  // Stable sort preserves source order within each career level.
  for (const job of jobs.filter((job) => job.feed === feed).sort((a, b) => a.priority - b.priority)) {
    if (keys.length === MAX_JOBS) break;
    const line = `\n• ${job.employer} — ${markdown(job.title, 105)} — ${markdown(job.location, 75)}\n<${job.url}>`;
    if (content.length + line.length > 2000) break;
    keys.push(job.key);
    content += line;
  }
  return { keys, content };
}

// Never relay network exceptions, response bodies or request URLs into the logs.
function http(fetch) {
  return async (url, operation, options) => {
    try {
      return await fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(15000) });
    } catch {
      throw new JobFeedError(`${operation} request failed`);
    }
  };
}

async function jsonResponse(response, operation) {
  if (!response.ok) throw new JobFeedError(`${operation} returned HTTP ${response.status}`);
  try {
    return await response.json();
  } catch {
    throw new JobFeedError(`${operation} returned invalid JSON`);
  }
}

function liveDiscordHeaders(env) {
  if (env.GITHUB_ACTIONS !== "true" || env.GITHUB_REPOSITORY !== REPO || env.GITHUB_REF !== "refs/heads/main") {
    throw new JobFeedError("Live Studio jobs require this repository's main workflow");
  }
  if (!env.GITHUB_TOKEN) throw new JobFeedError("GITHUB_TOKEN is required for Studio jobs state");
  if (!env.DISCORD_BOT_TOKEN) throw new JobFeedError("Save the Amodeus token as DISCORD_BOT_TOKEN");
  return { Authorization: "Bot " + env.DISCORD_BOT_TOKEN, "Content-Type": "application/json" };
}

function parseState(file) {
  try {
    if (file?.type !== "file" || file.encoding !== "base64" || !SHA.test(file.sha) || !file.content) throw new Error();
    const state = JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
    const { baselines, deliveries } = state;
    const keyPattern = /^[a-z0-9]+:[1-9]\d*$/;
    if (state.version !== 1 || !baselines || typeof baselines !== "object" || Array.isArray(baselines) ||
        Object.values(baselines).some((ids) => !Array.isArray(ids) || !ids.every(validId)) ||
        !Array.isArray(deliveries) || deliveries.some((entry) => !entry ||
          !Object.hasOwn(FEEDS, entry.feed) || !Array.isArray(entry.keys) || !entry.keys.length ||
          entry.keys.some((key) => typeof key !== "string" || !keyPattern.test(key)) ||
          !["pending", "sent"].includes(entry.status) ||
          (entry.edition !== undefined && entry.edition !== CURRENT_EDITION) ||
          (entry.withdrawnAt !== undefined && (entry.edition !== CURRENT_EDITION || entry.status !== "sent" ||
            entry.channelId !== FEEDS[entry.feed].id || entry.messageId !== FEEDS[entry.feed].replaceableMessageId ||
            typeof entry.withdrawnAt !== "string" ||
            !(Date.parse(entry.withdrawnAt) >= Date.parse(entry.deliveredAt)))) ||
          typeof entry.claimedAt !== "string" || !Number.isFinite(Date.parse(entry.claimedAt)) ||
          (entry.status === "sent" && (!SNOWFLAKE.test(entry.messageId) ||
            !Number.isFinite(Date.parse(entry.deliveredAt)))))) throw new Error();
    return state;
  } catch {
    throw new JobFeedError("Invalid Studio jobs state file");
  }
}

async function openState(request, token) {
  const headers = {
    Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json",
  };
  const response = await request(`${STATE_URL}?ref=${STATE_BRANCH}`, "Read Studio jobs state", { headers });
  const file = response.status === 404 ? null : await jsonResponse(response, "Read Studio jobs state");
  const state = response.status === 404 ? { version: 1, baselines: {}, deliveries: [] } : parseState(file);
  let sha = file?.sha;
  return { state, async save(message) {
    const content = JSON.stringify(state) + "\n";
    if (Buffer.byteLength(content) > 1_000_000) throw new JobFeedError("Studio jobs state exceeds the Contents API read limit");
    const saved = await jsonResponse(await request(STATE_URL, "Write Studio jobs state", {
      method: "PUT", headers, body: JSON.stringify({
        branch: STATE_BRANCH, sha, message, content: Buffer.from(content).toString("base64"),
      }),
    }), "Write Studio jobs state");
    if (!SHA.test(saved?.content?.sha)) throw new JobFeedError("GitHub did not confirm the Studio jobs state write");
    sha = saved.content.sha;
  } };
}

async function checkBot(request, headers) {
  const operation = "Verify Amodeus identity";
  const bot = await jsonResponse(await request(DISCORD_API + "/users/@me", operation, { headers }), operation);
  if (bot?.id !== AMODEUS || bot.bot !== true) throw new JobFeedError("Discord token does not belong to Amodeus");
}

async function checkDestination(request, headers, channel) {
  const operation = "Verify Discord job channel";
  const info = await jsonResponse(await request(DISCORD_API + "/channels/" + channel, operation, { headers }), operation);
  if (info?.id !== channel || info.guild_id !== STUDIO_GUILD || info.type !== 0) {
    throw new JobFeedError("Discord channel does not match the configured Studio destination");
  }
  const override = Array.isArray(info.permission_overwrites) &&
    info.permission_overwrites.find((entry) => entry?.type === 1 && entry.id === AMODEUS);
  if (!override || typeof override.allow !== "string" || !/^\d+$/.test(override.allow) ||
      (BigInt(override.allow) & JOB_CHANNEL_PERMISSIONS) !== JOB_CHANNEL_PERMISSIONS ||
      typeof override.deny !== "string" || !/^\d+$/.test(override.deny) ||
      (BigInt(override.deny) & JOB_CHANNEL_PERMISSIONS) !== 0n) {
    throw new JobFeedError("Amodeus requires View Channel and Send Messages in this job channel");
  }
}

async function sendDigest(request, headers, channel, content) {
  const message = await jsonResponse(await request(DISCORD_API + "/channels/" + channel + "/messages", "Send Discord digest", {
    method: "POST", headers,
    body: JSON.stringify({ content, allowed_mentions: { parse: [] }, flags: SUPPRESS_EMBEDS }),
  }), "Send Discord digest");
  if (typeof message?.id !== "string" || !SNOWFLAKE.test(message.id) ||
      typeof message.channel_id !== "string" || !SNOWFLAKE.test(message.channel_id) ||
      typeof message.timestamp !== "string" || !Number.isFinite(Date.parse(message.timestamp))) {
    throw new JobFeedError("Discord did not return a valid digest receipt");
  }
  return { messageId: message.id, deliveredChannelId: message.channel_id,
    deliveredAt: new Date(message.timestamp).toISOString(),
    verifiedAuthor: message.author?.id === AMODEUS && message.author.bot === true && !message.webhook_id };
}

const pacificHour = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", hour: "2-digit", hourCycle: "h23",
});

function inMorningWindow(date) {
  const hour = Number(pacificHour.format(date));
  return hour >= 5 && hour < 12;
}

// Preview only reads the public boards. The request and report hooks support isolated tests.
export async function runStudioJobs(env, { fetch = globalThis.fetch, report = console.log, now = () => new Date() } = {}) {
  const live = env.STUDIO_JOBS_PUBLISH === "true";
  const current = env.STUDIO_JOBS_CURRENT_OPENINGS === "true";
  if (live && current && env.GITHUB_EVENT_NAME !== "workflow_dispatch") {
    throw new JobFeedError("The current-openings edition requires a manually dispatched workflow");
  }
  const discordHeaders = live ? liveDiscordHeaders(env) : null;
  const scheduled = live && env.GITHUB_EVENT_NAME === "schedule";
  if (scheduled && !inMorningWindow(now())) {
    report("Studio jobs: outside the 5 a.m. to noon Pacific posting window");
    return true;
  }
  const request = http(fetch);
  const snapshots = [];
  let ok = true;
  for (const [board, employer] of Object.entries(BOARDS)) {
    const operation = "Read Greenhouse board";
    try {
      const response = await request(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs`, operation);
      snapshots.push(boardSnapshot(board, await jsonResponse(response, operation)));
    } catch (error) {
      report(`${employer}: ${error instanceof JobFeedError ? error.message : "board unavailable"}`);
      ok = false;
    }
  }
  if (!snapshots.length) return false;

  if (!live) {
    for (const [feed, { channel }] of Object.entries(FEEDS)) {
      const { keys, content } = digest(feed, snapshots.flatMap((snapshot) => snapshot.jobs), current);
      report(keys.length ? `Preview · ${content}` : `Preview · #${channel}: no matching jobs`);
    }
    return ok;
  }

  if (current && !ok) {
    report("Studio jobs: the current-openings edition requires a complete snapshot");
    return false;
  }

  await checkBot(request, discordHeaders);
  const { state, save } = await openState(request, env.GITHUB_TOKEN);
  const unseeded = snapshots.filter(({ board }) => !Object.hasOwn(state.baselines, board));
  if (unseeded.length) {
    for (const { board, ids } of unseeded) state.baselines[board] = ids;
    await save("Seed Studio jobs baselines");
    for (const { board, ids } of unseeded) report(`${BOARDS[board]}: recorded ${ids.length} existing job IDs`);
  }

  const pending = state.deliveries.filter((entry) => entry.status === "pending").length;
  if (pending) report(`Studio jobs: ${pending} pending digest(s) require manual reconciliation`);
  const seen = new Set(state.deliveries.filter((entry) => !current || !entry.withdrawnAt).flatMap((entry) => entry.keys));
  // The owner can mark a deleted current digest withdrawn. It still counts in regular runs and in the daily cap.
  if (!current) {
    for (const [board, ids] of Object.entries(state.baselines)) {
      for (const id of ids) seen.add(`${board}:${id}`);
    }
  }
  const eligible = snapshots.flatMap(({ jobs }) => jobs).filter(({ key }) => !seen.has(key));
  for (const [feed, { channel, id: channelId }] of Object.entries(FEEDS)) {
    const claimedAt = now().toISOString();
    const today = claimedAt.slice(0, 10);
    const sent = state.deliveries.filter((entry) => entry.feed === feed);
    if (sent.some((entry) => entry.status === "pending")) {
      report(`#${channel}: paused until the pending delivery is reconciled`);
      ok = false;
      continue;
    }
    if (current && sent.some((entry) => entry.edition === CURRENT_EDITION && !entry.withdrawnAt)) {
      report(`#${channel}: current-openings digest already sent`);
      continue;
    }
    if (sent.some((entry) => entry.deliveredAt.slice(0, 10) === today)) {
      report(`#${channel}: daily digest already sent`);
      continue;
    }
    const { keys, content } = digest(feed, eligible, current);
    if (!keys.length) {
      report(`#${channel}: ${current ? "no matching open jobs" : "no new matching jobs"}`);
      continue;
    }

    try {
      await checkDestination(request, discordHeaders, channelId);
    } catch (error) {
      report(`#${channel}: ${error instanceof JobFeedError ? error.message : "destination unverified"}`);
      ok = false;
      continue;
    }

    const claim = { feed, keys, channelId, claimedAt, status: "pending" };
    if (current) claim.edition = CURRENT_EDITION;
    state.deliveries.push(claim);
    await save(`Claim Studio digest for ${channel}`);
    try {
      await checkDestination(request, discordHeaders, channelId);
    } catch (error) {
      state.deliveries.pop();
      await save(`Release unsent Studio digest for ${channel}`);
      report(`#${channel}: ${error instanceof JobFeedError ? error.message : "destination unverified"}`);
      ok = false;
      continue;
    }
    if (scheduled && !inMorningWindow(now())) {
      state.deliveries.pop();
      await save(`Release unsent Studio digest for ${channel}`);
      report("Studio jobs: the Pacific morning posting window closed before sending");
      break;
    }
    try {
      const receipt = await sendDigest(request, discordHeaders, channelId, content);
      claim.messageId = receipt.messageId;
      claim.deliveredAt = receipt.deliveredAt;
      if (receipt.deliveredChannelId !== channelId) {
        claim.deliveredChannelId = receipt.deliveredChannelId;
        await save(`Record mismatched Studio digest receipt for ${channel}`);
        report(`#${channel}: claim remains pending. Discord returned a different channel`);
        ok = false;
        continue;
      }
      if (!receipt.verifiedAuthor) {
        await save(`Record unverified Studio digest author for ${channel}`);
        report(`#${channel}: claim remains pending. Discord did not confirm Amodeus as the sender`);
        ok = false;
        continue;
      }
    } catch (error) {
      report(`#${channel}: claim remains pending. ${error instanceof JobFeedError ? error.message : "delivery unconfirmed"}`);
      ok = false;
      continue;
    }
    claim.status = "sent";
    await save(`Confirm Studio digest for ${channel}`);
    report(`#${channel}: sent ${keys.length} job(s)`);
  }
  return ok;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    if (!await runStudioJobs(process.env)) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof JobFeedError ? error.message : "Studio jobs failed");
    process.exitCode = 1;
  }
}
