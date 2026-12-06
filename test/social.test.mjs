import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { publishDiscord, publishSocial } from "../tools/publish-social.mjs";
import { announcements, socialCandidate } from "../tools/social.mjs";

const REPO = "EmilianoManaloIV/EmilianoManaloIV.github.io";
const SITE = "https://emilianomanaloiv.github.io";
const BRANCH = "social-publishing-state";
const optInLabel = { name: "share: social" };
const discordLabel = { name: "share: discord" };
const galleryLabel = { name: "share: linkedin-gallery" };
const noFetch = "globalThis.fetch = () => { process.exit(91); };";
const root = join(import.meta.dirname, "..");
const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "discussions.json"), "utf8"));
const discussion = fixture.discussions.find(({ number }) => number === 14);
const projectDiscussion = fixture.discussions.find(({ number }) => number === 24);
const projectPath = "/projects/24-orbit-sketch/";
const projectUrl = SITE + projectPath;
const candidate = {
  number: 14,
  title: "Learning shaders, one triangle at a time",
  text: [
    "Notes from my first week writing fragment shaders for the banner wireframes.",
    "What clicked",
    "Thinking in uv space made everything simpler.",
    "The banner's spin, as a clip instead of a GIF:",
    "Off-site video is dropped:",
  ].join("\n\n"),
  summary: "Notes from my first week writing fragment shaders for the banner wireframes.",
  url: SITE + "/rd/14-learning-shaders-one-triangle-at-a-time/",
  updatedAt: discussion.createdAt,
  image: {
    url: SITE + "/assets/img/rd-social.jpg",
    alt: "R&D on Emiliano Panday Manalo IV's website",
  },
};
const cover = readFileSync(join(root, "assets", "img", "rd-social.jpg"));
const articlePreview = readFileSync(join(import.meta.dirname, "fixtures", "article-preview.png"));
const sharedCandidate = { ...candidate, discord: true };
for (const post of [candidate, sharedCandidate]) {
  post.revision = createHash("sha256").update(JSON.stringify(post)).update(cover).digest("hex");
}
const linkedinSuffix = "\n\n" + candidate.url;
const xSuffix = "\n" + candidate.url;
const instagramSuffix = "\n\nRead it via the R&D link in my bio.";
const articleCopy = candidate.title + "\n\n" + candidate.text;
const copy = {
  linkedin: articleCopy + linkedinSuffix,
  x: articleCopy + xSuffix,
  instagram: articleCopy + instagramSuffix,
};
const ids = { linkedin: "linked-in-id", x: "x-id", instagram: "insta-id" };
const linkedinCard = { url: candidate.url, title: candidate.title, description: candidate.summary };
const inputFor = (channel, text = copy[channel]) => ({
  channelId: ids[channel], text, assets: [],
  mode: "shareNow", schedulingType: "automatic", needsApproval: false,
});
const photoAsset = ({ url, alt }) => ({ image: { url, ...(alt ? { metadata: { altText: alt } } : {}) } });
const instagramInput = {
  ...inputFor("instagram"),
  assets: [{ image: { url: candidate.image.url, metadata: { altText: candidate.image.alt } } }],
  metadata: { instagram: { type: "post", shouldShareToFeed: true } },
};
const env = {
  PAGES_DEPLOYED: "success",
  SOCIAL_PUBLISH: "true",
  GITHUB_ACTIONS: "true",
  GITHUB_REPOSITORY: REPO,
  GITHUB_REF: "refs/heads/main",
  GITHUB_TOKEN: "fake-github-token",
  BUFFER_API_KEY: "fake-buffer-key",
  BUFFER_ORGANIZATION_ID: "organization-id",
  BUFFER_CHANNEL_IDS: JSON.stringify(ids),
};

function buildFixture(t, content, { unreadableManifestPath = false, liveMock } = {}) {
  // The build only accepts an underscore-prefixed output directly inside the repo.
  const out = mkdtempSync(join(root, "_social-test-"));
  const temp = mkdtempSync(join(tmpdir(), "site-social-test-"));
  t.after(() => {
    rmSync(out, { recursive: true, force: true });
    rmSync(temp, { recursive: true, force: true });
  });
  const input = join(temp, "discussions.json");
  const manifest = unreadableManifestPath ? temp : join(temp, "social.json");
  writeFileSync(input, JSON.stringify(content));
  const result = spawnSync(process.execPath, [
    "--import", "data:text/javascript," + encodeURIComponent(liveMock ?? noFetch),
    join(root, "tools", "build.mjs"), ...(liveMock ? [] : ["--fixture", input]), "--out", basename(out), "--social-manifest", manifest,
  ], { cwd: root, encoding: "utf8", timeout: 15_000, ...(liveMock && { env: { ...process.env, GITHUB_TOKEN: "fake" } }) });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  return { out, manifest, posts: unreadableManifestPath ? null : JSON.parse(readFileSync(manifest, "utf8")), log: result.stdout };
}

function fixturePhoto(content, filename, alt, baseUrl = candidate.url) {
  const bytes = Buffer.from(content.media["https://github.com/user-attachments/assets/" + filename], "base64");
  const digest = createHash("sha256").update(bytes).digest("hex");
  return { url: baseUrl + `social-${digest}.${filename.split(".").at(-1)}`, alt };
}

const livePhoto = (url) => new Response(null, {
  headers: { "Content-Type": url.endsWith(".png") ? "image/png" : "image/jpeg" },
});

function attachJpeg(content, name, alt, width = 1080, height = 1080) {
  const src = "https://github.com/user-attachments/assets/" + name + ".jpg";
  // A synthetic JPEG frame header is enough for the build's media inspection.
  const bytes = Buffer.from("ffd8ffc0000b080000000001011100ffd9", "hex");
  bytes.writeUInt16BE(height, 7);
  bytes.writeUInt16BE(width, 9);
  content.media[src] = bytes.toString("base64");
  return `<p><img src="${src}" alt="${alt}"></p>`;
}

function attachArticlePreview(content, name, alt) {
  const src = "https://github.com/user-attachments/assets/" + name + ".png";
  content.media[src] = articlePreview.toString("base64");
  return `<p><img src="${src}" alt="${alt}"></p>`;
}

const accepted = (channelId) => ({
  data: { createPost: { __typename: "PostActionSuccess", post: { id: "buffer-" + channelId } } },
});

