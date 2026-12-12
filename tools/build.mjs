// Builds the deployable site into _site/ (ADR 0005): copies the static files, then
// turns GitHub Discussions into R&D posts, their comments, and the guestbook.
// Zero dependencies. Usage:
//   node tools/build.mjs                    real content (GITHUB_TOKEN, GH_TOKEN, or `gh auth token`)
//   node tools/build.mjs --offline          no posts or signatures; for quick previews and CI tests
//   node tools/build.mjs --fixture <file>   content from a saved JSON file, for tests and previews
//   --out _name                             build into another "_"-prefixed folder of the project
//   --social-manifest <file>                write the social handoff outside the deployable site
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import * as r from "./render.mjs";
import { discussionArticle } from "./writing-form.mjs";
import * as garden from "./garden.mjs";
import { qrSvg } from "./qr.mjs";
import {
  COVER, DISCORD_LABEL, LINKEDIN_GALLERY_LABEL, SOCIAL_LABEL, revisionMarker, socialCandidate, socialKind,
  wantsDiscord, wantsLinkedInGallery, wantsSocial,
} from "./social.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://emilianomanaloiv.github.io";
const REPO = process.env.GITHUB_REPOSITORY || "EmilianoManaloIV/EmilianoManaloIV.github.io";
const STATIC = ["index.html", "404.html", "styles.css", "favicon.svg", "emiliano-manalo.vcf", "site.webmanifest", "assets", "js", "about", "rd", "projects", "guestbook", "card"];
// Limits for images and clips found in posts and comments, which strangers can write.
// Attempts count against maxPerPage whether they succeed or not, so a comment full of
// dead links can't stall the build; pageBytes keeps a page's media well under Pages limits.
// 10 MB matches GitHub's free-plan video upload limit; heavyClip only warns (ADR 0007).
const MEDIA = { maxBytes: 10 * 1024 * 1024, pageBytes: 25 * 1024 * 1024, heavyClip: 4 * 1024 * 1024, maxPerPage: 20, maxSide: 20000, timeoutMs: 15000 };
const API_TIMEOUT_MS = 30000;

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const out = resolve(root, option("--out") ?? "_site");
const fixturePath = option("--fixture");
const offline = args.includes("--offline");
const socialManifest = option("--social-manifest");

// GitHub Actions shows these as warnings on the run.
const warn = (message) => console.log(process.env.GITHUB_ACTIONS ? `::warning::${message}` : `warning: ${message}`);

// == Content sources

const COMMENT = "url createdAt isMinimized bodyHTML author { login }";
const REPLIES = `pageInfo { hasNextPage endCursor } nodes { ${COMMENT} }`;
const MORE_REPLIES = `query($id: ID!, $after: String!) {
  node(id: $id) { ... on DiscussionComment { replies(first: 50, after: $after) { ${REPLIES} } } }
}`;
const COMMENTS = `comments(first: 100, after: $after) { totalCount pageInfo { hasNextPage endCursor } nodes { id ${COMMENT} replies(first: 50) { ${REPLIES} } } }`;
const LABELS = "labels(first: 100) { pageInfo { hasNextPage endCursor } nodes { name } }";
const DISCUSSIONS = `query($owner: String!, $name: String!, $cursor: String, $after: String) {
  repository(owner: $owner, name: $name) {
    discussionCategories(first: 50) { nodes { name } }
    discussions(first: 50, after: $cursor, orderBy: { field: CREATED_AT, direction: DESC }) {
      pageInfo { hasNextPage endCursor }
      nodes { number title url createdAt updatedAt body bodyHTML author { login } category { name } ${LABELS} ${COMMENTS} }
    }
  }
}`;
const MORE_COMMENTS = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) { discussion(number: $number) { ${COMMENTS} } }
}`;
const MORE_LABELS = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    discussion(number: $number) { labels(first: 100, after: $after) { pageInfo { hasNextPage endCursor } nodes { name } } }
  }
}`;

function token() {
  const fromEnv = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (fromEnv) return fromEnv;
  const gh = spawnSync("gh", ["auth", "token"], { encoding: "utf8" });
  if (gh.status === 0 && gh.stdout.trim()) return gh.stdout.trim();
  throw new Error("No GitHub token. Set GITHUB_TOKEN, run `gh auth login`, or use --offline.");
}

