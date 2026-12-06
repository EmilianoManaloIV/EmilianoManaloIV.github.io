import { readFileSync } from "node:fs";
import { domainToASCII } from "node:url";
import { articleImages, gardenDiscussionPath, isPost, isProject, isRdGarden, plainText, postPath, projectPath } from "./render.mjs";

export const SOCIAL_LABEL = "share: social";
export const DISCORD_LABEL = "share: discord";
export const WAIT_FOR_DISCORD = "waiting for Discord rate limit";
export const DISCORD_BOT_UNVERIFIED = "Could not verify the Amodeus bot, subscription role or #website-updates permissions";
export const DISCORD_DESTINATION_UNVERIFIED = "Could not verify the Studio #website-updates webhook destination";
export const LINKEDIN_GALLERY_LABEL = "share: linkedin-gallery";
export const WAIT_FOR_GALLERY = "waiting for LinkedIn gallery setting";
export const WAIT_FOR_PROJECT_PHOTO = "Waiting for project photo";
export const WAIT_FOR_GARDEN_PHOTO = "Waiting for Garden photo";
export const CHANNELS = ["linkedin", "x", "instagram"];
export const PHOTO_LIMITS = { linkedin: 20, x: 4, instagram: 20 };
export const COVER = "/assets/img/rd-social.jpg";
export const coverImage = (site) => ({ url: site + COVER, alt: "R&D on Emiliano Panday Manalo IV's website" });
export const socialKind = (discussion) => isProject(discussion) ? "project" : isPost(discussion) ? "rd" : isRdGarden(discussion) ? "garden" : null;
export function socialPath(post) {
  if (post.kind === "garden") return gardenDiscussionPath({ number: post.number, title: post.discussionTitle ?? post.title });
  return post.kind === "project" ? projectPath(post) : postPath(post);
}
const hasSharingLabel = (discussion, label) =>
  !!socialKind(discussion) && discussion.labels?.nodes?.some(({ name }) => name === label);
export const wantsSocial = (discussion) => hasSharingLabel(discussion, SOCIAL_LABEL);
export const wantsDiscord = (discussion) => wantsSocial(discussion) || hasSharingLabel(discussion, DISCORD_LABEL);
export const wantsLinkedInGallery = (discussion) =>
  discussion.labels?.nodes?.some(({ name }) => name === LINKEDIN_GALLERY_LABEL) === true;

export function socialCandidate(post, article, media, site) {
  if (!wantsDiscord(post)) return null;
  const buffer = wantsSocial(post);
  // The localized article body contains only the author's images and their original alt text.
  const linkedinGallery = wantsLinkedInGallery(post);
  const selected = { linkedin: [], x: [], instagram: [] };
  for (const { file, extension, alt, width, height, bytes } of articleImages(article, media)) {
    if (width < 2 || height < 2) continue;
    const ratio = width / height;
    const photo = { url: site + post.path + file, alt };
    if ((linkedinGallery || !selected.linkedin.length) && photo.alt.length <= 300 && bytes < 10_000_000 && width * height < 36_152_320) {
      selected.linkedin.push(photo);
    }
    if (photo.alt.length <= 1000 && bytes <= 5_000_000 && width <= 8192 && height <= 8192) selected.x.push(photo);
    if (extension === "jpg" && width >= 320 && bytes <= 8_000_000 && ratio >= 0.8 && ratio <= 1.91) {
      selected.instagram.push(photo);
    }
  }
  const text = article
    .split(/<\/?(?:p|h[1-6]|li|ul|ol|blockquote|pre|figure|figcaption|table|tr|details|summary|div)(?:\s[^>]*)?>|<(?:br|hr)\s*\/?>/gi)
    .map((block) => plainText(block.replace(/<\/t[dh]>/gi, " ").replace(/<[^>]+>/g, "")))
    .filter(Boolean)
    .join("\n\n");
  const updatedAt = post.updatedAt ?? post.createdAt;
  const project = isProject(post);
  const garden = post.kind === "garden";
  const image = selected.instagram[0] ?? (project || garden ? null : coverImage(site));
  const images = Object.fromEntries(["linkedin", "x"].filter((channel) => selected[channel].length)
    .map((channel) => [channel, selected[channel][0]]));
  const galleries = Object.fromEntries(Object.entries(selected).filter(([, photos]) => photos.length > 1));
  return {
    number: post.number, title: post.title, text, summary: post.summary, url: site + post.path, updatedAt,
    ...(image && { image }),
    ...(project && { kind: "project" }),
    ...(garden && { kind: "garden", gardenId: post.gardenId, slug: post.slug, gardenDiscussionSource: post.gardenDiscussionSource }),
    ...(garden && post.discussionTitle !== post.title && { discussionTitle: post.discussionTitle }),
    ...(Object.keys(images).length && { images }),
    ...(Object.keys(galleries).length && { galleries }),
    ...(linkedinGallery && { linkedinGallery }),
    discord: true,
    ...(!buffer && { buffer: false }),
  };
}