function mockPublisher({
  post = candidate,
  current = discussion,
  page = `<link rel="canonical" href="${post.url}"><!-- social-revision: ${post.revision} -->`,
  submit = accepted,
  instagramType = "business",
  channelStatus = () => 200,
  headImage = (url) => {
    assert.equal(url, candidate.image.url);
    return new Response(null, { headers: { "Content-Type": "image/jpeg" } });
  },
  loadCurrent = (after) => {
    assert.equal(after, null);
    return current;
  },
  onStateWrite = () => {}, legacyState, initialState,
} = {}) {
  const calls = [];
  const reports = [];
  const states = [];
  const mutations = [];
  let file = initialState && { sha: "initial", content: Buffer.from(JSON.stringify(initialState)).toString("base64") };
  const statePath = `https://api.github.com/repos/${REPO}/contents/${post.kind === "garden" ? "garden-" + post.gardenId : post.number}.json`;
  return {
    calls, reports, states, mutations,
    report: (...args) => reports.push(args),
    async fetch(url, { method = "GET", body, headers } = {}) {
      const payload = body && JSON.parse(body);
      calls.push({ url, method, payload });
      if (post.kind === "garden" && method === "GET" && new RegExp("^https://api[.]github[.]com/repos/" + REPO.replace(".", "[.]") + "/contents/[0-9]+[.]json[?]ref=" + BRANCH + "$").test(url)) {
        return legacyState ? Response.json({ sha: "legacy", content: Buffer.from(JSON.stringify(legacyState)).toString("base64") }) : new Response(null, { status: 404 });
      }
      if (method === "GET" && url === statePath + "?ref=" + BRANCH) {
        return file ? Response.json(file) : new Response(null, { status: 404 });
      }
      if (method === "PUT" && url === statePath) {
        assert.equal(payload.branch, BRANCH);
        assert.equal(payload.sha, file?.sha, "each write uses the most recent status file SHA");
        states.push(JSON.parse(Buffer.from(payload.content, "base64").toString("utf8")));
        file = { sha: "revision-" + states.length, content: payload.content };
        onStateWrite(states.at(-1));
        return Response.json({ content: { sha: file.sha } });
      }
      if (method === "POST" && url === "https://api.github.com/graphql") {
        const [owner, name] = REPO.split("/");
        const { after } = payload.variables;
        assert.deepEqual(payload.variables, { owner, name, number: post.number, after });
        assert.match(payload.query, /discussion\(number: \$number\)/);
        assert.match(payload.query, /labels\(first: \d+, after: \$after\)/);
        const live = loadCurrent(after);
        const labels = { pageInfo: { hasNextPage: false, endCursor: null }, ...live.labels };
        return Response.json({ data: { repository: { discussion: { ...live, labels } } } });
      }
      if (method === "GET" && url === post.url) return new Response(typeof page === "function" ? page() : page);
      if (method === "HEAD") return headImage(url);
      if (method === "POST" && url === "https://api.buffer.com") {
        assert.equal(headers.Authorization, "Bearer fake-buffer-key");
        assert.equal(headers["Content-Type"], "application/json");
        if (payload.query.includes("channels(")) {
          assert.match(payload.query, /\$organization: OrganizationId!/);
          assert.match(payload.query, /channels\(input: \{ organizationId: \$organization \}\) \{ id service type isDisconnected \}/);
          assert.deepEqual(payload.variables, { organization: "organization-id" });
          const status = channelStatus();
          if (status !== 200) return new Response(null, { status });
          return Response.json({ data: { channels: [
            { id: ids.linkedin, service: "linkedin" },
            { id: ids.x, service: "twitter" },
            { id: ids.instagram, service: "instagram", type: instagramType },
          ] } });
        }
        assert.match(payload.query, /\$input: CreatePostInput!/);
        assert.match(payload.query, /createPost\(input: \$input\)\s*\{\s*__typename/);
        assert.match(payload.query, /\.\.\. on PostActionSuccess \{ post \{ id \} \}/);
        const { input } = payload.variables;
        mutations.push({ input, stateAtSubmission: states.at(-1) });
        return Response.json(submit(input.channelId, input));
      }
      assert.fail(`Unexpected mocked request: ${method} ${url}`);
    },
  };
}

test("only opted-in owner discussions announce and comment photos never supply card art (tasks 0004, 0008, 0013, 0016)", async (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  const comment = post.comments.nodes[0];
  comment.bodyHTML += '<p>Keep this visitor comment on the site.</p>'
    + attachArticlePreview(content, "comment", "A visitor's PNG");
  for (const item of content.discussions.filter(({ number }) => [12, 3, 23].includes(number))) {
    item.labels ??= { nodes: [] };
    item.labels.nodes.push(optInLabel);
  }
  content.discussions.find(({ number }) => number === 21).labels.nodes.push(galleryLabel);
  const { out, posts } = buildFixture(t, content);
  assert.deepEqual(posts, [sharedCandidate], "untagged R&D and projects, tagged visitors, and the tagged guestbook are excluded");
  const untaggedProject = readFileSync(join(out, projectPath, "index.html"), "utf8");
  assert.doesNotMatch(untaggedProject, /social-revision/);
  assert.ok(!existsSync(join(out, "social.json")), "the manifest is outside the deployed site");
  const article = join(out, new URL(candidate.url).pathname);
  const page = readFileSync(join(article, "index.html"), "utf8");
  assert.match(page, /Keep this visitor comment on the site\./);
  assert.match(page, /alt="A visitor&#39;s PNG"/, "the eligible visitor image is displayed in the comments");
  assert.match(page, /<meta name="twitter:card" content="summary">/);
  assert.doesNotMatch(page, /<meta (?:property="og:image|name="twitter:image)/);
  const mock = mockPublisher({ post: sharedCandidate, page });
  assert.equal(await publishSocial(posts, env, mock), true);

  // Buffer's CreatePostInput, including asset alt text and Instagram feed metadata.
  assert.deepEqual(mock.mutations.map(({ input }) => input), [
    { ...inputFor("linkedin"), metadata: { linkedin: { linkAttachment: linkedinCard } } },
    inputFor("x"),
    instagramInput,
  ]);
  assert.equal(mock.calls.filter(({ method, url }) => method === "HEAD" && url === candidate.image.url).length, 1);
  assert.equal(mock.calls.filter(({ payload }) => payload?.query?.includes("channels(")).length, 1);
  for (const [index, [channel, channelId]] of Object.entries(ids).entries()) {
    const claim = mock.mutations[index].stateAtSubmission[channel];
    assert.ok(Number.isFinite(Date.parse(claim.attemptedAt)));
    assert.equal(claim.channelId, channelId);
    assert.equal(claim.url, candidate.url);
    assert.equal(claim.revision, sharedCandidate.revision);
    assert.equal(claim.status, "pending");
    assert.deepEqual(mock.states.at(-1)[channel], { ...claim, status: "accepted", bufferId: "buffer-" + channelId });
  }

  const callsBefore = mock.calls.length;
  const renamed = { ...sharedCandidate, title: "Shader notes", url: SITE + "/rd/14-shader-notes/" };
  assert.equal(await publishSocial([renamed], env, mock), true);
  assert.deepEqual(mock.calls.slice(callsBefore).map(({ method, url }) => [method, url]), [
    ["GET", `https://api.github.com/repos/${REPO}/contents/14.json?ref=${BRANCH}`],
  ], "renaming an accepted Discussion only reads its existing record");
});

test("A Garden article and its R&D card count visible replies from the next GraphQL page (task 0034)", (t) => {
  const end = { hasNextPage: false, endCursor: null };
  const parentId = "DC_fixture_parent_66";
  const cursor = "fixture-replies-cursor";
  const entry = {
    ...discussion, number: 66, title: "Reply pagination", createdAt: "2026-12-03T12:00:00Z",
    updatedAt: "2026-12-04T12:00:00Z", url: "https://github.com/" + REPO + "/discussions/66",
    labels: { nodes: [{ name: "garden: publish" }], pageInfo: end },
    body: "### Writing\n\nPublic field notes.", bodyHTML: "<h3>Writing</h3><p>Public field notes.</p>",
    comments: { totalCount: 1, pageInfo: end, nodes: [{
      id: parentId, isMinimized: false,
      replies: { pageInfo: { hasNextPage: true, endCursor: cursor }, nodes: [{ isMinimized: false }] },
    }] },
  };
  const repository = { discussionCategories: { nodes: [{ name: "R&D" }] }, discussions: { nodes: [entry], pageInfo: end } };
  const replies = { pageInfo: end, nodes: [{ isMinimized: false }, { isMinimized: true }, { isMinimized: false }] };
  const liveMock = `
    import assert from "node:assert/strict";
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "https://api.github.com/graphql");
      assert.equal(options.method, "POST");
      const { query, variables } = JSON.parse(options.body);
      if (variables.cursor === null) return Response.json({ data: { repository: ${JSON.stringify(repository)} } });
      assert.deepEqual(variables, ${JSON.stringify({ id: parentId, after: cursor })});
      assert.match(query, /node\\s*\\(\\s*id\\s*:\\s*\\$id\\s*\\)/);
      assert.match(query, /replies\\s*\\([^)]*after\\s*:\\s*\\$after/);
      return Response.json({ data: { node: { replies: ${JSON.stringify(replies)} } } });
    };
  `;
  const { out } = buildFixture(t, fixture, { liveMock });
  const path = "/rd/66-reply-pagination/";
  const article = readFileSync(join(out, path, "index.html"), "utf8").match(/<article\b[^>]*>[\s\S]*?<\/article>/)[0];
  const listing = readFileSync(join(out, "rd/index.html"), "utf8");
  const card = listing.match(/<li class="post-card">[\s\S]*?<\/li>/g)?.find((item) => item.includes('href="' + path + '"'));
  assert.ok(card, "Garden entry in the R&D collection");
  for (const surface of [article, card]) assert.match(surface, /\b4 comments\b/);
});

test("the live build and publishers follow a project's paginated shared opt-in and gallery labels (tasks 0016, 0017, 0018)", async (t) => {
  const empty = { hasNextPage: false, endCursor: null };
  const labelPages = {
    "project-opt-in": {
      nodes: [optInLabel], pageInfo: { hasNextPage: true, endCursor: "project-gallery" },
    },
    "project-gallery": {
      nodes: [galleryLabel, { name: "skill: Hidden skill on next label page" }],
      pageInfo: empty,
    },
  };
  const summary = "This sketch draws shapes orbiting a point.";
  const current = {
    ...projectDiscussion,
    updatedAt: "2026-11-29T19:00:00Z",
    bodyHTML: '<p>Link: <a href="https://example.com/sketch">https://example.com/sketch</a></p><p>' + summary + '</p>',
    labels: { nodes: projectDiscussion.labels.nodes, pageInfo: { hasNextPage: true, endCursor: "project-opt-in" } },
  };
  const repo = {
    discussionCategories: { nodes: fixture.categories.map((name) => ({ name })) },
    discussions: { nodes: [current], pageInfo: empty },
  };
  const liveMock = `
    const pages = ${JSON.stringify(labelPages)};
    globalThis.fetch = async (url, options) => {
      if (url !== "https://api.github.com/graphql" || options.method !== "POST") process.exit(91);
      const { query, variables } = JSON.parse(options.body);
      if (variables.cursor === null) return Response.json({ data: { repository: ${JSON.stringify(repo)} } });
      const labels = pages[variables.after];
      if (variables.number !== 24 || !labels || !query.includes("labels(")) process.exit(91);
      return Response.json({ data: { repository: { discussion: { labels } } } });
    };
  `;
  const { out, posts } = buildFixture(t, fixture, { liveMock });
  assert.equal(posts.length, 1);
  const [post] = posts;
  assert.deepEqual(post, {
    kind: "project", number: 24, title: "Orbit Sketch", url: projectUrl,
    text: summary, summary, updatedAt: current.updatedAt, linkedinGallery: true, discord: true, revision: post.revision,
  });
  assert.match(post.revision, /^[a-f0-9]{64}$/);
  const page = readFileSync(join(out, projectPath, "index.html"), "utf8");
  assert.ok(page.includes(`<link rel="canonical" href="${projectUrl}">`));
  assert.ok(!page.includes("Hidden skill on next label page"), "extra social label pages do not change the visible skills");
  assert.ok(page.includes(`<!-- social-revision: ${post.revision} -->`));
  assert.match(page, /href="https:\/\/example\.com\/sketch"/, "the external project link is still on the page");

  const mock = mockPublisher({
    post, page,
    loadCurrent: (after) => after === null ? current : { ...current, labels: labelPages[after] },
    headImage: (url) => assert.fail("A photo-free project must not look up " + url),
  });
  await publishSocial(posts, env, mock);
  const captions = "Orbit Sketch\n\n" + summary;
  assert.deepEqual(mock.mutations.map(({ input }) => input), [
    { ...inputFor("linkedin", captions + "\n\n" + projectUrl),
      metadata: { linkedin: { linkAttachment: { url: projectUrl, title: "Orbit Sketch", description: summary } } } },
    inputFor("x", captions + "\n" + projectUrl),
  ]);
  const cursors = mock.calls.filter(({ url }) => url === "https://api.github.com/graphql")
    .map(({ payload }) => payload.variables.after);
  assert.ok(cursors.includes("project-opt-in"));
  assert.ok(cursors.includes("project-gallery"));
  assert.ok(!mock.calls.some(({ method }) => method === "HEAD"));

  const discord = mockDiscord({
    post, page, loadCurrent: (after) => after === null ? current : { ...current, labels: labelPages[after] },
  });
  assert.equal(await publishDiscord(posts, discordEnv, discord), true);
  const discordCursors = discord.calls.filter(({ url }) => url === "https://api.github.com/graphql")
    .map(({ payload }) => payload.variables.after);
  assert.deepEqual(discordCursors, [null, "project-opt-in", null, "project-opt-in"]);
  assert.deepEqual(discord.submissions.map(({ input }) => input.embeds), [[{
    title: post.title, url: projectUrl, color: 0x45e8a2, footer: { text: "Projects" }, description: summary,
  }]]);
  assert.ok(!discord.calls.some(({ method }) => method === "HEAD"));
});

const studio = { type: 1, guild_id: "1576818387529637888", channel_id: "1576818436602990672" };
const fakeDiscordToken = "synthetic-private-discord-token";
const webhook = "https://discord.com/api/webhooks/123456/" + fakeDiscordToken;
const discordEndpoint = webhook + "?wait=true";
const discordEnv = {
  PAGES_DEPLOYED: "success", DISCORD_PUBLISH: "true", DISCORD_WEBHOOK_URL: webhook,
  GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: REPO, GITHUB_REF: "refs/heads/main", GITHUB_TOKEN: "fake-github-token",
};
const discordPost = { ...candidate, discord: true, buffer: false };
const discordDiscussion = { ...discussion, labels: { nodes: [discordLabel] } };
const discordMessage = { id: "1234567890123456789", channel_id: studio.channel_id };

function mockDiscord({ destination = studio, send = () => Response.json(discordMessage), ...options } = {}) {
  const mock = mockPublisher({ post: discordPost, current: discordDiscussion, ...options });
  const fetch = mock.fetch;
  const submissions = [];
  return {
    ...mock, submissions,
    async fetch(url, { method = "GET", ...request } = {}) {
      if (url === webhook || url === discordEndpoint) {
        const { body, headers, redirect } = request;
        mock.calls.push({ url, method });
        assert.equal(redirect, "error");
        if (url === webhook) {
          assert.equal(method, "GET");
          assert.equal(body, undefined);
          return Response.json(destination);
        }
        assert.equal(method, "POST");
        assert.equal(headers["Content-Type"], "application/json");
        submissions.push({ input: JSON.parse(body), stateAtSubmission: mock.states.at(-1) });
        return send();
      }
      return fetch(url, { method, ...request });
    },
  };
}

test("R&D and Projects share to Buffer and Discord with one label, and Discord previews dual labels once (task 0018)", async (t) => {
  const content = structuredClone(fixture);
  const tags = new Map([[11, [discordLabel]], [21, [optInLabel]], [24, [optInLabel, discordLabel]], [12, [discordLabel]],
    [23, [discordLabel]], [3, [discordLabel]]]);
  for (const item of content.discussions) {
    if (tags.has(item.number)) item.labels = { nodes: tags.get(item.number) };
  }
  const { out, posts } = buildFixture(t, content);
  assert.deepEqual(posts.map(({ number, buffer, discord }) => [number, buffer, discord]).sort((a, b) => a[0] - b[0]), [
    [11, false, true], [14, undefined, true], [21, undefined, true], [24, undefined, true],
  ]);
  for (const post of posts) {
    const page = readFileSync(join(out, new URL(post.url).pathname, "index.html"), "utf8");
    assert.match(post.revision, /^[a-f0-9]{64}$/);
    assert.ok(page.includes(`<!-- social-revision: ${post.revision} -->`));
  }
  const mock = mockDiscord();
  assert.equal(await publishDiscord(posts, { ...discordEnv, DISCORD_PUBLISH: "false", SOCIAL_PUBLISH: "true" }, mock), true);
  assert.deepEqual(mock.reports.map(([{ number }, channel, status]) => [number, channel, status]).sort(), [
    [11, "discord", "preview"], [14, "discord", "preview"], [21, "discord", "preview"], [24, "discord", "preview"],
  ]);
  mock.reports.length = 0;
  assert.equal(await publishSocial(posts, { ...discordEnv, SOCIAL_PUBLISH: "false" }, mock), true);
  assert.deepEqual(mock.reports.map(([{ number }, channel, status]) => [number, channel, status]).sort(), [
    [14, "instagram", "preview"], [14, "linkedin", "preview"], [14, "x", "preview"],
    [21, "instagram", "preview"], [21, "linkedin", "preview"], [21, "x", "preview"],
    [24, "instagram", "preview"], [24, "linkedin", "preview"], [24, "x", "preview"],
  ]);
  assert.equal(await publishSocial(posts.filter(({ number }) => number === 11), { ...discordEnv, SOCIAL_PUBLISH: "true" }, mock), true);
  assert.deepEqual(mock.calls, []);
});

test("pre-0018 Buffer manifests with no Discord opt-in are skipped by Discord (task 0018)", async () => {
  const mock = mockDiscord({ post: candidate, current: discussion });
  for (const enabled of ["false", "true"]) {
    assert.equal(await publishDiscord([candidate], { ...discordEnv, DISCORD_PUBLISH: enabled }, mock), true);
  }
  assert.deepEqual(mock.reports, []);
  assert.deepEqual(mock.calls, []);
});

test("Discord sends only to the verified Studio endpoint, with mentions disabled and one hashed author photo (task 0017)", async (t) => {
  const content = structuredClone(fixture);
  const article = content.discussions.find(({ number }) => number === 14);
  article.labels.nodes = [discordLabel];
  article.bodyHTML += attachArticlePreview(content, "studio-author", "The author's preview");
  article.comments.nodes[0].bodyHTML += attachJpeg(content, "studio-visitor", "A visitor's image");
  const { out, posts } = buildFixture(t, content);
  const [post] = posts;
  assert.equal(posts.length, 1);
  const photo = fixturePhoto(content, "studio-author.png", "The author's preview");
  const page = readFileSync(join(out, new URL(post.url).pathname, "index.html"), "utf8");
  assert.match(page, /alt="A visitor&#39;s image"/);
  assert.deepEqual(readFileSync(join(out, new URL(photo.url).pathname)), articlePreview);
  const mock = mockDiscord({ post, page, headImage: livePhoto });

  assert.equal(await publishDiscord(posts, discordEnv, mock), true);
  assert.deepEqual(mock.calls.filter(({ url }) => url.startsWith("https://discord.com/")), [
    { method: "GET", url: webhook }, { method: "POST", url: discordEndpoint },
  ]);
  assert.deepEqual(mock.calls.filter(({ method }) => method === "HEAD").map(({ url }) => url), [photo.url]);
  const [submission] = mock.submissions;
  assert.deepEqual(submission.input, {
    allowed_mentions: { parse: [] },
    embeds: [{
      title: post.title, url: post.url, description: post.summary, color: 0x45e8a2,
      footer: { text: "R&D" }, image: { url: photo.url },
    }],
  });
  const { discord: claim } = submission.stateAtSubmission;
  assert.ok(Number.isFinite(Date.parse(claim.attemptedAt)));
  assert.deepEqual(claim, {
    channelId: studio.channel_id, url: post.url, revision: post.revision, attemptedAt: claim.attemptedAt, status: "pending",
  });
  assert.deepEqual(mock.states, [
    { discord: claim }, { discord: { ...claim, status: "accepted", discordId: discordMessage.id } },
  ]);
  assert.ok(!JSON.stringify(mock.states).includes(fakeDiscordToken));

  const before = mock.calls.length;
  assert.equal(await publishDiscord([{ ...post, revision: "a".repeat(64) }], discordEnv, mock), true);
  assert.deepEqual(mock.calls.slice(before).map(({ method, url }) => [method, url]), [
    ["GET", `https://api.github.com/repos/${REPO}/contents/${post.kind === "garden" ? "garden-" + post.gardenId : post.number}.json?ref=${BRANCH}`],
  ], "a later deployment cannot replay a confirmed send");
});

test("Discord rejects remote and unhashed manifest photos and drops an unavailable hashed photo (task 0017)", async () => {
  const mock = mockDiscord();
  for (const url of [
    "https://github.com/user-attachments/assets/test.png",
    discordPost.url + "author.png",
    SITE + "/assets/img/rd-social.jpg",
    SITE + "/rd/99-other/social-" + "a".repeat(64) + ".png",
  ]) {
    await assert.rejects(publishDiscord([{ ...discordPost, images: { x: { url } } }], discordEnv, mock),
      /Invalid article or image URL/);
  }
  assert.deepEqual(mock.calls, []);

  const url = discordPost.url + "social-" + "b".repeat(64) + ".png";
  const unreachable = mockDiscord({ headImage: () => new Response(null, { status: 404 }) });
  assert.equal(await publishDiscord([{ ...discordPost, images: { x: { url } } }], discordEnv, unreachable), true);
  assert.deepEqual(unreachable.calls.filter(({ method }) => method === "HEAD").map((call) => call.url), [url]);
  assert.equal(unreachable.submissions.length, 1);
  assert.ok(!("image" in unreachable.submissions[0].input.embeds[0]));
});

test("Discord requires a successful production deployment, the current owner opt-in, and the canonical revision (task 0017)", async (t) => {
  const cases = [
    ["failed Pages deploy", { PAGES_DEPLOYED: "failure" }, {}, true],
    ["other branch", { GITHUB_REF: "refs/heads/preview" }, {}, /production workflow/],
    ["different owner", {}, { current: { ...discordDiscussion, author: { login: "someone-else" } } }, true],
    ["different category", {}, { current: { ...discordDiscussion, category: { name: "Guestbook" } } }, true],
    ["neither share label", {}, { current: { ...discordDiscussion, labels: { nodes: [galleryLabel] } } }, true],
    ["an updated Discussion", {}, { current: { ...discordDiscussion, updatedAt: "2026-11-29T19:00:00Z" } }, false],
    ["stale Pages revision", {}, { page: `<link rel="canonical" href="${discordPost.url}"><!-- social-revision: stale -->` }, false],
    ["wrong canonical URL", {}, { page: `<link rel="canonical" href="${SITE}/"><!-- social-revision: ${discordPost.revision} -->` }, false],
  ];
  for (const [name, changes, options, expected] of cases) {
    await t.test(name, async () => {
      const mock = mockDiscord(options);
      const result = publishDiscord([discordPost], { ...discordEnv, ...changes }, mock);
      if (expected instanceof RegExp) await assert.rejects(result, expected);
      else assert.equal(await result, expected);
      assert.ok(!mock.calls.some(({ url }) => url.startsWith("https://discord.com/")));
      assert.deepEqual(mock.states, []);
      if (changes.PAGES_DEPLOYED) {
        assert.deepEqual(mock.calls, []);
        assert.deepEqual(mock.reports, []);
      }
    });
  }
});

test("Discord rechecks both share labels after claiming the send (tasks 0017, 0018)", async (t) => {
  for (const [name, remaining] of [
    ["shared label remains", [optInLabel]],
    ["Discord alias remains", [discordLabel]],
    ["both labels removed", []],
  ]) {
    await t.test(name, async () => {
      const current = { ...discussion, labels: { nodes: [optInLabel, discordLabel] } };
      const mock = mockDiscord({
        current,
        post: sharedCandidate,
        onStateWrite: (state) => {
          if (state.discord.status === "pending") current.labels.nodes = remaining;
        },
      });
      assert.equal(await publishDiscord([sharedCandidate], discordEnv, mock), true);
      assert.equal(mock.submissions.length, remaining.length);
      assert.deepEqual(mock.states.map(({ discord }) => discord.status),
        ["pending", remaining.length ? "accepted" : "not_sent"]);
      if (!remaining.length) {
        assert.ok(!mock.calls.some(({ url }) => url === webhook));
        assert.equal(mock.states.at(-1).discord.reason, "discussion no longer eligible");
      }
    });
  }
});

test("an accepted Discord announcement stays accepted after switching labels and editing the article (task 0018)", async (t) => {
  const content = structuredClone(fixture);
  const current = content.discussions.find(({ number }) => number === candidate.number);
  const { out, posts: [post] } = buildFixture(t, content);
  const pagePath = new URL(post.url).pathname;
  let deployed = out;
  const mock = mockDiscord({ post, current, page: () => readFileSync(join(deployed, pagePath, "index.html"), "utf8") });

  assert.equal(await publishDiscord([post], discordEnv, mock), true);
  assert.equal(mock.states.at(-1).discord.status, "accepted");

  current.labels.nodes = [discordLabel];
  current.bodyHTML += "<p>Updated shader notes.</p>";
  current.updatedAt = "2026-11-29T19:00:00Z";
  const { out: updatedOut, posts: [updated] } = buildFixture(t, content);
  deployed = updatedOut;
  assert.equal(updated.number, post.number);
  assert.equal(updated.discord, true);
  assert.equal(updated.buffer, false);
  assert.notEqual(updated.revision, post.revision);

  const before = mock.calls.length;
  assert.equal(await publishDiscord([updated], discordEnv, mock), true);
  assert.deepEqual(mock.calls.slice(before).map(({ method, url }) => [method, url]), [
    ["GET", `https://api.github.com/repos/${REPO}/contents/${post.kind === "garden" ? "garden-" + post.gardenId : post.number}.json?ref=${BRANCH}`],
  ]);
  assert.equal(mock.submissions.length, 1);
  assert.equal(mock.states.length, 2);
});

test("Discord refuses a webhook for another channel, guild, or webhook type (task 0017)", async (t) => {
  for (const [field, value] of [["channel_id", "123"], ["guild_id", "456"], ["type", 2]]) {
    await t.test(field, async () => {
      const mock = mockDiscord({ destination: { ...studio, [field]: value } });
      assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
      assert.deepEqual(mock.calls.filter(({ url }) => url.startsWith("https://discord.com/")), [{ method: "GET", url: webhook }]);
      assert.deepEqual(mock.states.map(({ discord }) => discord.status), ["pending", "not_sent"]);
      assert.match(mock.reports.at(-1)[2], /Could not verify the Studio #website-updates webhook destination/);
    });
  }
});

test("a webhook changed during the claim is checked again before Discord can send (task 0017)", async () => {
  const destination = { ...studio };
  const mock = mockDiscord({ destination, onStateWrite: () => { destination.channel_id = "1234567890123456789"; } });
  assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
  assert.deepEqual(mock.submissions, []);
  assert.equal(mock.states.at(-1).discord.status, "not_sent");
});

test("a Discord confirmation in a different channel preserves the IDs for review (task 0017)", async () => {
  const deliveredChannelId = "1234567890123456788";
  const mock = mockDiscord({ send: () => Response.json({ ...discordMessage, channel_id: deliveredChannelId }) });
  assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
  const claim = mock.states.at(-1).discord;
  assert.equal(claim.status, "pending");
  assert.equal(claim.discordId, discordMessage.id);
  assert.equal(claim.deliveredChannelId, deliveredChannelId);
  assert.match(mock.reports.at(-1)[2], /confirmed delivery to a different channel/);
  assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
  assert.equal(mock.submissions.length, 1);
});

test("a malformed announcement for only one destination does not block the other (task 0017)", async () => {
  const malformed = { updatedAt: "invalid" };
  const buffer = mockPublisher();
  const discord = mockDiscord();
  const preview = { PAGES_DEPLOYED: "success" };
  assert.equal(await publishSocial([candidate, { ...discordPost, ...malformed }], preview, buffer), true);
  assert.equal(await publishDiscord([discordPost, { ...candidate, ...malformed }], preview, discord), true);
  assert.equal(buffer.reports.length, 3);
  assert.equal(discord.reports.length, 1);
});

test("Amodeus pings one subscription role for each shared article category and skips replays (task 0019)", async (t) => {
  const botToken = "synthetic-amodeus-token";
  const bot = { id: "1576831111111111111", username: "Amodeus", bot: true };
  const roles = { rd: "1576832222222222222", project: "1576833333333333333" };
  const settings = { ...discordEnv, DISCORD_BOT_TOKEN: botToken, DISCORD_PING_ROLES: JSON.stringify(roles) };
  const { content } = optedInProject();
  content.discussions.find(({ number }) => number === 24).labels.nodes = [optInLabel];
  const project = buildProject(t, content);
  for (const [kind, post, page, current, roleName] of [
    ["rd", { ...candidate, discord: true }, undefined, discussion, "R&D Updates"],
    ["project", project.post, project.page, content.discussions.find(({ number }) => number === 24), "Project Updates"],
  ]) {
    const mock = mockPublisher({ post, page, current, headImage: livePhoto });
    const send = [];
    const fetch = async (url, options) => {
      if (!url.startsWith("https://discord.com/")) return mock.fetch(url, options);
      assert.equal(options.headers.Authorization, "Bot " + botToken);
      assert.equal(options.redirect, "error");
      const path = new URL(url).pathname;
      if (path === "/api/v10/users/@me") return Response.json(bot);
      if (path === "/api/v10/guilds/" + studio.guild_id + "/roles/" + roles[kind]) {
        return Response.json({ id: roles[kind], name: roleName, permissions: "0", mentionable: false });
      }
      if (path === "/api/v10/channels/" + studio.channel_id) {
        return Response.json({ id: studio.channel_id, guild_id: studio.guild_id,
          permission_overwrites: [{ id: bot.id, type: 1, allow: "150528" }] });
      }
      assert.equal(path, "/api/v10/channels/" + studio.channel_id + "/messages");
      assert.equal(options.method, "POST");
      const message = JSON.parse(options.body);
      assert.equal(mock.states.at(-1).discord.status, "pending");
      assert.equal(message.content, "<@&" + roles[kind] + ">");
      assert.deepEqual(message.allowed_mentions, { parse: [], roles: [roles[kind]] });
      send.push(message);
      return Response.json({ ...discordMessage, author: { id: bot.id }, mention_roles: [roles[kind]] });
    };
    const preview = mockPublisher();
    assert.equal(await publishDiscord([post], { ...settings, DISCORD_PUBLISH: "false" }, preview), true);
    assert.equal(preview.calls.length, 0);
    assert.equal(preview.reports[0][3].role, roleName);
    assert.equal(await publishDiscord([post], settings, { ...mock, fetch }), true);
    assert.equal(await publishDiscord([post], settings, { ...mock, fetch }), true);
    assert.equal(send.length, 1);
    assert.equal(mock.states.at(-1).discord.roleId, roles[kind]);
    assert.ok(!JSON.stringify([mock.reports, mock.states]).includes(botToken));
  }
});

test("removing the shared label stops an in-flight Amodeus role ping (task 0019)", async () => {
  const post = { ...candidate, discord: true };
  let current = discussion;
  const mock = mockPublisher({ post, loadCurrent: () => current, onStateWrite: () => { current = discordDiscussion; } });
  assert.equal(await publishDiscord([post], {
    ...discordEnv, DISCORD_BOT_TOKEN: "synthetic-amodeus-token",
    DISCORD_PING_ROLES: '{"rd":"1576832222222222222","project":"1576833333333333333"}',
  }, mock), true);
  assert.equal(mock.states.at(-1).discord.status, "not_sent");
  assert.equal(mock.calls.some(({ url }) => url.startsWith("https://discord.com/")), false);
});

test("Amodeus checks the shared label after verifying permissions and before sending (task 0019)", async () => {
  const post = { ...candidate, discord: true };
  const rd = "1576832222222222222";
  const bot = { id: "1576831111111111111", username: "Amodeus", bot: true };
  let current = discussion;
  const mock = mockPublisher({ post, loadCurrent: () => current });
  const fetch = async (url, options) => {
    if (!url.startsWith("https://discord.com/")) return mock.fetch(url, options);
    assert.notEqual(options.method, "POST", "a removed shared label cannot trigger a ping");
    if (url.endsWith("/users/@me")) {
      current = discordDiscussion;
      return Response.json(bot);
    }
    if (url.endsWith("/roles/" + rd)) {
      return Response.json({ id: rd, name: "R&D Updates", permissions: "0", mentionable: false });
    }
    return Response.json({ id: studio.channel_id, guild_id: studio.guild_id,
      permission_overwrites: [{ id: bot.id, type: 1, allow: "150528" }] });
  };
  assert.equal(await publishDiscord([post], {
    ...discordEnv, DISCORD_BOT_TOKEN: "synthetic-amodeus-token",
    DISCORD_PING_ROLES: JSON.stringify({ rd, project: "1576833333333333333" }),
  }, { ...mock, fetch }), true);
  assert.equal(mock.states.at(-1).discord.status, "not_sent");
});

test("Discord-only articles keep the webhook and cannot ping a role (task 0019)", async () => {
  const mock = mockDiscord();
  assert.equal(await publishDiscord([discordPost], {
    ...discordEnv, DISCORD_PING_ROLES: '{"rd":"1576832222222222222","project":"1576833333333333333"}',
  }, mock), true);
  assert.equal(mock.submissions.length, 1);
  assert.deepEqual(mock.submissions[0].input.allowed_mentions, { parse: [] });
  assert.equal(mock.submissions[0].input.content, undefined);
});

test("Discord leaves ambiguous confirmations pending and never replays them (task 0017)", async (t) => {
  const outcomes = {
    "timeout": () => { throw new Error("Synthetic request error at " + webhook); },
    "server error": () => new Response(webhook, { status: 502 }),
    "empty success": () => new Response(null, { status: 204 }),
    "missing message ID": () => Response.json({ channel_id: studio.channel_id }),
    "invalid message ID": () => Response.json({ ...discordMessage, id: "invalid" }),
    "message ID as a number": () => Response.json({ ...discordMessage, id: 1234567890123456789 }),
    "message ID as an array": () => Response.json({ ...discordMessage, id: [discordMessage.id] }),
    "wrong confirmation channel": () => Response.json({ ...discordMessage, channel_id: "123" }),
  };
  for (const [name, send] of Object.entries(outcomes)) {
    await t.test(name, async () => {
      const mock = mockDiscord({ send });
      assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
      assert.equal(mock.submissions.length, 1);
      assert.deepEqual(mock.states.map(({ discord }) => discord.status), ["pending"]);
      assert.equal(mock.reports.at(-1)[2], "outcome unknown (pending)");
      const before = mock.calls.length;
      assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
      assert.equal(mock.calls.length, before + 1, "rerun reads only the pending status");
      assert.equal(mock.submissions.length, 1);
      assert.equal(mock.reports.at(-1)[2], "needs review (pending)");
      assert.ok(!JSON.stringify([mock.reports, mock.states]).includes(fakeDiscordToken));
    });
  }
});

test("a Discord rate limit leaves a reusable claim for a later run (task 0017)", async () => {
  let attempts = 0;
  const mock = mockDiscord({
    send: () => ++attempts === 1
      ? new Response(webhook, { status: 429, headers: { "Retry-After": "1" } })
      : Response.json(discordMessage),
  });
  assert.equal(await publishDiscord([discordPost], discordEnv, mock), false);
  assert.equal(attempts, 1, "the rate-limited run sends only once");
  assert.equal(mock.states.at(-1).discord.reason, "waiting for Discord rate limit");
  assert.equal(mock.reports.at(-1)[2], "waiting for Discord rate limit");
  assert.equal(await publishDiscord([discordPost], discordEnv, mock), true);
  assert.deepEqual(mock.states.map(({ discord }) => discord.status), ["pending", "not_sent", "pending", "accepted"]);
  assert.deepEqual(mock.submissions.map(({ input }) => input), [mock.submissions[0].input, mock.submissions[0].input]);
  assert.equal(mock.states.at(-1).discord.discordId, discordMessage.id);
  assert.ok(!JSON.stringify([mock.reports, mock.states]).includes(fakeDiscordToken));
});

test("the Discord CLI previews the card without requests or webhook details in summary and logs (task 0017)", (t) => {
  const content = structuredClone(fixture);
  const article = content.discussions.find(({ number }) => number === 14);
  article.labels.nodes = [discordLabel];
  article.bodyHTML += attachArticlePreview(content, "studio-preview", "The author's preview");
  const photo = fixturePhoto(content, "studio-preview.png", "The author's preview");
  const { manifest } = buildFixture(t, content);
  for (const enabled of [false, true]) {
    const summaryPath = join(manifest, "..", `summary-${enabled}.md`);
    const result = spawnSync(process.execPath, [
      "--import", "data:text/javascript," + encodeURIComponent(noFetch),
      join(root, "tools", "publish-social.mjs"), manifest, "--discord",
    ], {
      cwd: root, encoding: "utf8", timeout: 15_000,
      env: {
        ...discordEnv, GITHUB_STEP_SUMMARY: summaryPath, DISCORD_PUBLISH: String(enabled),
        DISCORD_WEBHOOK_URL: enabled ? webhook + "?invalid=true" : webhook,
      },
    });
    assert.ifError(result.error);
    assert.equal(result.status, enabled ? 1 : 0, result.stderr + result.stdout);
    const summary = readFileSync(summaryPath, "utf8");
    assert.ok(!(summary + result.stdout + result.stderr).includes(fakeDiscordToken));
    if (enabled) {
      assert.match(summary, /Configure the Studio webhook secret/);
      assert.match(result.stderr, /Configure the Studio webhook secret/);
    } else {
      assert.match(summary, /Discussion #14 · Discord: preview/);
      assert.ok(summary.includes(`<a href="${candidate.url}">${candidate.title}</a>`));
      assert.ok(summary.includes(`<p>${candidate.summary}</p>`));
      assert.ok(summary.includes(`![Discord card thumbnail](${photo.url})`));
    }
  }
});

function optedInProject() {
  const content = structuredClone(fixture);
  const project = content.discussions.find(({ number }) => number === 24);
  project.labels.nodes.push(optInLabel);
  return { content, project };
}

test("Classifying a previously shared project preserves its delivery identity and accepted channel receipts (task 0038)", async (t) => {
  const content = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/classified-projects.json"), "utf8"));
  const current = content.discussions.find((project) => project.number === 901);
  const original = { ...current,
    body: current.body.replace(/### Project type[\s\S]*?(?=### Write-up)/, ""),
    bodyHTML: current.bodyHTML.replace(/<h3 dir="auto">Project type[\s\S]*?(?=<h3 dir="auto">Write-up)/, ""),
  };
  const [before] = buildFixture(t, { ...content, discussions: [original] }).posts;
  current.updatedAt = "2026-12-07T12:00:00Z";
  const [after] = buildFixture(t, content).posts;
  assert.equal(after.number, 901);
  assert.equal(after.kind, "project");
  assert.equal(after.url, before.url);
  assert.equal(after.text, before.text);
  assert.equal(after.summary, before.summary);
  assert.notEqual(after.revision, before.revision);
  const receipt = { status: "accepted", revision: before.revision, url: before.url };
  const initialState = Object.fromEntries(["discord", "linkedin", "x", "instagram"].map((channel) => [channel, receipt]));
  const mock = mockPublisher({ post: after, current, initialState });
  assert.equal(await publishDiscord([after], discordEnv, mock), true);
  assert.equal(await publishSocial([after], env, mock), true);
  assert.deepEqual(mock.calls.map(({ method, url }) => [method, new URL(url).pathname]), [
    ["GET", "/repos/" + REPO + "/contents/901.json"], ["GET", "/repos/" + REPO + "/contents/901.json"],
  ]);
  assert.deepEqual(mock.states, []);
});

function buildProject(t, content) {
  const { posts, out } = buildFixture(t, content);
  const post = posts.find(({ number }) => number === 24);
  assert.ok(post, "the opted-in project has a social announcement");
  assert.equal(post.url, projectUrl);
  return { post, page: readFileSync(join(out, projectPath, "index.html"), "utf8") };
}

for (const gallery of [false, true]) {
  test("a project shares a LinkedIn " + (gallery ? "photo gallery" : "link card") + " and X photos (task 0016)", async (t) => {
    const { content, project } = optedInProject();
    if (gallery) project.labels.nodes.push(galleryLabel);
    const summary = "A sketchpad for orbital drawings.";
    project.bodyHTML = "<p>" + summary + "</p>"
      + attachArticlePreview(content, "project-preview", "Orbit screenshot")
      + attachJpeg(content, "project-detail", "Orbit detail");
    const { post, page } = buildProject(t, content);
    const png = fixturePhoto(content, "project-preview.png", "Orbit screenshot", projectUrl);
    const jpeg = fixturePhoto(content, "project-detail.jpg", "Orbit detail", projectUrl);
    const photos = [png, jpeg];
    const caption = "Orbit Sketch\n\n" + summary;
    const linkedinText = caption + "\n\n" + projectUrl;
    const linkAttachment = { url: projectUrl, title: "Orbit Sketch", description: summary, thumbnail: { url: png.url } };
    const xText = caption + "\n" + projectUrl;
    const instagramText = caption + "\n\nRead it via the Projects link in my bio.";
    assert.deepEqual(post.image, jpeg);

    const preview = mockPublisher({ post });
    assert.equal(await publishSocial([post], { PAGES_DEPLOYED: "success" }, preview), true);
    assert.deepEqual(preview.calls, []);
    assert.deepEqual(preview.reports, [
      [post, "linkedin", "preview", { text: linkedinText, linkAttachment, ...(gallery && { photos }) }],
      [post, "x", "preview", { text: xText, photos }],
      [post, "instagram", "preview", { text: instagramText, image: jpeg }],
    ]);

    const mock = mockPublisher({ post, page, current: project, headImage: livePhoto });
    assert.equal(await publishSocial([post], env, mock), true);
    assert.deepEqual(mock.mutations.map(({ input }) => input), [
      { ...inputFor("linkedin", linkedinText), ...(gallery
        ? { assets: photos.map(photoAsset) }
        : { metadata: { linkedin: { linkAttachment } } }) },
      { ...inputFor("x", xText), assets: photos.map(photoAsset) },
      { ...inputFor("instagram", instagramText), assets: [photoAsset(jpeg)], metadata: instagramInput.metadata },
    ]);
  });
}

test("Instagram waits for an eligible reachable project JPEG and resumes without repeating LinkedIn or X (task 0016)", async (t) => {
  const { content, project } = optedInProject();
  project.bodyHTML += attachArticlePreview(content, "png-only", "An eligible PNG for LinkedIn and X");
  let deployment = buildProject(t, content);
  const first = deployment.post;
  assert.equal(first.image, undefined);
  assert.ok(first.images.linkedin.url.endsWith(".png"));
  let checkedPhoto;
  let reachable = false;
  let bufferUnavailable = false;
  const mock = mockPublisher({
    post: first, page: () => deployment.page, current: project,
    channelStatus: () => bufferUnavailable ? 503 : 200,
    headImage(url) {
      if (url === first.images.linkedin.url) return livePhoto(url);
      assert.equal(url, checkedPhoto, "never probe the R&D cover for a project");
      return reachable ? livePhoto(url) : missingImage();
    },
  });
  await publishSocial([first], env, mock);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.linkedin, ids.x]);
  assert.deepEqual(mock.reports.at(-1), [first, "instagram", "Waiting for project photo"]);
  const acceptedChannels = { linkedin: mock.states.at(-1).linkedin, x: mock.states.at(-1).x };
  assert.equal(acceptedChannels.linkedin.status, "accepted");
  assert.equal(acceptedChannels.x.status, "accepted");
  assert.equal(mock.states.at(-1).instagram.status, "not_sent");

  project.updatedAt = "2026-11-29T19:00:00Z";
  project.bodyHTML += attachJpeg(content, "missing", "An eligible JPEG not yet reachable", 720, 720);
  deployment = buildProject(t, content);
  const second = deployment.post;
  checkedPhoto = fixturePhoto(content, "missing.jpg", "An eligible JPEG not yet reachable", projectUrl).url;
  assert.equal(second.image.url, checkedPhoto);
  assert.notEqual(second.revision, first.revision);
  bufferUnavailable = true;
  await publishSocial([second], env, mock);
  assert.deepEqual(mock.reports.at(-1), [second, "instagram", "Waiting for project photo"]);
  assert.equal(mock.states.at(-1).instagram.status, "not_sent");
  assert.equal(mock.states.at(-1).instagram.revision, second.revision);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.linkedin, ids.x]);

  bufferUnavailable = false;
  reachable = true;
  assert.equal(await publishSocial([second], env, mock), true);
  const instagramText = `${second.title}\n\n${second.text}\n\nRead it via the Projects link in my bio.`;
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.linkedin, ids.x, ids.instagram]);
  assert.deepEqual(mock.mutations.at(-1).input, {
    ...inputFor("instagram", instagramText), assets: [photoAsset(second.image)],
    metadata: instagramInput.metadata,
  });
  const { linkedin, x, instagram } = mock.states.at(-1);
  assert.deepEqual({ linkedin, x }, acceptedChannels);
  assert.equal(instagram.status, "accepted");
  assert.equal(instagram.revision, second.revision);
  assert.deepEqual(mock.calls.filter(({ method }) => method === "HEAD").map(({ url }) => url), [
    first.images.linkedin.url, first.images.x.url, second.image.url, second.image.url,
  ]);
  const mutationsBefore = mock.mutations.length;
  assert.equal(await publishSocial([second], env, mock), true);
  assert.equal(mock.mutations.length, mutationsBefore);
});