async function graphql(auth, query, variables) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${auth}`, "Content-Type": "application/json", "User-Agent": "site-build" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`GitHub API ${response.status}: ${text.slice(0, 200)}`);
  }
  if (!response.ok || json.errors) throw new Error(`GitHub API ${response.status}: ${JSON.stringify(json.errors ?? json).slice(0, 500)}`);
  return json.data;
}

// Every discussion; then every comment, but only for the ones the site shows.
async function fetchDiscussions() {
  const auth = token();
  const [owner, name] = REPO.split("/");
  const all = [];
  let categories = [];
  let cursor = null;
  do {
    const repo = (await graphql(auth, DISCUSSIONS, { owner, name, cursor, after: null })).repository;
    if (!cursor) categories = repo.discussionCategories.nodes.map((c) => c.name);
    all.push(...repo.discussions.nodes);
    cursor = repo.discussions.pageInfo.hasNextPage ? repo.discussions.pageInfo.endCursor : null;
  } while (cursor);
  const guestbook = r.findGuestbook(all);
  for (const discussion of all.filter((d) => r.isPost(d) || r.isProject(d) || d === guestbook || r.isRdGarden(d))) {
    if (r.isRdGarden(discussion) || (socialManifest && socialKind(discussion))) {
      try {
        let { pageInfo } = discussion.labels;
        while (pageInfo.hasNextPage && (r.isRdGarden(discussion) || !(wantsSocial(discussion) && wantsLinkedInGallery(discussion)))) {
          const { repository } = await graphql(auth, MORE_LABELS, { owner, name, number: discussion.number, after: pageInfo.endCursor });
          if (!repository.discussion) break;
          // Extra pages are queried for the social handoff only. Keep site labels consistent across builds.
          const labels = repository.discussion.labels.nodes.filter(({ name }) =>
            name === SOCIAL_LABEL || name === LINKEDIN_GALLERY_LABEL || name === DISCORD_LABEL || name === garden.PUBLISH_GARDEN);
          discussion.labels.nodes.push(...labels);
          pageInfo = repository.discussion.labels.pageInfo;
        }
      } catch {
        warn("could not read all social labels for discussion #" + discussion.number);
      }
    }
    let { pageInfo } = discussion.comments;
    while (pageInfo.hasNextPage) {
      const thread = (await graphql(auth, MORE_COMMENTS, { owner, name, number: discussion.number, after: pageInfo.endCursor })).repository.discussion;
      if (!thread) break; // Deleted while building; the next build drops it.
      discussion.comments.nodes.push(...thread.comments.nodes);
      pageInfo = thread.comments.pageInfo;
    }
    // The list and article count visible replies across the entire R&D thread (task 0034).
    if (r.isPost(discussion) || r.isRdGarden(discussion)) {
      for (const comment of discussion.comments.nodes.filter((c) => c && !c.isMinimized)) {
        let next = comment.replies?.pageInfo;
        while (next?.hasNextPage) {
          const { node } = await graphql(auth, MORE_REPLIES, { id: comment.id, after: next.endCursor });
          if (!node) break;
          comment.replies.nodes.push(...node.replies.nodes);
          next = node.replies.pageInfo;
        }
      }
    }
  }
  return { discussions: all, categories, media: null };
}

async function loadContent() {
  if (offline) return { discussions: [], categories: null, media: null };
  if (fixturePath) {
    const data = JSON.parse(readFileSync(resolve(root, fixturePath), "utf8"));
    return { discussions: data.discussions, categories: data.categories ?? null, media: data.media ?? {} };
  }
  return fetchDiscussions();
}

// == Images and clips: copied into the page's folder so visitors make no outside requests.
// Only GitHub's image and attachment hosts are fetched, with a timeout and a size cap while reading.

async function readCapped(response) {
  const declared = Number(response.headers.get("content-length"));
  if (declared > MEDIA.maxBytes) throw new Error("larger than 10 MB");
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MEDIA.maxBytes) {
      await reader.cancel();
      throw new Error("larger than 10 MB");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

// Checks a downloaded file and names it, or throws why it can't be used.
function mediaFile(kind, bytes, count) {
  if (kind === "image") {
    const size = r.imageSize(bytes);
    if (!size) throw new Error("not a PNG, JPEG, GIF, or WebP");
    return { ...size, file: `img-${count}.${size.type === "jpeg" ? "jpg" : size.type}` };
  }
  const clip = r.clipInfo(bytes);
  if (!clip) throw new Error("not an MP4, MOV, or WebM video");
  if (!r.isPlayableClip(clip)) throw new Error(`its ${clip.codec ?? "unknown"} video won't play in every browser; export it as an H.264 MP4`);
  // MOV holds the same boxes as MP4, and browsers play its H.264 as video/mp4.
  return { ...clip, clip: true, file: `clip-${count}.${clip.type}` };
}