export const revisionMarker = (revision) => "<!-- social-revision: " + revision + " -->";

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
// A checked-in IANA snapshot keeps previews reproducible and dotted identifiers as plain text.
const topLevelDomains = new Set(readFileSync(new URL("./social-tlds.txt", import.meta.url), "utf8").trim().split(/\r?\n/).slice(1));
const domains = /(?<![\p{L}\p{M}\p{N}@-])(?:https?:\/\/)?(?:[\p{L}\p{M}\p{N}-]+[.\u3002\uff0e\uff61])+([\p{L}\p{M}\p{N}-]+)(?::\d+)?/giu;
const units = (text) => text.length;
// The one-unit ranges and emoji weights come from X's twitter-text v3 configuration (ADR 0020).
const xLight = /[\u0000-\u10ff\u2000-\u200d\u2010-\u201f\u2032-\u2037]/u;
const xWeight = (text) => /^\p{RGI_Emoji}$/v.test(text) ? 2
  : Array.from(text, (character) => xLight.test(character) ? 1 : 2).reduce((sum, count) => sum + count, 0);
const instagramWeight = (text) => text.length + (text.match(/[\r\n]/g)?.length ?? 0);

function urlEnd(text, hostEnd) {
  if (!/[/?#]/.test(text[hostEnd] ?? "")) return hostEnd;
  let depth = 0;
  let end = hostEnd;
  for (let i = hostEnd; i < text.length; i++) {
    const character = text[i];
    if (/[\s<>"]/.test(character)) break;
    if (character === "," && /^https?:\/\//i.test(text.slice(i + 1, i + 9))) break;
    if (character === "(") depth++;
    if (character === ")") {
      if (depth === 0) break;
      depth--;
    }
    if (depth === 0 && !/[.,!?;:\]}]/.test(character)) end = i + 1;
  }
  return end;
}

function* textSegments(text, urlWeight) {
  let offset = 0;
  if (urlWeight) {
    for (const match of text.matchAll(domains)) {
      if (match.index < offset || !topLevelDomains.has(domainToASCII(match[1]).toUpperCase())) continue;
      for (const { segment } of graphemes.segment(text.slice(offset, match.index))) yield [segment, null];
      offset = urlEnd(text, match.index + match[0].length);
      yield [text.slice(match.index, offset), urlWeight];
    }
  }
  for (const { segment } of graphemes.segment(text.slice(offset))) yield [segment, null];
}

function shorten(text, limit, weight, urlWeight) {
  const weighted = Array.from(textSegments(text, urlWeight), ([part, cost]) => [part, cost ?? weight(part)]);
  if (weighted.reduce((sum, [, count]) => sum + count, 0) <= limit) return text;
  let remaining = limit - weight("…");
  let shortened = "";
  for (const [segment, count] of weighted) {
    remaining -= count;
    if (remaining < 0) break;
    shortened += segment;
  }
  return shortened.trimEnd() + "…";
}

export function announcements(post) {
  const title = post.title.normalize("NFC").replace(/\s+/g, " ").trim();
  // A previous workflow version may still have an excerpt-only artifact.
  const text = (post.text ?? post.summary ?? "").normalize("NFC");
  const article = [title, text].filter(Boolean).join("\n\n");
  const link = "\n\n" + post.url;
  const bio = post.kind === "garden" ? "\n\nRead it via the Virtual Garden on my website." : post.kind === "project" ? "\n\nRead it via the Projects link in my bio." : "\n\nRead it via the R&D link in my bio.";
  const linkedInPhotos = post.galleries?.linkedin ?? (post.images?.linkedin ? [post.images.linkedin] : []);
  return {
    // Buffer counts the LinkedIn link as 24 characters and the two newlines as two.
    linkedin: {
      text: shorten(article, 3000 - 26, units, 24) + link,
      linkAttachment: {
        url: post.url,
        title,
        ...(post.summary && { description: post.summary }),
        ...(post.images?.linkedin && { thumbnail: { url: post.images.linkedin.url } }),
      },
      ...(post.linkedinGallery && linkedInPhotos.length && { photos: linkedInPhotos }),
    },
    // X counts the article link as 23 characters and the newline as one.
    x: {
      text: shorten(article, 280 - 24, xWeight, 23) + "\n" + post.url,
      ...(post.galleries?.x ? { photos: post.galleries.x } : post.images?.x && { image: post.images.x }),
    },
    instagram: {
      text: shorten(article, 2196 - instagramWeight(bio), instagramWeight) + bio,
      ...(post.galleries?.instagram ? { photos: post.galleries.instagram } : { image: post.image }),
    },
  };
}

// External effects are supplied by the Actions runner or replaced by mocks in tests.
export async function runSocial({
  posts, enabled, eligible, loadState, prepare, send, channelIds, report,
  channels = CHANNELS, messagesFor = announcements, gardenEnabled = enabled,
}) {
  let complete = true;

  for (const post of posts) {
    const messages = messagesFor(post);
    if (!(post.kind === "garden" ? gardenEnabled : enabled)) {
      for (const channel of channels) report(post, channel, "preview", messages[channel]);
      continue;
    }

    const state = post.kind === "garden" ? await loadState("garden-" + post.gardenId, post.number) : await loadState(post.number);
    if (channels.every((channel) => state.entries[channel]?.status === "accepted")) continue;
    for (const channel of channels) {
      const previous = state.entries[channel];
      if (previous && previous.status !== "not_sent") {
        if (previous.status !== "accepted") {
          report(post, channel, "needs review (" + previous.status + ")");
          complete = false;
        }
        continue;
      }

      const firstCheck = await eligible(post, channel);
      if (firstCheck !== "ready") {
        if (firstCheck === WAIT_FOR_GALLERY) {
          report(post, channel, firstCheck);
          complete = false;
          continue;
        }
        report(post, null, firstCheck);
        if (firstCheck === "waiting for live page") complete = false;
        break;
      }
      const preparation = await prepare(channel, messages[channel], post);

      const attempt = {
        channelId: channelIds[channel], attemptedAt: new Date().toISOString(), url: post.url, revision: post.revision,
      };
      if (preparation.waiting) {
        if (previous?.reason !== preparation.waiting || previous?.revision !== post.revision) {
          await state.save(channel, { ...attempt, status: "not_sent", reason: preparation.waiting });
        }
        report(post, channel, preparation.waiting);
        continue;
      }
      if (preparation.rejection) {
        await state.save(channel, { ...attempt, ...preparation.rejection });
        report(post, channel, "rejected");
        complete = false;
        continue;
      }
      // Persist the claim before the destination can accept anything. A crash or timeout leaves it for review.
      await state.save(channel, { ...attempt, status: "pending" });
      const recheck = () => eligible(post, channel).catch(() => "eligibility check failed");
      const eligibility = await recheck();
      let result = { status: "not_sent", reason: eligibility };
      if (eligibility === "ready") {
        try {
          result = await send(preparation.input, recheck);
        } catch {
          report(post, channel, "outcome unknown (pending)");
          complete = false;
          continue;
        }
      }
      await state.save(channel, { ...attempt, ...result });
      if (result.status === "not_sent") {
        // This claim is safe to reuse if a later deployment is eligible.
        report(post, channel, result.reason);
        if (result.reason === WAIT_FOR_GALLERY) {
          complete = false;
          continue;
        }
        if (["waiting for live page", "eligibility check failed", WAIT_FOR_DISCORD, DISCORD_DESTINATION_UNVERIFIED, DISCORD_BOT_UNVERIFIED].includes(result.reason)) complete = false;
        break;
      }
      report(post, channel, result.status === "pending" ? result.reason : result.status);
      if (result.status !== "accepted") complete = false;
    }
  }
  return complete;
}