test("a stale project manifest cannot publish after a move, rename, or redeploy (task 0016)", async (t) => {
  const { content, project } = optedInProject();
  const { post, page } = buildProject(t, content);
  // Leave the old page reachable for the Discussion changes, so the live Discussion must veto them.
  for (const [change, current, livePage, reason, checksPage] of [
    ["moved to R&D", { ...project, category: { name: "R&D" } }, page, "discussion moved or renamed", false],
    ["moved to Guestbook", { ...project, category: { name: "Guestbook" } }, page, "discussion no longer eligible", false],
    ["renamed", { ...project, title: "Orbit Sketch 2" }, page, "discussion moved or renamed", false],
    ["opt-in removed", { ...project, labels: projectDiscussion.labels }, page, "discussion no longer eligible", false],
    ["no longer the owner's", { ...project, author: { login: "someone-else" } }, page, "discussion no longer eligible", false],
    ["updated upstream", { ...project, updatedAt: "2026-11-29T19:00:00Z" }, page, "waiting for live page", false],
    ["different deployed revision", project, page.replace(post.revision, "b".repeat(64)), "waiting for live page", true],
    ["different canonical URL", project, page.replace(`rel="canonical" href="${projectUrl}"`, `rel="canonical" href="${SITE}/projects/24/"`), "waiting for live page", true],
  ]) {
    await t.test(change, async () => {
      const mock = mockPublisher({ post, current, page: livePage });
      assert.equal(await publishSocial([post], env, mock), reason !== "waiting for live page");
      assert.deepEqual(mock.reports, [[post, null, reason]]);
      assert.deepEqual(mock.states, []);
      assert.deepEqual(mock.mutations, []);
      const publishedPageChecks = mock.calls.filter(({ method, url }) => method === "GET" && url === projectUrl);
      assert.equal(publishedPageChecks.length, Number(checksPage));
    });
  }
});