async function downloadMedia(html, dir, fixtureMedia) {
  const media = new Map();
  const counts = { image: 0, clip: 0 };
  let attempts = 0;
  let pageBytes = 0;
  // Clips come only from the owner's text; the sanitizer drops them from comments.
  const sources = new Map([...r.imageSources(html).map((src) => [src, "image"]), ...r.videoSources(html).map((src) => [src, "clip"])]);
  for (const [src, kind] of sources) {
    try {
      if (!r.isAllowedMediaUrl(src)) throw new Error("not a GitHub image or attachment host");
      if (++attempts > MEDIA.maxPerPage) throw new Error(`more than ${MEDIA.maxPerPage} images and clips on one page`);
      let bytes;
      if (fixtureMedia) {
        if (!(src in fixtureMedia)) throw new Error("not in fixture");
        bytes = Buffer.from(fixtureMedia[src], "base64");
      } else {
        const response = await fetch(src, { redirect: "follow", signal: AbortSignal.timeout(MEDIA.timeoutMs) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        // GitHub redirects attachments to its CDN; anything else after a redirect is refused.
        if (!r.isAllowedMediaUrl(response.url) && !/^https:\/\/[\w.-]+\.githubusercontent\.com\//.test(response.url)) {
          throw new Error(`redirected off GitHub to ${response.url.slice(0, 80)}`);
        }
        bytes = await readCapped(response);
      }
      const found = mediaFile(kind, bytes, counts[kind] + 1);
      if (!(found.width > 0 && found.height > 0 && found.width <= MEDIA.maxSide && found.height <= MEDIA.maxSide)) throw new Error("implausible size");
      if ((pageBytes += bytes.length) > MEDIA.pageBytes) throw new Error("page media budget of 25 MB used up");
      if (found.clip && bytes.length > MEDIA.heavyClip) {
        warn(`clip ${src.slice(0, 120)} is ${(bytes.length / 1048576).toFixed(1)} MB; under 4 MB loads faster on conference Wi-Fi`);
      }
      counts[kind]++;
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, found.file), bytes);
      media.set(src, { file: found.file, width: found.width, height: found.height, clip: Boolean(found.clip), bytes: bytes.length });
    } catch (error) {
      warn(`dropped ${kind} ${src.slice(0, 120)}: ${error.message}`);
    }
  }
  return media;
}

// Local files in place of GitHub's addresses, for images and clips alike.
const localize = (html, media) => r.localizeVideos(r.localizeImages(html, media), media);

// Downloads are shared by the article and its comments. Select only sources
// from the owner's body when reserving individual attachments (task 0042).
function recordArticleMedia(resources, body, media, path) {
  for (const source of [...r.imageSources(body), ...r.videoSources(body)]) {
    const attachment = media.get(source);
    if (attachment) resources.add(path + attachment.file);
  }
}

// == Cache-busting: fingerprint scripts and the stylesheet, then point every page at
// the fingerprinted addresses, so each deploy loads fresh files (see render.mjs).

const fingerprintOf = (text) => createHash("sha256").update(text).digest("hex").slice(0, 10);