test("all three channels keep the complete opening paragraph and the paragraph break (task 0006)", (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  const first = "The shader scales the texture coordinates before sampling the image. ".repeat(2)
    + "I compared the color & contrast on both screens.";
  const second = "Next, add highlights.";
  post.bodyHTML = `<p>${first.replace(" & ", " &amp; ")}</p><p>${second}</p>`;

  const { posts: [announcement] } = buildFixture(t, content);
  const fullBody = first + "\n\n" + second;
  assert.ok(first.length > 160);
  assert.equal(announcement.text, fullBody);
  const fullCopy = candidate.title + "\n\n" + fullBody;
  assert.ok(fullCopy.length + 24 <= 280);
  assert.deepEqual(announcements(announcement), {
    linkedin: {
      text: fullCopy + linkedinSuffix,
      linkAttachment: {
        ...linkedinCard,
        description: "The shader scales the texture coordinates before sampling the image. ".repeat(2) + "I compared the…",
      },
    },
    x: { text: fullCopy + xSuffix },
    instagram: { text: fullCopy + instagramSuffix, image: candidate.image },
  });
});

test("social copy preserves punctuation and words next to inline markup (task 0006)", (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  post.bodyHTML = "<div>Use <code>uv</code>.</div><div>Re<em>render</em> the scene.</div>"
    + "<details><summary>More detail</summary><p>One more paragraph.</p></details>"
    + "<blockquote>Lead<p>Nested paragraph.</p></blockquote>";

  const { posts: [announcement] } = buildFixture(t, content);
  assert.equal(announcement.text, "Use uv.\n\nRerender the scene.\n\nMore detail\n\nOne more paragraph.\n\nLead\n\nNested paragraph.");
});

test("Instagram keeps the first compatible JPEG and its alt text when later photos repeat it (tasks 0004, 0014)", (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  post.bodyHTML += attachJpeg(content, "wide", "Too wide", 2160, 1080);
  post.bodyHTML += attachJpeg(content, "first", "Light &amp; shadow");
  post.bodyHTML += attachJpeg(content, "later", "A later JPEG");
  const { out, posts } = buildFixture(t, content);
  const image = Buffer.from(content.media["https://github.com/user-attachments/assets/first.jpg"], "base64");
  const digest = createHash("sha256").update(image).digest("hex");
  assert.deepEqual(posts[0].image, { url: candidate.url + "social-" + digest + ".jpg", alt: "Light & shadow" });
  assert.equal(posts[0].galleries?.instagram, undefined, "byte-identical JPEGs leave one Instagram photo");
  assert.deepEqual(readFileSync(join(out, new URL(posts[0].image.url).pathname)), image);
});

test("an unlabelled article shares its first eligible author image in Open Graph and X cards (task 0013)", (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  const alt = "Light &amp; shadow on the author&#39;s render";
  post.labels.nodes = [];
  post.bodyHTML += attachArticlePreview(content, "first-preview", alt);
  post.bodyHTML += attachArticlePreview(content, "later-preview", "A later author image");

  const { out, posts } = buildFixture(t, content);
  assert.deepEqual(posts, []);
  const article = join(out, new URL(candidate.url).pathname);
  const page = readFileSync(join(article, "index.html"), "utf8");
  const head = page.slice(0, page.indexOf("</head>"));
  assert.match(page, /<img src="img-1\.png" alt="A rendered triangle"/, "the small fixture image still renders");
  const image = page.match(/<img src="(img-\d+\.png)" alt="Light &amp; shadow on the author&#39;s render" width="1200" height="630"/);
  assert.ok(image, "the first eligible image is localized and displayed in the article");
  assert.deepEqual(readFileSync(join(article, image[1])), articlePreview);
  const imageUrl = candidate.url + image[1];
  assert.deepEqual(head.match(/<meta (?:property="og:image[^"]*"|name="twitter:(?:card|image[^"]*)") content="[^"]*">/g), [
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta property="og:image" content="${imageUrl}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta name="twitter:image" content="${imageUrl}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
  ]);
});

test("LinkedIn previews and submits a native card while X attaches two photos and Instagram uses its cover (tasks 0008, 0013, 0014)", async (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  post.bodyHTML = '<p><img src="https://github.com/user-attachments/assets/fixture-pixel.png" alt=""></p>' + post.bodyHTML;
  const pngSource = "https://github.com/user-attachments/assets/wide.png";
  const png = Buffer.from(content.media["https://github.com/user-attachments/assets/fixture-pixel.png"], "base64");
  // Only the PNG header dimensions are read by the build.
  png.writeUInt32BE(8193, 16);
  png.writeUInt32BE(900, 20);
  content.media[pngSource] = png.toString("base64");
  post.bodyHTML += `<p><img src="${pngSource}" alt="Light &amp; shadow with a literal &amp;lt; entity"></p>`;
  post.bodyHTML += attachJpeg(content, "banner", "The author&#39;s banner", 640, 320);
  post.bodyHTML += attachJpeg(content, "later", "A later photo", 800, 400);

  const { out, posts: [announcement] } = buildFixture(t, content);
  const photos = {};
  for (const [channel, extension, bytes, alt] of [
    ["linkedin", "png", png, "Light & shadow with a literal &lt; entity"],
    ["x", "jpg", Buffer.from(content.media["https://github.com/user-attachments/assets/banner.jpg"], "base64"), "The author's banner"],
  ]) {
    const digest = createHash("sha256").update(bytes).digest("hex");
    const url = candidate.url + `social-${digest}.${extension}`;
    photos[channel] = { url, alt };
    assert.deepEqual(readFileSync(join(out, new URL(url).pathname)), bytes);
  }
  assert.deepEqual(announcement.images, photos);
  assert.deepEqual(announcement.image, candidate.image);
  const xPhotos = [photos.x, fixturePhoto(content, "later.jpg", "A later photo")];
  assert.deepEqual(announcement.galleries, { x: xPhotos });

  const preview = mockPublisher();
  assert.equal(await publishSocial([announcement], { PAGES_DEPLOYED: "success" }, preview), true);
  assert.deepEqual(preview.calls, []);
  const linkAttachment = { ...linkedinCard, thumbnail: { url: photos.linkedin.url } };
  assert.deepEqual(preview.reports, [
    [announcement, "linkedin", "preview", { text: copy.linkedin, linkAttachment }],
    [announcement, "x", "preview", { text: copy.x, photos: xPhotos }],
    [announcement, "instagram", "preview", { text: copy.instagram, image: candidate.image }],
  ]);

  const page = readFileSync(join(out, new URL(announcement.url).pathname, "index.html"), "utf8");
  const mock = mockPublisher({ page, headImage: livePhoto });
  assert.equal(await publishSocial([announcement], env, mock), true);
  assert.deepEqual(mock.calls.filter(({ method }) => method === "HEAD").map(({ url }) => url),
    [photos.linkedin.url, ...xPhotos.map(({ url }) => url), candidate.image.url]);
  assert.deepEqual(mock.mutations.map(({ input }) => input), [
    { ...inputFor("linkedin"), metadata: { linkedin: { linkAttachment } } },
    { ...inputFor("x"), assets: xPhotos.map(photoAsset) },
    instagramInput,
  ]);
});

test("LinkedIn thumbnails and X photos use their own size and dimension limits (tasks 0008, 0013)", () => {
  const post = { ...discussion, path: new URL(candidate.url).pathname };
  const file = "img-1.png";
  for (const [reason, width, height, bytes, channels] of [
    ["X accepts exactly 5 MB", 800, 600, 5_000_000, ["linkedin", "x"]],
    ["X rejects one byte over 5 MB", 800, 600, 5_000_001, ["linkedin"]],
    ["X accepts exactly 8192 pixels in width", 8192, 600, 100, ["linkedin", "x"]],
    ["X accepts exactly 8192 pixels in height", 600, 8192, 100, ["linkedin", "x"]],
    ["X rejects one pixel over its width limit", 8193, 600, 100, ["linkedin"]],
    ["X rejects one pixel over its height limit", 600, 8193, 100, ["linkedin"]],
    ["LinkedIn accepts one byte below 10 MB", 800, 600, 9_999_999, ["linkedin"]],
    ["LinkedIn rejects photos at 10 MB", 800, 600, 10_000_000, []],
    ["LinkedIn accepts photos below 36,152,320 pixels", 5120, 7060, 100, ["linkedin", "x"]],
    ["LinkedIn rejects exactly 36,152,320 pixels", 5120, 7061, 100, ["x"]],
    ["a one-pixel-wide image is ignored", 1, 600, 100, []],
    ["a one-pixel-high image is ignored", 800, 1, 100, []],
  ]) {
    const media = new Map([[file, { file, width, height, bytes }]]);
    const announcement = socialCandidate(post, `<img src="${file}" alt="Article photo">`, media, SITE);
    const messages = announcements(announcement);
    assert.deepEqual(messages.linkedin.linkAttachment.thumbnail, channels.includes("linkedin")
      ? { url: candidate.url + file } : undefined, `${reason} (LinkedIn)`);
    assert.deepEqual(messages.x.image, channels.includes("x")
      ? { url: candidate.url + file, alt: "Article photo" } : undefined, `${reason} (X)`);
    assert.ok(messages.linkedin.text.endsWith(candidate.url), `${reason} (LinkedIn keeps the link)`);
    assert.ok(messages.x.text.endsWith(candidate.url), `${reason} (X keeps the link)`);
    assert.deepEqual(messages.instagram.image, candidate.image, `${reason} (Instagram keeps its JPEG cover)`);
  }
});

test("LinkedIn and X skip photos with alt text beyond their own limits (task 0008)", () => {
  const post = { ...discussion, path: new URL(candidate.url).pathname };
  const files = ["img-1.png", "img-2.png", "img-3.png"];
  const media = new Map(files.map((file) => [file, { file, width: 800, height: 600, bytes: 100 }]));
  const image = (file, length) => `<img src="${file}" alt="${"a".repeat(length)}">`;
  const first = image(files[0], 1001);
  const second = image(files[1], 1000);
  const third = image(files[2], 300);
  const filtered = socialCandidate(post, first + second + third, media, SITE);
  assert.equal(filtered.images.linkedin.url, candidate.url + files[2]);
  assert.equal(filtered.images.x.url, candidate.url + files[1]);
  assert.equal(socialCandidate(post, first, media, SITE).images, undefined);
  assert.equal(socialCandidate(post, image(files[0], 301), media, SITE).images.linkedin, undefined);
});

test("a missing LinkedIn thumbnail leaves a valid link card and X drops the wrong image type (tasks 0008, 0013)", async () => {
  const linkedin = { url: candidate.url + `social-${"a".repeat(64)}.png`, alt: "LinkedIn photo" };
  const x = { url: candidate.url + `social-${"b".repeat(64)}.jpg`, alt: "X photo" };
  const post = { ...candidate, images: { linkedin, x } };
  const mock = mockPublisher({ headImage(url) {
    if (url === linkedin.url) return new Response(null, { status: 404 });
    if (url === x.url) return new Response(null, { headers: { "Content-Type": "image/png" } });
    assert.equal(url, candidate.image.url);
    return new Response(null, { headers: { "Content-Type": "image/jpeg" } });
  } });
  assert.equal(await publishSocial([post], env, mock), true);
  assert.deepEqual(mock.calls.filter(({ method }) => method === "HEAD").map(({ url }) => url),
    [linkedin.url, x.url, candidate.image.url]);
  assert.deepEqual(mock.mutations.map(({ input }) => input), [
    { ...inputFor("linkedin"), metadata: { linkedin: { linkAttachment: linkedinCard } } },
    inputFor("x"),
    instagramInput,
  ]);
});

test("LinkedIn retries without a thumbnail only after Buffer definitively rejects that thumbnail (task 0013)", async () => {
  const thumbnail = { url: candidate.url + `social-${"a".repeat(64)}.png` };
  const post = { ...candidate, images: { linkedin: thumbnail } };
  const rejection = { __typename: "InvalidInputError", message: "Unable to fetch thumbnail" };
  for (const uncertain of [false, true]) {
    const mock = mockPublisher({
      headImage: (url) => new Response(null, { headers: { "Content-Type": url === thumbnail.url ? "image/png" : "image/jpeg" } }),
      submit(channel, input) {
        if (!input.metadata?.linkedin?.linkAttachment.thumbnail) return accepted(channel);
        return { data: { createPost: rejection }, ...(uncertain && { errors: [{ message: "Result uncertain" }] }) };
      },
    });
    assert.equal(await publishSocial([post], env, mock), !uncertain);
    const requests = mock.mutations.filter(({ input }) => input.channelId === ids.linkedin);
    assert.equal(requests.length, uncertain ? 1 : 2);
    assert.deepEqual(requests[0].input.metadata.linkedin.linkAttachment, { ...linkedinCard, thumbnail });
    if (!uncertain) assert.deepEqual(requests[1].input.metadata.linkedin.linkAttachment, linkedinCard);
    assert.equal(mock.states.at(-1).linkedin.status, uncertain ? "pending" : "accepted");
  }
});

test("a LinkedIn thumbnail retry can resume after the new page becomes live (task 0013)", async () => {
  const thumbnail = { url: candidate.url + `social-${"a".repeat(64)}.png` };
  const post = { ...candidate, images: { linkedin: thumbnail } };
  let ready = true;
  let thumbnailAttempts = 0;
  const mock = mockPublisher({
    loadCurrent: () => ready ? discussion : { ...discussion, updatedAt: "2026-11-29T00:00:00Z" },
    headImage: (url) => new Response(null, { headers: { "Content-Type": url === thumbnail.url ? "image/png" : "image/jpeg" } }),
    submit(channel, input) {
      if (!input.metadata?.linkedin?.linkAttachment.thumbnail) return accepted(channel);
      if (++thumbnailAttempts === 1) ready = false;
      return { data: { createPost: { __typename: "InvalidInputError", message: "Unable to fetch thumbnail" } } };
    },
  });
  assert.equal(await publishSocial([post], env, mock), false);
  assert.equal(mock.mutations.length, 1);
  assert.equal(mock.states.at(-1).linkedin.status, "not_sent");
  assert.equal(mock.states.at(-1).linkedin.reason, "waiting for live page");
  ready = true;
  assert.equal(await publishSocial([post], env, mock), true);
  assert.equal(mock.states.at(-1).linkedin.status, "accepted");
  assert.deepEqual(mock.mutations[2].input.metadata.linkedin.linkAttachment, linkedinCard);
});