function fingerprint() {
  const versions = new Map();
  const jsDir = join(out, "js");
  const pending = new Set(readdirSync(jsDir).filter((f) => f.endsWith(".js")).map((f) => `js/${f}`));
  // A script's fingerprint covers its versioned imports, so it is computed after theirs.
  while (pending.size) {
    const ready = [...pending].filter((path) => r.importsOf(readFileSync(join(out, path), "utf8")).every((dep) => versions.has(dep) || !pending.has(dep)));
    if (!ready.length) throw new Error(`circular imports among ${[...pending].join(", ")}`);
    for (const path of ready) {
      const code = r.versionImports(readFileSync(join(out, path), "utf8"), versions);
      writeFileSync(join(out, path), code);
      versions.set(path, fingerprintOf(code));
      pending.delete(path);
    }
  }
  versions.set("styles.css", fingerprintOf(readFileSync(join(out, "styles.css"))));
  const pages = readdirSync(out, { recursive: true }).filter((f) => String(f).endsWith(".html"));
  for (const page of pages) {
    const file = join(out, page);
    writeFileSync(file, r.versionUrls(readFileSync(file, "utf8"), versions));
  }
  return versions;
}

// == Build

function write(file, html) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function prepareSocial(post, article, media, dir, page, resources) {
  const candidate = socialCandidate(post, article, media, SITE);
  let instagramBytes;
  const photos = new Set([candidate.image, ...Object.values(candidate.images ?? {}), ...Object.values(candidate.galleries ?? {}).flat()].filter(Boolean));
  const localized = new Map();
  for (const photo of photos) {
    const useCover = photo.url === SITE + COVER;
    const source = basename(photo.url);
    if (localized.has(source)) {
      photo.url = localized.get(source);
      continue;
    }
    const bytes = readFileSync(useCover ? join(out, COVER) : join(dir, source));
    if (photo === candidate.image) instagramBytes = bytes;
    if (!useCover) {
      // A rerun can never reuse an image name assigned to another attachment on a newer deploy.
      const extension = source.split(".").at(-1);
      const file = `social-${createHash("sha256").update(bytes).digest("hex")}.${extension}`;
      write(join(dir, file), bytes);
      resources.add(post.path + file);
      if (post.kind === "garden") resources.add(garden.gardenPath(post.slug) + file);
      photo.url = SITE + post.path + file;
    }
    localized.set(source, photo.url);
  }
  if (candidate.galleries) {
    for (const [channel, entries] of Object.entries(candidate.galleries)) {
      const seen = new Set();
      const unique = entries.filter(({ url }) => {
        if (seen.has(url)) return false;
        seen.add(url);
        return true;
      });
      if (unique.length > 1) candidate.galleries[channel] = unique;
      else delete candidate.galleries[channel];
    }
    if (!Object.keys(candidate.galleries).length) delete candidate.galleries;
  }
  const revision = createHash("sha256").update(JSON.stringify(candidate));
  if (post.kind === "garden") revision.update(page);
  if (instagramBytes) revision.update(instagramBytes);
  candidate.revision = revision.digest("hex");
  return candidate;
}

function addSocialRevision(page, post, body, media, dir, candidates, resources) {
  if (!socialManifest || !wantsDiscord(post)) return page;
  try {
    const candidate = prepareSocial(post, localize(body, media), media, dir, page, resources);
    candidates.push(candidate);
    return page.replace("</head>", revisionMarker(candidate.revision) + "\n</head>");
  } catch {
    warn("could not prepare a social announcement for discussion #" + post.number);
    return page;
  }
}