test("a long article keeps its full title, body and media when Instagram needs the cover (task 0005)", (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  post.title = "Shader notes " + "波".repeat(3_100) + " complete title";
  const paragraph = "From first triangle to last pixel. ".repeat(100) + "End of the opening paragraph.";
  post.bodyHTML = `<p>${paragraph}</p>` + post.bodyHTML
    + attachJpeg(content, "tiny", "Tiny shader thumbnail", 319, 319)
    + "<p>End of the full article.</p>";

  const { out, posts: [announcement] } = buildFixture(t, content);
  assert.deepEqual(announcement.image, candidate.image);
  const article = join(out, new URL(announcement.url).pathname);
  const page = readFileSync(join(article, "index.html"), "utf8");
  assert.ok(page.includes(`<h1>${post.title}</h1>`), "the page retains the entire title");
  assert.ok(page.includes(`<p>${paragraph}</p>`), "the page retains the entire opening paragraph");
  assert.ok(page.includes("<p>End of the full article.</p>"));
  for (const [alt, source] of [
    ["A rendered triangle", "https://github.com/user-attachments/assets/fixture-pixel.png"],
    ["Tiny shader thumbnail", "https://github.com/user-attachments/assets/tiny.jpg"],
  ]) {
    const image = page.match(new RegExp(`<img src="([^"]+)" alt="${alt}"`));
    assert.ok(image, `the article displays ${alt}`);
    assert.deepEqual(readFileSync(join(article, image[1])), Buffer.from(content.media[source], "base64"));
  }
  const clip = page.match(/<video\b[^>]*\bsrc="([^"]+)"/);
  assert.ok(clip, "the article keeps its playable clip");
  const clipSource = "https://private-user-images.githubusercontent.com/1/fixture-clip.mp4?jwt=fixture";
  const clipPath = new URL(clip[1], announcement.url).pathname;
  assert.deepEqual(readFileSync(join(out, clipPath)), Buffer.from(content.media[clipSource], "base64"));
});

const missingImage = () => new Response(null, { status: 404 });

test("galleries preserve article order and the first alt text for each eligible photo (task 0014)", async (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  post.labels.nodes.push(galleryLabel);
  const first = attachJpeg(content, "first-gallery", "Light &amp; shadow");
  post.bodyHTML += first
    + attachArticlePreview(content, "gallery-png", "The author&#39;s PNG")
    + '<p><img src="https://github.com/user-attachments/assets/missing-gallery.jpg" alt="Unavailable"></p>'
    + attachJpeg(content, "one-pixel", "Ineligible everywhere", 1, 1080)
    + attachJpeg(content, "duplicate-gallery", "Duplicate with different alt")
    + attachJpeg(content, "wide-gallery", "", 1200, 400)
    + first
    + attachJpeg(content, "last-gallery", "Final JPEG", 800, 800);

  const { out, posts: [announcement] } = buildFixture(t, content);
  const firstPhoto = fixturePhoto(content, "first-gallery.jpg", "Light & shadow");
  const png = fixturePhoto(content, "gallery-png.png", "The author's PNG");
  const wide = fixturePhoto(content, "wide-gallery.jpg", "");
  const last = fixturePhoto(content, "last-gallery.jpg", "Final JPEG");
  const expected = {
    linkedin: [firstPhoto, png, wide, last],
    x: [firstPhoto, png, wide, last],
    instagram: [firstPhoto, last],
  };
  assert.equal(announcement.linkedinGallery, true);
  assert.deepEqual(announcement.galleries, expected);
  for (const photo of expected.linkedin) {
    const bytes = readFileSync(join(out, new URL(photo.url).pathname));
    assert.equal(basename(photo.url).split(".")[0], "social-" + createHash("sha256").update(bytes).digest("hex"));
  }

  const page = readFileSync(join(out, new URL(candidate.url).pathname, "index.html"), "utf8");
  const mock = mockPublisher({ current: post, page, headImage: livePhoto });
  assert.equal(await publishSocial([announcement], env, mock), true);
  assert.deepEqual(mock.mutations.map(({ input }) => input), [
    { ...inputFor("linkedin"), assets: expected.linkedin.map(photoAsset) },
    { ...inputFor("x"), assets: expected.x.map(photoAsset) },
    { ...instagramInput, assets: expected.instagram.map(photoAsset) },
  ]);
});

test("X previews four photos and backfills missing slots while LinkedIn and Instagram can publish twenty (task 0014)", async (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  post.labels.nodes.push(galleryLabel);
  post.bodyHTML = "<p>Twenty photos from a shader demo.</p>";
  const photos = Array.from({ length: 21 }, (_, index) => {
    const name = "demo-" + (index + 1);
    const alt = "Shader photo " + (index + 1);
    post.bodyHTML += attachJpeg(content, name, alt, 1000 + index, 1000);
    return fixturePhoto(content, name + ".jpg", alt);
  });
  const { out, manifest, posts } = buildFixture(t, content);
  const page = readFileSync(join(out, new URL(candidate.url).pathname, "index.html"), "utf8");
  const preview = spawnSync(process.execPath, [
    "--import", "data:text/javascript," + encodeURIComponent(noFetch),
    join(root, "tools", "publish-social.mjs"), manifest,
  ], {
    cwd: root, encoding: "utf8", timeout: 15_000,
    env: { ...process.env, PAGES_DEPLOYED: "success", SOCIAL_PUBLISH: "false", GITHUB_STEP_SUMMARY: "" },
  });
  assert.ifError(preview.error);
  assert.equal(preview.status, 0, preview.stderr + preview.stdout);
  const sections = preview.stdout.split(/^### Discussion #14 · /m).slice(1);
  for (const [index, [channel, limit]] of [["LinkedIn", 20], ["X", 4], ["Instagram", 20]].entries()) {
    const section = sections[index];
    assert.ok(section.startsWith(channel + ": preview"));
    assert.ok(section.includes(`**Format:** Photo gallery (${limit})`));
    assert.deepEqual([...section.matchAll(/^!\[.*?\]\(([^)]+)\)$/gm)].map(([, url]) => url),
      photos.slice(0, limit).map(({ url }) => url));
  }

  const mock = mockPublisher({ current: post, page, headImage: livePhoto });
  assert.equal(await publishSocial(posts, env, mock), true);
  assert.deepEqual(mock.mutations.map(({ input }) => input.assets), [
    photos.slice(0, 20).map(photoAsset),
    photos.slice(0, 4).map(photoAsset),
    photos.slice(0, 20).map(photoAsset),
  ]);
  const callsBefore = mock.calls.length;
  assert.equal(await publishSocial(posts, env, mock), true);
  assert.equal(mock.mutations.length, 3);
  assert.deepEqual(mock.calls.slice(callsBefore).map(({ method, url }) => [method, url]), [
    ["GET", `https://api.github.com/repos/${REPO}/contents/14.json?ref=${BRANCH}`],
  ]);

  const missing = mockPublisher({
    current: post, page,
    headImage(url) {
      if (url === photos[0].url) return missingImage();
      if (url === photos[2].url) return new Response(null, { headers: { "Content-Type": "image/png" } });
      return livePhoto(url);
    },
  });
  assert.equal(await publishSocial(posts, env, missing), true);
  const available = [photos[1], ...photos.slice(3, 20)];
  assert.deepEqual(missing.mutations.map(({ input }) => input.assets), [
    available.map(photoAsset),
    available.slice(0, 4).map(photoAsset),
    available.map(photoAsset),
  ]);
});

test("when every gallery photo is unavailable, LinkedIn uses a card, X keeps its link, and Instagram checks the cover (task 0014)", async () => {
  const photos = ["a", "b"].map((hex) => ({ url: candidate.url + `social-${hex.repeat(64)}.jpg`, alt: "Article photo " + hex }));
  const post = {
    ...candidate, image: photos[0], linkedinGallery: true,
    images: { linkedin: photos[0], x: photos[0] },
    galleries: { linkedin: photos, x: photos, instagram: photos },
  };
  const current = { ...discussion, labels: { nodes: [...discussion.labels.nodes, galleryLabel] } };
  for (const coverAvailable of [true, false]) {
    const mock = mockPublisher({
      current,
      headImage(url) {
        assert.ok([candidate.image, ...photos].some((photo) => photo.url === url), "only article photos and the cover are checked");
        return coverAvailable && url === candidate.image.url ? livePhoto(url) : missingImage();
      },
    });
    assert.equal(await publishSocial([post], env, mock), coverAvailable);
    assert.deepEqual(mock.mutations.map(({ input }) => input), [
      { ...inputFor("linkedin"), metadata: { linkedin: { linkAttachment: linkedinCard } } },
      inputFor("x"),
      ...(coverAvailable ? [instagramInput] : []),
    ]);
    assert.equal(mock.calls.filter(({ method, url }) => method === "HEAD" && url === candidate.image.url).length, 1);
    assert.equal(mock.states.at(-1).instagram.status, coverAvailable ? "accepted" : "rejected");
  }
});

for (const [scenario, authorResponse, coverAvailable] of [
  ["the author JPEG returns 404", missingImage, true],
  ["the author JPEG URL serves a different format", () => new Response(null, { headers: { "Content-Type": "image/png" } }), true],
  ["checking the author JPEG throws", () => { throw new TypeError("Simulated network failure"); }, true],
  ["neither JPEG URL is available", missingImage, false],
]) {
  test(`Instagram checks the branded cover when ${scenario} (task 0005)`, async () => {
    const digest = createHash("sha256").update("author JPEG fixture").digest("hex");
    const authorImage = { url: candidate.url + `social-${digest}.jpg`, alt: "The author's JPEG" };
    const post = { ...candidate, image: authorImage };
    const mock = mockPublisher({ headImage(url) {
      if (url === authorImage.url) return authorResponse();
      assert.equal(url, candidate.image.url);
      return coverAvailable
        ? new Response(null, { headers: { "Content-Type": "image/jpeg" } })
        : new Response(null, { status: 404 });
    } });

    assert.equal(await publishSocial([post], env, mock), coverAvailable);
    assert.deepEqual(mock.calls.filter(({ method }) => method === "HEAD").map(({ url }) => url), [
      authorImage.url, candidate.image.url,
    ]);
    const entries = mock.states.at(-1);
    assert.equal(entries.linkedin.status, "accepted");
    assert.equal(entries.x.status, "accepted");
    const expectedChannels = coverAvailable ? Object.values(ids) : [ids.linkedin, ids.x];
    assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), expectedChannels);
    if (coverAvailable) {
      const { input } = mock.mutations.at(-1);
      assert.deepEqual(input.assets, [{ image: { url: candidate.image.url, metadata: { altText: candidate.image.alt } } }]);
      assert.equal(input.text, copy.instagram);
      assert.equal(entries.instagram.status, "accepted");
    } else {
      assert.equal(entries.instagram.status, "rejected");
      assert.match(entries.instagram.reason, /JPEG.*unavailable/);
    }
  });
}

test("a legacy manifest without an excerpt or optional photos still previews a LinkedIn link card (task 0013)", async () => {
  const { summary, ...legacy } = candidate;
  const mock = mockPublisher();
  assert.equal(await publishSocial([legacy], { PAGES_DEPLOYED: "success" }, mock), true);
  assert.deepEqual(mock.calls, []);
  assert.deepEqual(mock.reports, [
    [legacy, "linkedin", "preview", { text: copy.linkedin, linkAttachment: { url: candidate.url, title: candidate.title } }],
    [legacy, "x", "preview", { text: copy.x }],
    [legacy, "instagram", "preview", { text: copy.instagram, image: candidate.image }],
  ]);
});

test("a failed deployment produces no previews, records or submissions (task 0004)", async () => {
  const mock = mockPublisher();
  assert.equal(await publishSocial([candidate], { ...env, PAGES_DEPLOYED: "failure" }, mock), true);
  assert.deepEqual(mock.calls, []);
  assert.deepEqual(mock.reports, []);
});

test("a failed social manifest write still leaves a working Pages build (task 0004)", (t) => {
  const { out, log } = buildFixture(t, fixture, { unreadableManifestPath: true });
  assert.match(log, /could not write the social announcements manifest/);
  assert.ok(existsSync(join(out, new URL(candidate.url).pathname, "index.html")));
  assert.ok(existsSync(join(out, "sitemap.xml")));
});

test("publishing rechecks the current opt-in label and live canonical page (task 0004)", async () => {
  const withoutLabel = mockPublisher({ current: { ...discussion, labels: { nodes: [] } } });
  assert.equal(await publishSocial([candidate], env, withoutLabel), true);
  assert.deepEqual(withoutLabel.reports, [[candidate, null, "discussion no longer eligible"]]);
  assert.ok(withoutLabel.calls.every(({ url }) => url.startsWith("https://api.github.com/")));
  assert.equal(withoutLabel.calls.some(({ method }) => method === "PUT"), false);

  const wrongPage = mockPublisher({ page: '<link rel="canonical" href="https://example.com/">' });
  assert.equal(await publishSocial([candidate], env, wrongPage), false);
  assert.deepEqual(wrongPage.reports, [[candidate, null, "waiting for live page"]]);
  assert.deepEqual(wrongPage.states, []);
  assert.deepEqual(wrongPage.mutations, []);
});

test("a channel rejection or timeout persists for review while the other channels continue (task 0004)", async () => {
  const mock = mockPublisher({ submit(channelId) {
    if (channelId === ids.linkedin) return { data: { createPost: { __typename: "InvalidInputError" } } };
    if (channelId === ids.x) throw new DOMException("Simulated request timeout", "TimeoutError");
    return accepted(channelId);
  } });
  assert.equal(await publishSocial([candidate], env, mock), false);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), Object.values(ids));
  const entries = mock.states.at(-1);
  assert.equal(entries.linkedin.status, "rejected");
  assert.equal(entries.x.status, "pending");
  assert.equal(entries.instagram.status, "accepted");
  assert.equal(entries.instagram.bufferId, "buffer-insta-id");
  assert.deepEqual(mock.reports.map(([, channel]) => channel), Object.keys(ids));
  assert.match(mock.reports[0][2], /^rejected\b/);
  assert.deepEqual(mock.reports.slice(1).map(([, channel, status]) => [channel, status]), [
    ["x", "outcome unknown (pending)"],
    ["instagram", "accepted"],
  ]);

  const writesBefore = mock.states.length;
  mock.reports.length = 0;
  assert.equal(await publishSocial([candidate], env, mock), false);
  assert.equal(mock.states.length, writesBefore);
  assert.equal(mock.mutations.length, 3);
  assert.deepEqual(mock.reports.map(([, channel, status]) => [channel, status]), [
    ["linkedin", "needs review (rejected)"], ["x", "needs review (pending)"],
  ]);
});

test("an unexpected Buffer error leaves the channel pending for manual reconciliation (task 0004)", async () => {
  // Buffer's UnexpectedError does not say whether it created the post before failing.
  const mock = mockPublisher({ submit: (channelId) => channelId === ids.linkedin
    ? { data: { createPost: { __typename: "UnexpectedError" } } }
    : accepted(channelId) });
  assert.equal(await publishSocial([candidate], env, mock), false);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), Object.values(ids));
  assert.equal(mock.states.at(-1).linkedin.status, "pending");
});

test("an older manifest cannot publish after a comment takes the old image slot (task 0004)", async (t) => {
  const content = structuredClone(fixture);
  const post = content.discussions.find(({ number }) => number === 14);
  const originalBody = post.bodyHTML;
  post.bodyHTML += attachJpeg(content, "author-cover", "The author's own cover");
  const old = buildFixture(t, content).posts[0];

  post.bodyHTML = originalBody;
  post.comments.nodes[0].bodyHTML += attachJpeg(content, "visitor-cover", "A visitor's cover", 800, 800);
  const latest = buildFixture(t, content);
  const article = join(latest.out, new URL(old.url).pathname);
  const page = readFileSync(join(article, "index.html"), "utf8");
  assert.match(page, /img-2\.jpg" alt="A visitor/);
  assert.ok(!existsSync(join(latest.out, new URL(old.image.url).pathname)));
  assert.notEqual(latest.posts[0].revision, old.revision);
  const mock = mockPublisher({ page });
  assert.equal(await publishSocial([old], env, mock), false);
  assert.deepEqual(mock.mutations, []);
  assert.deepEqual(mock.states, []);
});

test("removing the opt-in label during LinkedIn submission stops the remaining channels (task 0004)", async () => {
  let current = discussion;
  const mock = mockPublisher({
    loadCurrent: () => current,
    submit(channelId) {
      current = { ...discussion, labels: { nodes: [] } };
      return accepted(channelId);
    },
  });
  assert.equal(await publishSocial([candidate], env, mock), true);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.linkedin]);
});

test("removing the opt-in label during a claim leaves the channel unsent (task 0004)", async () => {
  let current = discussion;
  let removeLabel = true;
  const mock = mockPublisher({
    loadCurrent: () => current,
    onStateWrite(entries) {
      if (removeLabel && entries.linkedin?.status === "pending") {
        current = { ...discussion, labels: { nodes: [] } };
      }
    },
  });
  assert.equal(await publishSocial([candidate], env, mock), true);
  assert.deepEqual(mock.mutations, []);
  assert.equal(mock.states.at(-1).linkedin.status, "not_sent");

  removeLabel = false;
  current = discussion;
  assert.equal(await publishSocial([candidate], env, mock), true);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), Object.values(ids));
});

test("the live build finds a LinkedIn gallery label after the social label page (task 0014)", (t) => {
  const empty = { hasNextPage: false, endCursor: null };
  const first = {
    ...discussion,
    bodyHTML: "<p>Sample body.</p>",
    labels: { nodes: [{ name: "share: social" }], pageInfo: { hasNextPage: true, endCursor: "next-label" } },
    comments: { nodes: [], pageInfo: empty },
  };
  const repo = {
    discussionCategories: { nodes: fixture.categories.map((name) => ({ name })) },
    discussions: { nodes: [first], pageInfo: empty },
  };
  const liveMock = `
    globalThis.fetch = async (url, options) => {
      if (url !== "https://api.github.com/graphql") throw new Error("Unexpected fetch");
      const { variables } = JSON.parse(options.body);
      if (variables.cursor === null) return Response.json({ data: { repository: ${JSON.stringify(repo)} } });
      if (variables.after !== "next-label" || variables.number !== 14) throw new Error("Unexpected cursor");
      return Response.json({ data: { repository: { discussion: { labels: {
        pageInfo: ${JSON.stringify(empty)}, nodes: [${JSON.stringify(galleryLabel)}],
      } } } } });
    };
  `;
  const { posts } = buildFixture(t, fixture, { liveMock });
  assert.equal(posts[0].linkedinGallery, true);
});

for (const initialGallery of [true, false]) {
  const change = initialGallery ? "removed" : "added";
  test(`LinkedIn waits when the gallery label is ${change} on a later label page after the claim (task 0014)`, async () => {
    const photos = ["a", "b"].map((hex) => ({ url: candidate.url + `social-${hex.repeat(64)}.jpg`, alt: "Article photo " + hex }));
    const post = {
      ...candidate,
      images: { linkedin: photos[0] },
      ...(initialGallery && { linkedinGallery: true, galleries: { linkedin: photos } }),
    };
    let liveGallery = initialGallery;
    let drift = true;
    const cursor = "labels-page-2";
    const mock = mockPublisher({
      loadCurrent(after) {
        if (after === null) {
          return {
            ...discussion,
            labels: { nodes: discussion.labels.nodes, pageInfo: { hasNextPage: true, endCursor: cursor } },
          };
        }
        assert.equal(after, cursor);
        // Keep the timestamp and revision marker stable so the label check itself catches drift.
        return { ...discussion, labels: { nodes: liveGallery ? [galleryLabel] : [] } };
      },
      headImage: livePhoto,
      onStateWrite(entries) {
        if (drift && entries.linkedin?.status === "pending") liveGallery = !initialGallery;
      },
    });
    assert.equal(await publishSocial([post], env, mock), false);
    const labelRequests = mock.calls.filter(({ url }) => url === "https://api.github.com/graphql");
    assert.deepEqual(labelRequests.map(({ payload }) => payload.variables.after), [null, cursor, null, cursor, null, null, null, null]);
    assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.x, ids.instagram]);
    assert.equal(mock.states.at(-1).linkedin.status, "not_sent");
    assert.equal(mock.states.at(-1).linkedin.reason, "waiting for LinkedIn gallery setting");

    drift = false;
    liveGallery = initialGallery;
    assert.equal(await publishSocial([post], env, mock), true);
    assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.x, ids.instagram, ids.linkedin]);
    assert.deepEqual(mock.mutations.filter(({ input }) => input.channelId === ids.linkedin).map(({ input }) => input),
      [initialGallery
        ? { ...inputFor("linkedin"), assets: photos.map(photoAsset) }
        : { ...inputFor("linkedin"), metadata: { linkedin: { linkAttachment: {
          ...linkedinCard, thumbnail: { url: photos[0].url },
        } } } }]);
    assert.equal(mock.states.at(-1).linkedin.status, "accepted");
  });
}

test("Instagram personal accounts are caught before the publish request (task 0004)", async () => {
  const mock = mockPublisher({ instagramType: "profile" });
  assert.equal(await publishSocial([candidate], env, mock), false);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.linkedin, ids.x]);
  assert.match(mock.states.at(-1).instagram.reason, /professional connection/);
});

test("a long title leaves room for the URL in a standard X announcement (task 0004)", () => {
  const { x } = announcements({ ...candidate, title: "波".repeat(200), text: "" });
  assert.equal(x.text, "波".repeat(127) + "…" + xSuffix);
});

const bufferLinkedInWeight = (text) => text.replace(/https?:\/\/[^\s]+/g, "u".repeat(24)).length;
const bufferInstagramWeight = (text) => text.replace(/\n/g, "\n\n").length;

for (const [channel, limit, suffix, weight] of [
  ["linkedin", 3_000, linkedinSuffix, bufferLinkedInWeight],
  ["instagram", 2_196, instagramSuffix, bufferInstagramWeight],
]) {
  test(`${channel} fits long text while keeping complete emoji and the full suffix (task 0005)`, () => {
    const emoji = "👩‍🔬";
    const prefix = candidate.title + "\n\n" + "First paragraph.\n\n";
    const room = limit - weight(prefix + suffix);
    const lastParagraphPrefix = "a".repeat(room - emoji.length);
    const text = "First paragraph.\n\n" + lastParagraphPrefix + emoji;
    const exact = announcements({ ...candidate, text })[channel].text;
    assert.equal(weight(exact), limit);
    assert.equal(exact, prefix + lastParagraphPrefix + emoji + suffix);

    const shortened = announcements({ ...candidate, text: text + "aa" + emoji.repeat(10) })[channel].text;
    assert.ok(weight(shortened) <= limit);
    assert.equal(shortened, prefix + lastParagraphPrefix + "…" + suffix);

    const longTitle = announcements({ ...candidate, title: "波".repeat(3_200), text: "" })[channel].text;
    assert.ok(weight(longTitle) <= limit);
    assert.ok(longTitle.startsWith("波") && longTitle.endsWith("…" + suffix));
  });
}

test("LinkedIn reserves Buffer's full URL cost for links in announcement text (task 0005)", () => {
  const title = "https://a.co ".repeat(12) + "a".repeat(3_000);
  const text = announcements({ ...candidate, title, text: "" }).linkedin.text;
  assert.ok(text.startsWith("https://a.co "));
  assert.ok(text.endsWith("…" + linkedinSuffix));
  assert.ok(bufferLinkedInWeight(text) <= 3_000);
});

test("X keeps punctuated ASCII article text at exactly 280 units (task 0006)", () => {
  const title = "Shader notes: part 1. Ready?";
  const prefix = title + "\n\n";
  const sentence = "RGB: red, green, blue. What changed? ";
  const body = sentence.repeat(5);
  const text = body + "a".repeat(256 - prefix.length - body.length);
  assert.equal((prefix + text).length + 24, 280);
  assert.equal(announcements({ ...candidate, title, text }).x.text, prefix + text + xSuffix);
  // In twitter-text v3, U+2026 takes two units.
  assert.equal(announcements({ ...candidate, title, text: text + "!" }).x.text,
    prefix + text.slice(0, -2) + "…" + xSuffix);
});

test("X counts short, long and bare article URLs at 23 units each and keeps links whole (task 0006)", () => {
  const title = "Links";
  const prefix = title + "\n\n";
  const urls = "https://a.co, example.org/docs, https://example.com/a/long/path?mode=rgb#top.";
  const weightedUrls = "u".repeat(23) + ", " + "u".repeat(23) + ", " + "u".repeat(23) + ".";
  const lead = "a".repeat(256 - prefix.length - weightedUrls.length - 1) + " ";
  assert.equal((prefix + lead + weightedUrls).length + 24, 280);
  assert.equal(announcements({ ...candidate, title, text: lead + urls }).x.text, prefix + lead + urls + xSuffix);
  assert.equal(announcements({ ...candidate, title, text: lead + urls + " More." }).x.text,
    prefix + lead + "https://a.co, example.org/docs,…" + xSuffix);
});

test("X keeps URLs with balanced parentheses at exactly 280 units (task 0006)", () => {
  const title = "Shader reference";
  const prefix = title + "\n\n";
  for (const url of ["https://en.wikipedia.org/wiki/Shader_(computer_graphics)", "https://example.com/a(b(c)d)e"]) {
    const lead = "a".repeat(256 - prefix.length - 23 - 1) + " ";
    assert.equal(announcements({ ...candidate, title, text: lead + url }).x.text, prefix + lead + url + xSuffix);
  }
});

test("X distinguishes adjacent links from dotted code identifiers (task 0006)", () => {
  const title = "Shader notes";
  const prefix = title + "\n\n";
  const adjacent = "https://a.co,https://b.co";
  const lead = "a".repeat(256 - prefix.length - 47 - 1) + " ";
  assert.equal(announcements({ ...candidate, title, text: lead + adjacent }).x.text,
    prefix + lead + adjacent + xSuffix);
  assert.equal(announcements({ ...candidate, title, text: lead + adjacent + "!" }).x.text,
    prefix + lead + "https://a.co,…" + xSuffix);

  const identifier = "render.diffuse";
  const code = "a".repeat(256 - prefix.length - identifier.length - 1) + " " + identifier;
  assert.equal(announcements({ ...candidate, title, text: code }).x.text, prefix + code + xSuffix);
});

test("X counts an NFC-normalized accent and keeps a joined emoji whole (task 0006)", () => {
  const title = "Shader notes";
  const prefix = title + "\n\n";
  const normalizedBody = "a".repeat(256 - prefix.length - 3) + "é";
  const decomposedBody = normalizedBody.slice(0, -1) + "e\u0301";
  const emoji = "👩‍🔬";
  assert.equal(announcements({ ...candidate, title, text: decomposedBody + emoji }).x.text,
    prefix + normalizedBody + emoji + xSuffix);
  assert.equal(announcements({ ...candidate, title, text: decomposedBody + emoji + "!" }).x.text,
    prefix + normalizedBody + "…" + xSuffix);
});