// Use the existing article shell, then send Garden pages through the same metadata
// and fingerprint passes as other pages (task 0026).
async function buildGarden(template, discussions, fixtureMedia, previews, candidates, legacyArticles, resources) {
  const sourceDir = join(root, "content", "garden", "published");
  const files = existsSync(sourceDir) ? readdirSync(sourceDir, { withFileTypes: true })
    .filter((file) => file.isFile() && file.name.endsWith(".md"))
    .map(({ name }) => [name, readFileSync(join(sourceDir, name), "utf8")]) : [];
  const entries = garden.renderGarden(garden.collectEntries(files, discussions, warn), warn, legacyArticles);
  const shell = template
    .replace(/<title>.*?<\/title>/, "<title>{{title}} | Virtual Garden | Emiliano Panday Manalo IV</title>")
    .replace(/<main id="main">[\s\S]*?<\/main>/, '<main id="main">{{main}}</main>')
    .replace("</head>", '<link rel="alternate" type="application/atom+xml" title="Virtual Garden" href="/rd/feed.xml">\n</head>');
  const page = (title, description, path, main) => r.fill(shell,
    { title: r.escapeHtml(title), description: r.escapeHtml(description), path, main });
  write(join(out, "garden", "index.html"), r.redirectPage("/rd/#garden", SITE));
  write(join(out, "garden", "search", "index.html"), r.redirectPage("/rd/#search", SITE));
  write(join(out, "garden", "feed.xml"), garden.gardenFeed(entries, SITE));
  write(join(out, "rd", "feed.xml"), garden.gardenFeed(entries, SITE, "/rd/feed.xml"));
  resources.add("/garden/feed.xml");
  resources.add("/rd/feed.xml");
  const claimed = new Set();
  const shortcuts = new Map();
  for (const entry of entries) {
    const paths = [entry.path, garden.gardenPath(entry.slug)];
    if (entry.companion) {
      const numeric = "/rd/" + entry.companion.number + "/";
      const former = r.postPath(entry.companion);
      shortcuts.set(numeric, entry.path);
      paths.push(numeric);
      if (former !== entry.path) {
        shortcuts.set(former, entry.path);
        paths.push(former);
      }
    }
    for (const path of paths) {
      if (claimed.has(path) || existsSync(join(out, path))) throw new Error("R&D permalink collision at " + path);
      claimed.add(path);
    }
  }
  for (const entry of entries) {
    const dir = join(out, entry.path);
    const { companion } = entry;
    entry.minutes = r.readingMinutes(entry.article + entry.notes);
    entry.commentCount = companion ? r.countComments(companion.comments?.nodes ?? []) : null;
    const media = await downloadMedia(entry.article + entry.notes, dir, fixtureMedia);
    const article = localize(entry.article, media);
    const file = join(dir, "index.html");
    let html = page(entry.title, entry.summary || entry.type, entry.path, garden.gardenArticle(entry, entries, companion, article, localize(entry.notes, media)));
    if (entry.demo) html = html.replace("</head>", '<script type="module" src="/js/gardendemo.js"></script>\n</head>');
    const image = r.articlePreviewImage(article, media, SITE + entry.path);
    if (image) previews.set(file, image);
    if (companion) html = addSocialRevision(html, {
      ...companion, kind: "garden", gardenId: entry.id, slug: entry.slug, title: entry.title, path: entry.path,
      summary: entry.summary, gardenDiscussionSource: entry.fromDiscussion, discussionTitle: companion.title,
    }, entry.article, media, dir, candidates, resources);
    write(file, html);
    write(join(dir, "entry.md"), garden.gardenMarkdown(entry, entries));
    // A static copy keeps old fragment, download and relative media links usable without a script (task 0037).
    const alias = join(out, garden.gardenPath(entry.slug));
    cpSync(dir, alias, { recursive: true });
    for (const path of [entry.path, garden.gardenPath(entry.slug)]) {
      resources.add(path + "entry.md");
      recordArticleMedia(resources, entry.article + entry.notes, media, path);
    }
    const aliasFile = join(alias, "index.html");
    write(aliasFile, html.replace("</head>", '<meta name="robots" content="noindex">\n</head>'));
    if (image) previews.set(aliasFile, image);
  }
  for (const [path, target] of shortcuts) write(join(out, path, "index.html"), r.redirectPage(target, SITE));
  return entries;
}