test("X counts NFC-expanded musical symbols and keeps complete notes before the link (task 0005)", () => {
  // U+1D15E expands in NFC to U+1D157 U+1D165. Both scalars weigh two on X.
  const note = "\u{1D15E}";
  const normalizedNote = "\u{1D157}\u{1D165}";
  const exact = announcements({ ...candidate, title: note.repeat(64), text: "" }).x.text;
  assert.equal(exact, normalizedNote.repeat(64) + xSuffix, "64 four-unit notes plus the link and newline exactly fit");

  const overflow = announcements({ ...candidate, title: note.repeat(65), text: "" }).x.text;
  assert.equal(overflow, normalizedNote.repeat(63) + "…" + xSuffix, "the last visible note keeps its stem");
});

test("a summary-only manifest still previews copy and supplies the LinkedIn card description (tasks 0006, 0013)", async () => {
  const { text, ...legacy } = candidate;
  const fullCopy = legacy.title + "\n\n" + legacy.summary;
  const mock = mockPublisher();
  assert.equal(await publishSocial([legacy], { PAGES_DEPLOYED: "success" }, mock), true);
  assert.deepEqual(mock.calls, []);
  assert.deepEqual(mock.reports, [
    [legacy, "linkedin", "preview", { text: fullCopy + linkedinSuffix, linkAttachment: linkedinCard }],
    [legacy, "x", "preview", { text: fullCopy + xSuffix }],
    [legacy, "instagram", "preview", { text: fullCopy + instagramSuffix, image: candidate.image }],
  ]);
});

function gardenDiscordFixture() {
  const post = {
    kind: "garden", gardenId: "canopy", slug: "canopy-fieldwork", gardenDiscussionSource: true,
    number: 201, title: "Canopy", summary: "Comparing plots.", text: "Comparing plots.",
    url: "https://emilianomanaloiv.github.io/rd/201-canopy/",
    updatedAt: "2026-12-03T00:00:00Z", revision: "a".repeat(64), discord: true,
  };
  const publish = { name: "garden: publish" };
  const current = {
    number: 201, title: "Canopy", createdAt: post.updatedAt, updatedAt: post.updatedAt, category: { name: "R&D" },
    author: { login: "EmilianoManaloIV" },
    body: '---\n{"visibility":"published","id":"canopy","slug":"canopy-fieldwork","created":"2026-12-02","type":"Field note","stage":"Seed"}\n---\nField notes.',
    labels: { nodes: [publish, optInLabel] },
  };
  return { post, current, publish };
}

const gardenRoles = { rd: "1576832222222222222", project: "1576833333333333333" };
const gardenDiscordEnv = { ...discordEnv, GARDEN_PUBLISH: "true", DISCORD_BOT_TOKEN: "mock-token",
  DISCORD_PING_ROLES: JSON.stringify(gardenRoles) };

test("A shared Garden entry previews while a Discord-only Project uses the live webhook without a bot token (task 0033)", async (t) => {
  const garden = gardenDiscordFixture().post;
  const { content, project } = optedInProject();
  project.labels.nodes = [discordLabel];
  const { post, page } = buildProject(t, content);
  assert.equal(post.buffer, false);
  const mock = mockDiscord({ post, page, current: project, headImage: livePhoto });
  const settings = { ...discordEnv, GARDEN_PUBLISH: "false", DISCORD_PING_ROLES: JSON.stringify(gardenRoles) };
  assert.equal(await publishDiscord([garden, post], settings, mock), true);
  assert.deepEqual(mock.reports.filter(([entry]) => entry === garden).map(([, channel, status, preview]) =>
    [channel, status, preview.text, preview.role]), [["discord", "preview", "Virtual Garden", "R&D Updates"]]);
  assert.equal(mock.submissions.length, 1);
  const { input } = mock.submissions[0];
  assert.deepEqual(input.embeds.map(({ url }) => url), [post.url]);
  assert.deepEqual(input.allowed_mentions, { parse: [] });
  assert.equal(input.content, undefined);
  assert.equal(mock.states.at(-1).discord.status, "accepted");
  assert.equal(mock.states.at(-1).discord.discordId, discordMessage.id);
});

test("Discord-only Garden entries stay quiet with roles configured and send once across transfer (tasks 0032, 0033)", async () => {
  const source = gardenDiscordFixture();
  const post = { ...source.post, buffer: false };
  let current = source.current;
  const publish = source.publish;
  const sharing = [discordLabel];
  current.labels.nodes = [publish, ...sharing];
  const fixture = () => mockPublisher({ post, loadCurrent: () => current });
  const preview = fixture();
  const settings = gardenDiscordEnv;
  assert.equal(await publishDiscord([post], { ...settings, GARDEN_PUBLISH: "" }, preview), true);
  assert.equal(preview.calls.length, 0);
  assert.equal(preview.reports[0][3].text, "Virtual Garden");
  assert.equal(preview.reports[0][3].role, undefined);

  const bot = { id: "1576831111111111111", username: "Amodeus", bot: true };
  const sent = [];
  const mock = fixture();
  let botId = "1576862150499242056";
  let permissions = "19456";
  const fetch = async (url, options) => {
    if (!url.startsWith("https://discord.com/")) return mock.fetch(url, options);
    assert.equal(options.headers.Authorization, "Bot mock-token");
    const path = new URL(url).pathname;
    if (path === "/api/v10/users/@me") return Response.json({ ...bot, id: botId });
    if (path === "/api/v10/channels/" + studio.channel_id) {
      return Response.json({ id: studio.channel_id, guild_id: studio.guild_id,
        permission_overwrites: [{ type: 1, id: botId, allow: permissions, deny: "0" }] });
    }
    assert.equal(path, "/api/v10/channels/" + studio.channel_id + "/messages");
    assert.equal(options.method, "POST");
    const message = JSON.parse(options.body);
    assert.deepEqual(message.allowed_mentions, { parse: [] });
    assert.equal(message.content, undefined);
    assert.match(message.embeds[0].fields[0].value, /Read in the Garden.*Discuss this entry/);
    sent.push(message);
    return Response.json({ ...discordMessage, author: { id: botId }, mention_roles: [] });
  };
  const io = { ...mock, fetch };
  current.labels.nodes = sharing;
  await publishDiscord([post], settings, io);
  assert.equal(sent.length, 0, "withdrawing a source blocks delivery");
  current.labels.nodes = [publish, ...sharing];
  permissions = "3072";
  await publishDiscord([post], settings, io);
  assert.equal(sent.length, 0, "missing Embed Links blocks delivery");
  permissions = "19456";
  botId = "1576831111111111111";
  await publishDiscord([post], settings, io);
  assert.equal(sent.length, 0, "a different bot with the same name cannot send");
  botId = "1576862150499242056";
  const migrated = mockPublisher({ post, current, legacyState: { discord: { status: "accepted" } }, initialState: { discord: { status: "not_sent" } } });
  assert.equal(await publishDiscord([post], settings, migrated), true);
  assert.equal(migrated.states.at(-1).discord.status, "accepted");
  assert.equal(await publishDiscord([post], settings, io), true);
  assert.equal(await publishDiscord([post], settings, io), true);
  current = { ...current, number: 202, labels: { nodes: sharing } };
  assert.equal(await publishDiscord([{ ...post, number: 202, url: SITE + "/rd/202-canopy/", gardenDiscussionSource: false }], settings, io), true);
  assert.equal(sent.length, 1);
  assert.equal(mock.states.at(-1).discord.roleId, undefined);
  assert.ok(mock.calls.some(({ url }) => url.includes("/contents/garden-canopy.json")));
});

test("Shared Garden entries notify only R&D Updates through the installed Amodeus bot (task 0033)", async (t) => {
  await t.test("preview names the R&D Updates role without a send", async () => {
    const preview = mockPublisher();
    await publishDiscord([gardenDiscordFixture().post], { ...gardenDiscordEnv, GARDEN_PUBLISH: "false" }, preview);
    assert.equal(preview.calls.length, 0);
    assert.equal(preview.reports[0][3].text, "Virtual Garden");
    assert.equal(preview.reports[0][3].role, "R&D Updates");
  });

  for (const scenario of ["confirmed", "share revoked", "wrong role name", "wrong bot ID", "extra role in receipt"]) {
    await t.test(scenario, async () => {
      const { post, current, publish } = gardenDiscordFixture();
      const mock = mockPublisher({ post, current });
      const botId = scenario === "wrong bot ID" ? "1576831111111111111" : "1576862150499242056";
      const messages = [];
      const lookedUpRoles = [];
      const fetch = async (url, options) => {
        if (!url.startsWith("https://discord.com/")) return mock.fetch(url, options);
        assert.equal(options.headers.Authorization, "Bot mock-token");
        const path = new URL(url).pathname;
        if (path === "/api/v10/users/@me") return Response.json({ id: botId, username: "Amodeus", bot: true });
        if (path === "/api/v10/guilds/" + studio.guild_id + "/roles/" + gardenRoles.rd) {
          lookedUpRoles.push(gardenRoles.rd);
          if (scenario === "share revoked") current.labels.nodes = [publish, discordLabel];
          return Response.json({ id: gardenRoles.rd, name: scenario === "wrong role name" ? "Project Updates" : "R&D Updates",
            permissions: "0", mentionable: false });
        }
        if (path === "/api/v10/channels/" + studio.channel_id) {
          return Response.json({ id: studio.channel_id, guild_id: studio.guild_id,
            permission_overwrites: [{ id: botId, type: 1, allow: "150528", deny: "0" }] });
        }
        assert.equal(path, "/api/v10/channels/" + studio.channel_id + "/messages");
        assert.equal(options.method, "POST");
        messages.push(JSON.parse(options.body));
        return Response.json({ ...discordMessage, author: { id: botId },
          mention_roles: scenario === "extra role in receipt" ? [gardenRoles.rd, gardenRoles.project] : [gardenRoles.rd] });
      };
      const io = { ...mock, fetch };
      await publishDiscord([post], gardenDiscordEnv, io);
      if (scenario !== "wrong bot ID") assert.deepEqual(lookedUpRoles, [gardenRoles.rd]);
      const receipt = mock.states.at(-1).discord;
      if (["share revoked", "wrong role name", "wrong bot ID"].includes(scenario)) {
        assert.equal(messages.length, 0);
        assert.equal(receipt.status, "not_sent");
        return;
      }
      assert.equal(receipt.status, scenario === "confirmed" ? "accepted" : "pending");
      assert.equal(receipt.discordId, discordMessage.id);
      if (scenario === "confirmed") assert.equal(receipt.roleId, gardenRoles.rd);
      await publishDiscord([post], gardenDiscordEnv, io);
      assert.equal(messages.length, 1);
      assert.equal(messages[0].content, "<@&" + gardenRoles.rd + ">");
      assert.deepEqual(messages[0].allowed_mentions, { parse: [], roles: [gardenRoles.rd] });
    });
  }
});

test("Native R&D Garden entries reach LinkedIn and X once while Instagram waits for a photo (task 0032)", async () => {
  const post = {
    kind: "garden", gardenId: "field", slug: "field", gardenDiscussionSource: true,
    number: 203, title: "Field note", summary: "Field observation", text: "Field observation",
    url: "https://emilianomanaloiv.github.io/rd/203-field-note/",
    updatedAt: "2026-12-03T00:00:00Z", revision: "a".repeat(64), discord: true,
  };
  const current = {
    number: post.number, title: post.title, createdAt: post.updatedAt, updatedAt: post.updatedAt, category: { name: "R&D" },
    author: { login: "EmilianoManaloIV" },
    body: '---\n{"visibility":"published","id":"field","created":"2026-12-02","type":"Field note","stage":"Seed"}\n---\nField observation',
    labels: { nodes: [{ name: "garden: publish" }, { name: "share: social" }] },
  };
  const gardenEnv = { ...env, GARDEN_PUBLISH: "true" };
  // Accepted receipts from the old URL keep their original Garden identity after the move (task 0037).
  const oldUrl = SITE + "/garden/field/";
  const acceptedAtOldUrl = { status: "accepted", url: oldUrl, revision: "b".repeat(64) };
  const history = { linkedin: { ...acceptedAtOldUrl, bufferId: "old-linkedin" },
    x: { ...acceptedAtOldUrl, bufferId: "old-x" }, discord: { ...acceptedAtOldUrl, discordId: discordMessage.id } };
  const migrated = mockPublisher({ post, current, initialState: history });
  await publishSocial([post], gardenEnv, migrated);
  assert.deepEqual(migrated.mutations, []);
  const saved = migrated.states.at(-1);
  for (const channel of Object.keys(history)) assert.deepEqual(saved[channel], history[channel]);
  assert.equal(saved.instagram.status, "not_sent");
  assert.match(saved.instagram.reason, /Garden photo/);
  assert.ok(migrated.calls.some(({ url, method }) => method === "PUT" && url.endsWith("/contents/garden-field.json")));
  const stale = mockPublisher({ post, current, page: "" });
  await publishSocial([post], gardenEnv, stale);
  assert.equal(stale.mutations.length, 0);
  const mock = mockPublisher({ post, current });
  const labels = current.labels.nodes;
  current.labels.nodes = [optInLabel];
  await publishSocial([post], gardenEnv, mock);
  assert.equal(mock.mutations.length, 0, "withdrawal blocks Buffer delivery after the build");
  current.labels.nodes = labels;
  await publishSocial([post], gardenEnv, mock);
  await publishSocial([post], gardenEnv, mock);
  assert.deepEqual(mock.mutations.map(({ input }) => input.channelId), [ids.linkedin, ids.x]);
  assert.ok(mock.reports.some(([, channel, status]) => channel === "instagram" && status.includes("Garden photo")));
});