async function build() {
  // Only ever clear a "_"-prefixed folder directly inside the project.
  if (dirname(out) !== root || !basename(out).startsWith("_")) throw new Error(`refusing to build into ${out}; use --out _name`);
  // Site text is read and checked first, so a typo in site-text.md fails the build
  // with the section's name before anything is generated (ADR 0010).
  const siteText = r.readSiteText(readFileSync(join(root, "site-text.md"), "utf8"));
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const entry of STATIC) cpSync(join(root, entry), join(out, entry), { recursive: true });
  // The conference card's QR code, drawn from the site's own address (ADR 0011).
  write(join(out, "card", "qr.svg"), qrSvg(`${SITE}/`, { title: "QR code for emilianomanaloiv.github.io" }));

  const { discussions, categories, media: fixtureMedia } = await loadContent();
  for (const category of [r.POSTS_CATEGORY, r.PROJECTS_CATEGORY, r.GUESTBOOK_CATEGORY]) {
    if (categories && !categories.includes(category)) warn(`no "${category}" discussion category; create it on GitHub (ADR 0005)`);
  }
  const template = readFileSync(join(root, "templates", "rd-post.html"), "utf8");

  // Template values are filled in one pass and never rescanned, so "{{" or "$&" in
  // anything a visitor wrote is inserted as plain text.
  const posts = [];
  const legacyArticles = new Map();
  const articlePreviews = new Map();
  const socialPosts = [];
  const resources = new Set(["/assets/cv/emiliano-manalo-cv.pdf", "/assets/cv/emiliano-manalo-cv.pdf.pdf"]);
  for (const d of discussions.filter(r.isPost)) {
    if (!Number.isSafeInteger(d.number) || d.number < 1) throw new Error("invalid R&D Discussion number");
    const path = r.postPath(d);
    const dir = join(out, path);
    if (existsSync(dir) || existsSync(join(out, "rd", String(d.number)))) throw new Error("R&D permalink collision at " + path);
    const comments = d.comments?.nodes ?? [];
    const { richBody: body, body: plainBody, summary } = discussionArticle(d);
    const thread = r.renderComments(comments);
    const media = await downloadMedia(body + thread, dir, fixtureMedia);
    recordArticleMedia(resources, body, media, path);
    const article = localize(body, media);
    const commentCount = r.countComments(comments);
    const post = { ...d, path, summary, minutes: r.readingMinutes(plainBody), commentCount };
    const page = r.fill(template, {
      title: r.escapeHtml(d.title),
      description: r.escapeHtml(post.summary),
      path,
      date_iso: r.isoDate(d.createdAt),
      date: r.formatDate(d.createdAt),
      minutes: post.minutes,
      opinion: r.opinionTag(d),
      body: article,
      comments: localize(thread, media),
      comment_count: commentCount,
      discussion_url: r.escapeHtml(d.url),
    });
    const articleFile = join(dir, "index.html");
    legacyArticles.set(String(d.number), { path, anchors: new Set([...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) });
    articlePreviews.set(articleFile, r.articlePreviewImage(article, media, SITE + path));
    write(articleFile, addSocialRevision(page, post, plainBody, media, dir, socialPosts, resources));
    // /rd/<number>/ always reaches the current address, so renamed posts keep old links working.
    write(join(out, "rd", String(d.number), "index.html"), r.redirectPage(path, SITE));
    posts.push({ ...post, searchText: [r.isOpinion(d) ? "Opinion" : "", r.plainText(plainBody)].join(" ").trim() });
  }
  if (!offline && discussions.length && !posts.length && !discussions.some(r.isRdGarden)) warn("found discussions but no R&D entries; check the category name and author");

  // Projects (ADR 0006): rendered like posts, then listed on the home page, with
  // each project's skills collected into the About page's skills.
  const projectTemplate = readFileSync(join(root, "templates", "project.html"), "utf8");
  const projects = [];
  for (const d of discussions.filter(r.isProject)) {
    const path = r.projectPath(d);
    const dir = join(out, path);
    const comments = d.comments?.nodes ?? [];
    const { link, body, richBody, summary, type, topics, skills } = discussionArticle(d, true);
    const thread = r.renderComments(comments);
    const media = await downloadMedia(body + thread, dir, fixtureMedia);
    recordArticleMedia(resources, body, media, path);
    // The card shows the first image; a clip only when there is none, since the home
    // page is where visitors land on conference Wi-Fi (ADR 0007).
    const first = media.get(r.imageSources(body)[0]) ?? media.get(r.videoSources(body)[0]);
    const title = r.escapeHtml(d.title);
    const project = {
      ...d,
      path,
      link,
      skills,
      type,
      topics,
      summary,
      minutes: r.readingMinutes(body),
      media: first ? { src: `${path}${first.file}`, width: first.width, height: first.height, clip: first.clip } : null,
    };
    const actions = [link ? `<li><a class="tag tag-link" href="${link}">${title} link</a></li>` : "", r.projectSkillTags(skills)].filter(Boolean).join("\n          ");
    const page = r.fill(projectTemplate, {
      title,
      description: r.escapeHtml(project.summary),
      path,
      date_iso: r.isoDate(d.createdAt),
      date: r.formatDate(d.createdAt),
      minutes: project.minutes,
      actions,
      body: localize(richBody, media),
      comments: localize(thread, media),
      comment_count: r.countComments(comments),
      discussion_url: r.escapeHtml(d.url),
    });
    write(join(dir, "index.html"), addSocialRevision(page, project, body, media, dir, socialPosts, resources));
    write(join(out, "projects", String(d.number), "index.html"), r.redirectPage(path, SITE));
    projects.push(project);
  }
  projects.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  // Empty states are removed here too, not only by CSS :has(), so older browsers never
  // show "on their way" under real cards or a heading over an empty list.
  const noProjects = /<p class="empty-state" data-text="projects-empty">[\s\S]*?<\/p>/;
  // The Projects page lists them all; its tesseract is FIG. 02.1, so cards start at 02.2 (ADR 0019).
  const listFile = join(out, "projects", "index.html");
  let list = r.insertAt(readFileSync(listFile, "utf8"), "<!-- PROJECTS -->", projects.map((p, i) => r.projectCard(p, i + 1)).join("\n        "));
  list = r.insertAt(list, "<!-- PROJECT BROWSE -->", r.projectBrowse(projects));
  if (projects.length) list = list.replace(noProjects, "");
  write(listFile, list);
  // The home page previews the two newest, and links to the rest only when there are any.
  const homeFile = join(out, "index.html");
  let home = r.insertAt(readFileSync(homeFile, "utf8"), "<!-- PROJECTS -->", projects.slice(0, 2).map(r.projectCard).join("\n        "));
  home = projects.length ? home.replace(noProjects, "") : r.insertAt(home, '<p class="all-projects"><a class="tag tag-link" href="/projects/">All projects</a></p>', "");
  write(homeFile, home);
  const aboutFile = join(out, "about", "index.html");
  const skills = r.skillsList(projects);
  let about = r.insertAt(readFileSync(aboutFile, "utf8"), "<!-- SKILLS -->", skills);
  if (!skills) about = r.insertAt(about, '<h3 class="list-heading">From my projects</h3>', "");
  write(aboutFile, about);

  posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const indexFile = join(out, "rd", "index.html");
  const gardenEntries = await buildGarden(template, discussions, fixtureMedia, articlePreviews, socialPosts, legacyArticles, resources);
  const canonicalBySlug = new Map(gardenEntries.map((entry) => [entry.slug, entry.path]));
  // One listing preserves the original article URLs and the authored Garden revision dates (task 0034).
  const collection = [...posts, ...gardenEntries.map((entry) => ({ ...entry, createdAt: entry.created, summary: entry.cardSummary }))];
  const orderDate = (item) => item.revised ?? r.isoDate(item.createdAt);
  collection.sort((a, b) => orderDate(b).localeCompare(orderDate(a)) || b.createdAt.localeCompare(a.createdAt) || a.path.localeCompare(b.path));
  const rdIndex = r.insertAt(readFileSync(indexFile, "utf8"), "<!-- POSTS -->", collection.map(r.postCard).join("\n          "));
  const directory = garden.gardenIndex(gardenEntries);
  const sections = new Set([...directory.matchAll(/<section id="([^"]+)"/g)].map((match) => match[1]));
  sections.add("recent");
  const browse = r.insertAt(rdIndex, "<!-- GARDEN INDEX -->", directory);
  write(indexFile, r.insertAt(browse, "<!-- RD SEARCH RESULTS -->", garden.rdSearchResults(gardenEntries, posts)));

  const guestbook = r.findGuestbook(discussions);
  if (!offline && !guestbook) warn('no Guestbook discussion by the owner; the "Sign" link points at the category');
  const signatures = guestbook?.comments?.nodes ?? [];
  const guestbookDir = join(out, "guestbook");
  const entries = r.guestbookEntries(signatures);
  const guestbookMedia = await downloadMedia(entries, guestbookDir, fixtureMedia);
  const count = signatures.filter((c) => !c.isMinimized).length;
  const guestbookFile = join(guestbookDir, "index.html");
  const page = r.fill(readFileSync(guestbookFile, "utf8"), {
    signature_count: count,
    signature_label: count === 1 ? "signature" : "signatures",
    guestbook_url: r.escapeHtml(guestbook?.url ?? `https://github.com/${REPO}/discussions/categories/guestbook`),
  });
  write(guestbookFile, r.insertAt(page, "<!-- ENTRIES -->", localize(entries, guestbookMedia)));


  // Every page, generated ones included, gets the site text and links (ADR 0010).
  for (const file of readdirSync(out, { recursive: true }).filter((f) => String(f).endsWith(".html"))) {
    const path = join(out, String(file));
    const html = r.applySiteText(readFileSync(path, "utf8"), siteText);
    // Normalize published links, including older articles, comments and references.
    const inlineLinks = html.replace(/(<a\b[^<>]*?\shref=")(?:https:\/\/emilianomanaloiv\.github\.io)?\/garden\/(search\/?)?(?:index\.html)?(?:\?[^"#]*)?(?:#([^"]*))?"/g,
      (_, start, search, fragment) => start + "/rd/#" + (search ? "search" : sections.has(fragment) ? fragment : "garden") + '"');
    writeFileSync(path, inlineLinks.replace(/(<a\b[^<>]*?\shref=")(?:https:\/\/emilianomanaloiv\.github\.io)?\/garden\/([a-z0-9-]+)(?=\/|[?#"])(?:\/)?([^"]*)"/g,
      (original, start, slug, suffix) => canonicalBySlug.has(slug) ? start + canonicalBySlug.get(slug) + suffix + '"' : original));
  }
  // Preview and home-screen tags, only for images that exist (ADR 0011).
  const extras = {
    site: SITE,
    shareImage: existsSync(join(root, "assets", "img", "share.png")),
    touchIcon: existsSync(join(root, "assets", "img", "apple-touch-icon.png")),
  };
  for (const file of readdirSync(out, { recursive: true }).filter((f) => String(f).endsWith(".html"))) {
    const path = join(out, String(file));
    writeFileSync(path, r.headExtras(readFileSync(path, "utf8"), { ...extras, articleImage: articlePreviews.get(path) }));
  }
  const vcard = join(out, "emiliano-manalo.vcf");
  writeFileSync(vcard, r.applyVcard(readFileSync(vcard, "utf8"), siteText));

  const versions = fingerprint();

  // Sitemap and robots (ADR 0011): every real page, not the 404 or redirects, with
  // posts and projects dated by their last edit.
  const dated = new Map([...posts, ...projects].map((item) => [item.path, r.isoDate(item.updatedAt ?? item.createdAt)]));
  for (const entry of gardenEntries) dated.set(entry.path, entry.revised);
  const sitemap = [];
  for (const file of readdirSync(out, { recursive: true }).map(String).filter((f) => f.endsWith(".html"))) {
    // readdirSync gives "about\index.html" on Windows; URLs use "/".
    const fileUrl = "/" + file.split(sep).join("/");
    const path = fileUrl.replace(/\/index\.html$/, "/");
    resources.add(fileUrl);
    resources.add(path);
    if (file === "404.html" || /http-equiv="refresh"/.test(readFileSync(join(out, file), "utf8"))) continue;
    if (path.startsWith("/garden/")) continue;
    sitemap.push({ loc: `${SITE}${path}`, lastmod: dated.get(path) });
  }
  write(join(out, "sitemap.xml"), r.sitemapXml(sitemap));
  write(join(out, "robots.txt"), r.robotsTxt(SITE));
  // REP '$' ends an exact match. A literal '?' admits query strings on the
  // same resource, including the homepage, without matching child files.
  const rightsPaths = [...resources].sort().flatMap(path => [path + "$", path + "?"]);
  write(join(out, ".well-known", "tdmrep.json"), r.tdmRep(rightsPaths));
  write(join(out, "license.xml"), r.rslLicense(SITE, siteText.links.email, rightsPaths));
  write(join(out, "trust.txt"), "datatrainingallowed=no\n");
  // The workflow uploads this separately from the website (task 0004, ADR 0020).
  if (socialManifest) {
    try {
      write(resolve(root, socialManifest), JSON.stringify(socialPosts, null, 2) + "\n");
    } catch {
      warn("could not write the social announcements manifest");
    }
  }

  const mode = offline ? "offline" : fixturePath ? `fixture ${fixturePath}` : `live ${REPO}`;
  console.log(`built ${relative(root, out)}/ (${mode}): ${posts.length} posts, ${projects.length} projects, ${count} guestbook signatures, ${gardenEntries.length} Garden entries, ${versions.size} fingerprinted assets`);
}

build().catch((error) => {
  console.error(`build failed: ${error.message}`);
  process.exit(1);
});
