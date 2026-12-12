import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { runInNewContext } from "node:vm";
import { collectEntries, companionMatches, parseEntry, renderGarden } from "../tools/garden.mjs";
import { socialKind } from "../tools/social.mjs";

const root = join(import.meta.dirname, "..");
const fixturePath = join(import.meta.dirname, "fixtures", "garden-discussions.json");
const { discussions } = JSON.parse(readFileSync(fixturePath, "utf8"));
const [canopy, rain, draft] = discussions;
const site = "https://emilianomanaloiv.github.io";
const canopyPath = "/rd/201-canopy-and-ground/";
const rainPath = "/rd/202-rain-log/";

function markdown(metadata = {}, body = "Field observation.") {
  const fields = {
    id: "local-fieldwork", title: "Local fieldwork", visibility: "published",
    created: "2026-11-01", type: "Field note", stage: "Seed", ...metadata,
  };
  return ["---", JSON.stringify(fields), "---", "", body, ""].join("\n");
}

function build(onCleanup, args, files = {}) {
  // Stage the real build inputs so even the offline content and output stay isolated.
  const workspace = mkdtempSync(join(tmpdir(), "site-garden-test-"));
  onCleanup(() => rmSync(workspace, { recursive: true, force: true }));
  for (const name of [
    "tools", "templates", "assets", "js", "about", "rd", "projects", "guestbook", "card",
    "index.html", "404.html", "styles.css", "favicon.svg", "emiliano-manalo.vcf", "site.webmanifest", "site-text.md",
  ]) {
    cpSync(join(root, name), join(workspace, name), { recursive: true });
  }
  for (const [path, source] of Object.entries(files)) {
    const file = join(workspace, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, source, "utf8");
  }
  const out = join(workspace, "_site");
  const manifest = join(workspace, "social.json");
  const noNetwork = "data:text/javascript," + encodeURIComponent("globalThis.fetch = () => process.exit(91);");
  const result = spawnSync(process.execPath, [
    "--import", noNetwork, "tools/build.mjs", ...args, "--social-manifest", manifest,
  ], { cwd: workspace, encoding: "utf8", timeout: 15_000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return {
    read: (path) => readFileSync(join(out, path), "utf8"),
    bytes: (path) => readFileSync(join(out, path)),
    paths: readdirSync(out, { recursive: true }).map((path) => path.replaceAll("\\", "/")),
    manifest: JSON.parse(readFileSync(manifest, "utf8")),
    log: result.stdout,
  };
}

function assertNoPrivateOutput(build, markers) {
  for (const path of build.paths.filter((path) => /\.(?:html|xml|md|json)$/.test(path))) {
    assert.doesNotMatch(build.read(path), markers, path);
  }
  assert.doesNotMatch(JSON.stringify(build.manifest), markers, "social manifest");
}

test("Garden cards prefer authored summaries, then Abstract prose, then opening prose (task 0035)", async (t) => {
  const abstractBody = "Opening context.\n\n## aBsTrAcT {#overview}\n\n" +
    "Compare **readings** < 5 & record differences.\n\nAnother abstract paragraph.\n\n## Results\n\nFull results.";
  const nonProse = [
    "> Quoted observation.", "~~~txt\nFenced example.\n~~~", "- A list item.",
    "![Chart caption](https://github.com/user-attachments/assets/chart.png)",
    "::: Sidenote\nEditorial aside.\n:::", "[^source]: Footnote text.",
  ].join("\n\n");
  const cases = [
    { id: "authored", summary: "Author's <summary> & scope.", body: abstractBody,
      expected: "Author&#39;s &lt;summary&gt; &amp; scope." },
    { id: "abstract", body: abstractBody, expected: "Compare readings &lt; 5 &amp; record differences." },
    { id: "abstract-blocks", body: "Before the abstract.\n\n## Abstract\n\n" + nonProse +
      "\n\nFirst abstract prose.\n\nSecond abstract prose.", expected: "First abstract prose." },
    { id: "empty-abstract", body: "Use the opening paragraph.\n\n## Abstract\n\n> Only a quotation.\n\n## Results\n\nOutside the abstract.",
      expected: "Use the opening paragraph." },
    { id: "prose", body: "# Field work\n\n" + nonProse + "\n\nFirst normal paragraph.\n\nLater paragraph.",
      expected: "First normal paragraph." },
    { id: "literal-entity", body: "Use &lt; to encode <.", expected: "Use &amp;lt; to encode &lt;." },
    { id: "inline-code", body: "`standalone()`\n\nCall `measure()` before recording the result.",
      expected: "Call measure() before recording the result." },
    { id: "long", body: "sample ".repeat(24) + "tail.", expected: "sample ".repeat(22).trimEnd() + "…" },
    { id: "exact-limit", body: "A".repeat(159) + ".", expected: "A".repeat(159) + "." },
  ];
  const submissions = cases.map(({ id, summary, body }, index) => ({
    ...canopy, number: 701 + index, title: id, labels: { nodes: [{ name: "garden: publish" }, { name: "share: social" }] },
    body: markdown({ id, title: id, summary }, body),
  }));
  const built = build((cleanup) => t.after(cleanup), ["--fixture", "excerpts.json"], {
    "excerpts.json": JSON.stringify({ categories: ["R&D"], discussions: submissions, media: {} }),
  });
  const listing = built.read("rd/index.html");
  const cards = [...listing.matchAll(/<li class="post-card">([\s\S]*?)<\/li>/g)].map(([, card]) => card);
  assert.equal(cards.length, cases.length);
  for (const [index, { id, summary, expected }] of cases.entries()) {
    await t.test(id, () => {
      const path = "/rd/" + (701 + index) + "-" + id + "/";
      const card = cards.find((item) => item.includes('href="' + path + '"'));
      assert.ok(card, "Missing collection card for " + id);
      assert.equal(card.match(/<\/h3>\s*<p>([\s\S]*?)<\/p>/)?.[1], expected);
      const article = built.read(path + "index.html");
      const frontMatter = JSON.parse(built.read(path + "entry.md").split(/^---\r?$/m)[1]);
      assert.equal(frontMatter.summary, summary);
      assert.equal(article.includes('class="garden-summary"'), Boolean(summary));
      assert.ok(article.includes('<meta name="description" content="' + (summary ? expected : "Field note") + '">'));
      const post = built.manifest.find((item) => item.url === site + path);
      assert.equal(post?.summary, summary ?? "");
      if (id === "abstract" || id === "authored") {
        assert.equal(post.text, "Opening context.\n\naBsTrAcT\n\nCompare readings < 5 & record differences." +
          "\n\nAnother abstract paragraph.\n\nResults\n\nFull results.");
      }
    });
  }
});

test("R&D publication, discovery and sharing use the Discussion creation date across withdrawal (task 0030)", (t) => {
  const cutoff = "2026-12-03T00:00:00Z";
  const publish = "garden: publish";
  function rd(number, createdAt, labels, body = "### Writing\n\nField observation.") {
    return { ...canopy, number, title: "Field journal " + number, createdAt, updatedAt: "2026-12-06T12:00:00Z",
      category: { name: "R&D" }, body, bodyHTML: "<h3>Writing</h3><p>Field observation.</p>",
      url: "https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/discussions/" + number,
      labels: { nodes: labels.map((name) => ({ name })) } };
  }
  const legacy = rd(311, "2026-12-02T23:59:59Z", [publish]);
  const atCutoff = rd(312, cutoff, [publish, "share: social"]);
  const latest = rd(313, "2026-12-05T10:00:00Z", [publish]);
  const discord = rd(314, "2026-12-04T10:00:00Z", [publish, "share: discord"]);
  const malformed = rd(315, cutoff, [publish, "share: social"], "Ordinary discussion.");
  const snapshot = (source) => build((cleanup) => t.after(cleanup), ["--fixture", "journal.json"], {
    "journal.json": JSON.stringify({ categories: ["R&D", "Projects", "Guestbook"],
      discussions: [legacy, source, latest, discord, malformed, rain] }),
  });
  assert.equal(socialKind(legacy), "rd");
  assert.equal(socialKind(malformed), "garden");
  const published = snapshot(atCutoff);
  const landing = published.read("rd/index.html").split("<main")[1].split("</main>")[0];
  assert.match(published.read("rd/311-field-journal-311/index.html"), /<p>Field observation\.<\/p>/);
  assert.ok(!published.paths.includes("garden/discussion-311"));
  const recent = landing.match(/<section\b[^>]*id="recent"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.ok(recent.includes('href="/rd/311-field-journal-311/"'));
  const latestLinks = [...recent.matchAll(/href="\/rd\/(31[234])-field-journal-\1\/"/g)].map(([, n]) => n);
  assert.deepEqual(latestLinks, ["313", "314", "312"]);
  for (const number of [312, 313, 314]) {
    const path = "/rd/" + number + "-field-journal-" + number + "/";
    assert.ok(published.read(path + "index.html").includes('<link rel="canonical" href="' + site + path + '">'));
    assert.equal(parseEntry(published.read(path + "entry.md")).body, "Field observation.");
    for (const file of ["rd/index.html", "garden/feed.xml", "sitemap.xml"]) {
      assert.ok(published.read(file).includes(path), path + " missing from " + file);
    }
  }
  assert.ok(published.paths.includes("garden/rain-log/index.html"));
  assert.ok(!published.paths.some((path) => /^rd\/315(?:-|\/|$)/.test(path)));
  assertNoPrivateOutput(published, /discussion-315|Field journal 315/);
  assert.deepEqual(published.manifest.map((p) => [p.number, p.kind, p.url, p.discord, p.buffer !== false])
    .sort(([a], [b]) => a - b), [
    [312, "garden", site + "/rd/312-field-journal-312/", true, true],
    [314, "garden", site + "/rd/314-field-journal-314/", true, false],
  ]);
  const withdrawn = rd(312, cutoff, ["share: social"]);
  assert.equal(socialKind(withdrawn), "garden");
  const after = snapshot(withdrawn);
  assert.ok(!after.paths.some((path) => /^(?:rd\/312(?:-|\/|$)|garden\/discussion-312(?:\/|$))/.test(path)));
  assertNoPrivateOutput(after, /Field journal 312|\/garden\/discussion-312\/|\/rd\/312[-/]/);
  assert.deepEqual(after.manifest.map((p) => p.number), [314]);
});

test("Recently revised mixes every Garden entry with legacy article cards and counts visible discussion comments (task 0034)", (t) => {
  const source = (number, date, body) => ({
    number, title: "Journal " + number, author: canopy.author, category: { name: "R&D" },
    createdAt: date + "T12:00:00Z", updatedAt: date + "T12:00:00Z", body,
    bodyHTML: "<p>Original report.</p>", url: "https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/discussions/" + number,
    labels: { nodes: [{ name: "garden: publish" }] }, comments: { totalCount: 0, nodes: [] },
  });
  const article = source(44, "2026-10-06", "Original report.");
  article.labels.nodes = [{ name: "opinion" }];
  const discussed = source(66, "2026-12-03", "### Writing\n\n" + "measure ".repeat(440));
  discussed.comments = { totalCount: 7, nodes: [
    { isMinimized: false, replies: { nodes: [{ isMinimized: false }, { isMinimized: true }] } },
    { isMinimized: true, replies: { nodes: [{ isMinimized: false }] } },
  ] };
  const silent = source(67, "2026-12-05", "### Writing\n\nShort observation.");
  const files = { "collection.json": JSON.stringify({ categories: ["R&D"], discussions: [article, discussed, silent] }) };
  // Leave a gap at October 6 so the legacy article has a unique position among local entries.
  const days = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12];
  for (const day of days) {
    const id = "observation-" + day;
    files["content/garden/published/" + id + ".md"] = markdown({
      id, title: "Observation " + day, created: "2026-09-01", revised: "2026-10-" + String(day).padStart(2, "0"),
    });
  }
  const built = build((cleanup) => t.after(cleanup), ["--fixture", "collection.json"], files);
  const landing = built.read("rd/index.html");
  assert.match(landing, /<div\b[^>]*\bdata-rd-browse\b[^>]*>\s*<section\b[^>]*\bid="recent"/);
  assert.equal((landing.match(/\bid="entries"/g) ?? []).length, 1);
  const recent = landing.match(/<section\b[^>]*\bid="recent"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(recent?.includes("<h3>Recently revised</h3>"));
  const list = recent.match(/<div\b[^>]*\bid="entries"[^>]*>\s*<ol\b[^>]*class="post-list"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
  assert.ok(list, "The entries fragment opens the merged list");
  const cards = [...list.matchAll(/<li\b[^>]*class="post-card"[^>]*>([\s\S]*?)<\/li>/g)].map((match) => match[1]);
  const paths = cards.map((card) => /href="([^"]+)"/.exec(card)[1]);
  const legacy = "/rd/44-journal-44/";
  const many = "/rd/66-journal-66/";
  const zero = "/rd/67-journal-67/";
  const october = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  const expected = [zero, many, ...october.map((day) => day === 6 ? legacy : "/rd/observation-" + day + "/")];
  assert.deepEqual(paths, expected);
  const cardFor = (path) => cards[paths.indexOf(path)];
  assert.match(cardFor(legacy), /class="tag-opinion">Opinion</);
  assert.match(cardFor(legacy), /<p>Original report\.<\/p>/);
  for (const [path, date, minutes, count] of [[many, "2026-12-03", 2, 2], [zero, "2026-12-05", 1, 0]]) {
    const page = built.read(path + "index.html").match(/<article\b[^>]*>[\s\S]*?<\/article>/)[0];
    for (const surface of [cardFor(path), page]) {
      assert.ok(surface.includes(date), path + " is dated " + date);
      assert.match(surface, new RegExp("\\b" + minutes + " min read\\b"));
      assert.match(surface, new RegExp("\\b" + count + " comments\\b"));
    }
  }
  const local = "/rd/observation-12/";
  for (const surface of [cardFor(local), built.read(local + "index.html")]) {
    assert.match(surface, /\b1 min read\b/);
    assert.doesNotMatch(surface, /\b\d+ comments?\b/);
  }
});

test("Typing in R&D search hides browse and clearing restores it without hiding the entries anchor itself (task 0034)", () => {
  const events = new Map();
  const input = { value: "", addEventListener: (name, handler) => events.set(name, handler) };
  const count = {};
  const controls = { querySelector: (selector) => selector === "input" ? input : count };
  const browse = { hidden: false };
  const anchor = { hidden: false };
  const results = { hidden: true, children: [{ dataset: { gardenText: "Field report" } }] };
  const elements = { "[data-garden-controls]": controls, "[data-garden-results]": results, "[data-rd-browse]": browse };
  const document = { querySelector: (selector) => elements[selector], getElementById: (id) => id === "entries" ? anchor : null };
  runInNewContext(readFileSync(join(root, "js/gardensearch.js"), "utf8"), { document });
  input.value = "field";
  events.get("input")();
  assert.deepEqual([browse.hidden, anchor.hidden, results.hidden], [true, false, false]);
  assert.equal(count.textContent, "1 result");
  input.value = "";
  events.get("input")();
  assert.deepEqual([browse.hidden, anchor.hidden, results.hidden], [false, false, true]);
});

test("R&D rollout keeps legacy form URLs and ignores matching headings inside Garden writing (task 0030)", (t) => {
  const discussions = [
    [321, "### Article\n\nRollout article.", "<h3>Article</h3><p>Rollout article.</p>"],
    [322, "### R&D summary\n\nRollout summary.\n\n### Article\n\nRollout article.",
      "<h3>R&amp;D summary</h3><p>Rollout summary.</p><h3>Article</h3><p>Rollout article.</p>"],
    [323, "### Writing\n\nGarden prose.\n\n### Article\n\nMore notes.\n\n### R&D summary\n\nLast note.",
      "<h3>Writing</h3><p>Garden prose.</p><h3>Article</h3><p>More notes.</p><h3>R&amp;D summary</h3><p>Last note.</p>"],
  ].map(([number, body, bodyHTML]) => ({ ...canopy, number, title: "Rollout " + number,
    createdAt: "2026-12-03T01:00:00Z", updatedAt: "2026-12-03T02:00:00Z", category: { name: "R&D" },
    labels: { nodes: [{ name: "garden: publish" }, { name: "share: social" }] }, body, bodyHTML,
    url: "https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/discussions/" + number }));
  const built = build((cleanup) => t.after(cleanup), ["--fixture", "rollout.json"], {
    "rollout.json": JSON.stringify({ categories: ["R&D", "Projects", "Guestbook"], discussions }),
  });
  const paths = ["/rd/321-rollout-321/", "/rd/322-rollout-322/", "/rd/323-rollout-323/"];
  for (const path of paths) {
    assert.ok(built.read(path + "index.html").includes('<link rel="canonical" href="' + site + path + '">'));
  }
  assert.ok(!built.paths.some((path) => /^garden\/discussion-32[12](?:-|\/|$)/.test(path)));
  assert.match(built.read("rd/323-rollout-323/entry.md"), /### Article\s+More notes\.\s+### R&D summary\s+Last note\./);
  assert.deepEqual(built.manifest.map((post) => post.url).sort(), paths.map((path) => site + path).sort());
});

test("Discussion 66 keeps its full R&D title slug while historical articles retain their published shortened URLs (task 0037)", (t) => {
  const title = "A Personal Case-Study Of Artificial Intelligence In My Personal Life";
  const current = { ...canopy, number: 66, title, body: "### Writing\n\nStudy observations." };
  const legacy = { ...current, number: 44, createdAt: "2026-10-01T00:00:00Z", body: "Earlier observations.",
    bodyHTML: "<p>Earlier observations.</p>", labels: { nodes: [] } };
  const built = build((cleanup) => t.after(cleanup), ["--fixture", "long-title.json"], {
    "long-title.json": JSON.stringify({ categories: ["R&D"], discussions: [current, legacy] }),
  });
  const full = "/rd/66-a-personal-case-study-of-artificial-intelligence-in-my-personal-life/";
  const historical = "/rd/44-a-personal-case-study-of-artificial-intelligence-in-my-perso/";
  for (const [number, path] of [[66, full], [44, historical]]) {
    assert.ok(built.read(path + "index.html").includes('<link rel="canonical" href="' + site + path + '">'));
    assert.ok(built.read("rd/" + number + "/index.html").includes('content="0; url=' + path + '"'));
    assert.ok(built.read("rd/index.html").includes('href="' + path + '"'));
  }
  assert.ok(built.read("garden/discussion-66/index.html").includes('<link rel="canonical" href="' + site + full + '">'));
  assert.deepEqual(built.manifest.map((post) => post.url), [site + full]);
});

for (const published of [true, false]) {
  const outcome = published ? "follow the renamed entry to its section" : "become plain text after withdrawal";
  test("Old numbered R&D links " + outcome + " in HTML and Markdown while legacy article links survive (task 0037)", (t) => {
    const old = "/rd/208-old-title/#section-method";
    const current = "/rd/208-new-title/";
    const legacyPath = "/rd/44-original-report/";
    const renamed = { ...canopy, number: 208, title: "New title", body: "### Writing\n\n## Method\n\nMeasure twice.",
      labels: { nodes: published ? [{ name: "garden: publish" }] : [] } };
    const legacy = { ...canopy, number: 44, title: "Original report", createdAt: "2026-10-01T00:00:00Z",
      body: "Original report text.", bodyHTML: "<p>Original report text.</p>", labels: { nodes: [] } };
    const body = "Read [the method](" + old + "), [the same section](" + site + old + "), and [the original report](" + legacyPath + ").";
    const built = build((cleanup) => t.after(cleanup), ["--fixture", "renamed.json"], {
      "renamed.json": JSON.stringify({ categories: ["R&D"], discussions: [renamed, legacy] }),
      "content/garden/published/cross-reference.md": markdown({ id: "cross-reference" }, body),
    });
    const article = built.read("rd/cross-reference/index.html");
    const exported = parseEntry(built.read("rd/cross-reference/entry.md")).body;
    const link = (label) => published ? '<a href="' + current + '#section-method">' + label + "</a>" : label;
    const md = (label) => published ? "[" + label + "](" + current + "#section-method)" : label;
    assert.deepEqual({ html: article.match(/<p>Read [\s\S]*?<\/p>/)?.[0], markdown: exported }, {
      html: "<p>Read " + link("the method") + ", " + link("the same section") +
        ', and <a href="' + legacyPath + '">the original report</a>.</p>',
      markdown: "Read " + md("the method") + ", " + md("the same section") + ", and [the original report](" + legacyPath + ").",
    });
    assert.ok(built.paths.includes(legacyPath.slice(1) + "index.html"));
    assert.equal(built.paths.includes(current.slice(1) + "index.html"), published);
    if (published) assert.match(built.read(current + "index.html"), /id="section-method"/);
  });
}

test("Garden authors get a numbered R&D path and a matching published companion (tasks 0026, 0037)", () => {
  const parsed = parseEntry(canopy.body.replaceAll("\n", "\r\n"), canopy);
  assert.deepEqual([parsed.id, parsed.path, parsed.title, parsed.discussion],
    ["canopy", canopyPath, "Canopy & Ground", 201]);
  assert.equal(companionMatches(canopy, parsed), true);
  assert.equal(companionMatches(canopy, { ...parsed, slug: "changed-slug" }), false);
  assert.equal(companionMatches(draft, { id: "draft-lantern", slug: "draft-lantern" }), false);
  assert.throws(() => parseEntry(markdown({ slug: "search" })), /reserved/);
  assert.throws(() => parseEntry(markdown({ created: "2026-02-30" })), /dates/);
  assert.throws(() => parseEntry(markdown({ related: [{ id: "local-fieldwork" }] })), /invalid related/);
});

test("Conflicting Garden IDs cannot silently replace a published entry (task 0026)", () => {
  const files = [["original.md", markdown({ id: "canopy", slug: "canopy-fieldwork" })]];
  assert.throws(() => collectEntries([...files, ["other.md", markdown({ slug: "canopy-fieldwork" })]], [], assert.fail),
    /other\.md: duplicate Garden id or slug/);

  const warnings = [];
  const collision = { ...rain, number: 207, body: markdown({ id: "rain-log", slug: "changed-rain" }) };
  const entries = collectEntries(files, [canopy, rain, collision], (message) => warnings.push(message));
  assert.deepEqual(entries.map(({ title }) => title), ["Local fieldwork"]);
  assert.deepEqual(warnings, [
    "Garden discussion #202: duplicate Garden id or slug",
    "Garden discussion #207: duplicate Garden id or slug",
  ]);
});

test("Verified file companions use the Discussion title, while an unrelated thread cannot claim a file permalink (task 0037)", () => {
  const file = ["field.md", markdown({ id: "canopy", slug: "canopy-fieldwork", discussion: 201 })];
  const [verified] = collectEntries([file], [canopy], assert.fail);
  assert.equal(verified.path, canopyPath);
  assert.equal(verified.title, "Local fieldwork");
  const unrelated = { ...rain, number: 201, labels: { nodes: [] } };
  const [unverified] = collectEntries([file], [unrelated], assert.fail);
  assert.equal(unverified.path, "/rd/canopy-fieldwork/");
});

test("File entries cannot claim an existing legacy article or its numeric shortcut (task 0037)", () => {
  const legacy = { ...canopy, createdAt: "2026-10-01T00:00:00Z", number: 44, title: "Earlier field notes" };
  for (const slug of ["44", "44-earlier-field-notes"]) {
    assert.throws(() => collectEntries([["collision.md", markdown({ slug })]], [legacy], assert.fail), /colli|reserved|conflict/i);
  }
});

test("Garden blocks display canonical labels and retain their margin treatment across capitalizations (task 0041)", () => {
  const labels = ["Epigraph", "Marginalia", "Sidenote", "Endnote", "Postscript", "Addendum", "Corrigendum", "Afterword",
    "Scholarly commentary", "Glossary", "Definition", "Axiom", "Hypothesis", "Thought experiment", "Counterargument",
    "Open question", "Author reflection", "Retraction", "Related readings", "Epistemic disclosure", "AI-assistance disclosure"];
  for (const label of labels) {
    const names = [label, label.toLowerCase(), label.toUpperCase(),
      label.replace(/\b\w/g, (letter) => letter.toUpperCase()), label.replace(/\w/g, (letter, i) =>
        i % 2 ? letter.toUpperCase() : letter.toLowerCase())];
    if (label === "Postscript") names.push("Post Script", "pOsT sCrIpT");
    const style = ["Sidenote", "Marginalia"].includes(label) ? "garden-margin" : "garden-note";
    for (const name of new Set(names)) {
      const body = "::: " + name + "\nField observation.\n:::";
      const [entry] = renderGarden([parseEntry(markdown({}, body))], assert.fail);
      assert.equal(entry.article, '<section class="' + style + '" aria-label="' + label +
        '"><p class="eyebrow">' + label + "</p><p>Field observation.</p></section>", name);
      assert.equal(entry.publicBody, body, name);
    }
  }
});

test("Unknown Garden names and fenced block examples stay literal in articles and Markdown (task 0041)", () => {
  for (const name of ["Post-Script", "Side Note", "Unlisted"]) {
    const body = "::: " + name + "\nUnknown.\n:::";
    const [entry] = renderGarden([parseEntry(markdown({}, body))], assert.fail);
    assert.equal(entry.article, "<p>::: " + name + " Unknown. :::</p>");
    assert.equal(entry.publicBody, body);
  }
  for (const fence of ["~~~", "```"]) {
    const example = "::: Open Question\n[[literal-example]]\n:::";
    const body = [fence, example, fence].join("\n");
    const [entry] = renderGarden([parseEntry(markdown({}, body))], assert.fail);
    assert.equal(entry.article, "<pre><code>" + example + "</code></pre>");
    assert.equal(entry.publicBody, body);
  }
});

test("A Post Script keeps block-local syntax and its authored spelling in the Markdown download (task 0041)", (t) => {
  const body = "::: Post Script\n[^example]: Within the block.\n~~~\n:::\n\n[[missing-entry|Fieldwork]]";
  const built = build((cleanup) => t.after(cleanup), ["--offline"], {
    "content/garden/published/local.md": markdown({}, body),
  });
  const article = built.read("rd/local-fieldwork/index.html");
  assert.match(article, /aria-label="Postscript"><p class="eyebrow">Postscript<\/p><p>\[\^example\]: Within the block\. ~~~<\/p>/);
  const download = parseEntry(built.read("rd/local-fieldwork/entry.md"));
  assert.equal(download.body, body.replace("[[missing-entry|Fieldwork]]", "Fieldwork"));
});

test("Duplicate Garden note definitions and explicit anchors fail with a diagnostic (task 0026)", () => {
  for (const [body, error] of [
    ["[^plot]: First.\n[^plot]: Second.", /duplicate note plot/],
    ["## First {#plot}\n\n## Second {#plot}", /duplicate section anchor plot/],
  ]) {
    assert.throws(() => renderGarden([parseEntry(markdown({}, body))], assert.fail), error);
  }
});

test("The offline build publishes repository Markdown from the publication folder (task 0026)", (t) => {
  const workspace = build((cleanup) => t.after(cleanup), ["--offline"], {
    "content/garden/published/local.md": markdown({ type: "Literature review" }, "Local-only field observation."),
    "content/garden/drafts/draft.md": markdown({ id: "local-draft", title: "FIXTURE-PRIVATE-LOCAL" }, "FIXTURE-PRIVATE-LOCAL"),
  });
  const library = workspace.read("rd/index.html").match(/<section\b[^>]*id="library"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(library?.includes("<h3>Reading library</h3>") && library.includes('href="/rd/local-fieldwork/"'));
  assert.match(workspace.read("rd/local-fieldwork/index.html"), /Local-only field observation\./);
  assert.match(workspace.read("garden/feed.xml"), /<title>Local fieldwork<\/title>/);
  assert.equal(parseEntry(workspace.read("rd/local-fieldwork/entry.md")).id, "local-fieldwork");
  assert.ok(!workspace.paths.includes("garden/local-draft/index.html"));
  assertNoPrivateOutput(workspace, /FIXTURE-PRIVATE-LOCAL|local-draft/);
  assert.deepEqual(workspace.manifest, []);
});

describe("Garden Discussion fixture build (task 0026)", () => {
  let built;
  let cleanup;
  const legacyPath = "/rd/44-earlier-field-notes/";
  before(() => {
    const longParagraph = "Published observations continue. ".repeat(180);
    const legacyBody = "An earlier field report.\n\n" + longParagraph + "Legacy final sentence.";
    const legacy = { ...canopy, number: 44, title: "Earlier field notes", createdAt: "2026-10-01T00:00:00Z",
      url: "https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/discussions/44",
      labels: { nodes: [{ name: "opinion" }] }, body: legacyBody,
      bodyHTML: "<p>" + legacyBody.replace("\n\n", "</p><p>") + "</p>" };
    const photo = "https://github.com/user-attachments/assets/canopy-plot.png";
    const mixed = { ...JSON.parse(readFileSync(fixturePath, "utf8")),
      media: { [photo]: readFileSync(join(import.meta.dirname, "fixtures/article-preview.png"), "base64") }, discussions: [
      { ...canopy, body: canopy.body + "\n\n![Survey plot](" + photo + ")\n\n" + longParagraph + "Garden final sentence." }, ...discussions.slice(1), legacy,
    ] };
    built = build((fn) => { cleanup = fn; }, ["--fixture", "mixed.json"], { "mixed.json": JSON.stringify(mixed) });
  });
  after(() => cleanup?.());

  test("Old Garden bookmarks, downloads and shared photos still work without JavaScript (task 0037)", () => {
    const old = "/garden/canopy-fieldwork/";
    const alias = built.read(old + "index.html");
    assert.doesNotMatch(alias, /http-equiv="refresh"/i);
    assert.match(alias, /<h1>Canopy &amp; Ground<\/h1>/);
    for (const id of ["section-survey", "garden-note-plot", "garden-cite-id-plot-survey", "garden-ref-plot-1"]) {
      assert.ok(alias.includes('id="' + id + '"'), old + "#" + id);
    }
    assert.ok(alias.includes('<link rel="canonical" href="' + site + canopyPath + '">'));
    assert.ok(alias.includes('<meta property="og:url" content="' + site + canopyPath + '">'));
    assert.ok(alias.includes('href="' + canopyPath + 'entry.md"'));
    assert.deepEqual(built.bytes(old + "entry.md"), built.bytes(canopyPath + "entry.md"));
    const photo = readFileSync(join(import.meta.dirname, "fixtures/article-preview.png"));
    const sharedFile = new URL(built.manifest[0].images.x.url);
    assert.ok(sharedFile.pathname.startsWith(canopyPath));
    for (const file of ["img-1.png", sharedFile.pathname.slice(canopyPath.length)]) {
      for (const dir of [old, canopyPath]) assert.deepEqual(built.bytes(dir + file), photo, dir + file);
    }
    const map = built.read("sitemap.xml");
    for (const path of [old, "/garden/rain-log/", "/rd/201/", "/rd/202/"]) assert.ok(!map.includes("<loc>" + site + path + "</loc>"));
    assert.ok(built.read("rd/201/index.html").includes('content="0; url=' + canopyPath + '"'));
  });

  test("Only published owner entries have public pages and discovery metadata", () => {
    assert.deepEqual(built.paths.filter((path) => /^garden\/.*\.(?:html|md|xml)$/.test(path)).sort(), [
      "garden/canopy-fieldwork/entry.md", "garden/canopy-fieldwork/index.html", "garden/feed.xml", "garden/index.html",
      "garden/rain-log/entry.md", "garden/rain-log/index.html", "garden/search/index.html",
    ]);
    assertNoPrivateOutput(built, /FIXTURE-PRIVATE-|draft-lantern|unlisted-lantern|stranger-lantern|bad-citation/);
    assert.match(built.log, /Garden discussion #203: visibility must be "published"/);
    assert.match(built.log, /Garden discussion #206: invalid references/);
    const sitemap = built.read("sitemap.xml");
    assert.ok(sitemap.includes("<loc>" + site + canopyPath + "</loc><lastmod>2026-10-18</lastmod>"));
    const index = built.read("rd/index.html");
    for (const [id, title, child] of [
      ["start", "Start here", canopyPath], ["topics", "Topics", "<details><summary>Field methods</summary>"],
      ["types", "Entry types", "<h4>Field note</h4>"], ["recent", "Recently revised", canopyPath],
      ["questions", "Open questions", rainPath], ["trails", "Research trails", "<h4>Urban ecology</h4>"],
    ]) {
      const section = index.match(new RegExp('<section\\b[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</section>'))?.[1];
      assert.ok(section?.includes("<h3>" + title + "</h3>") && section.includes(child), "Browse group " + id);
    }
  });

  test("Visitors can follow anchored links, note returns, references and backlinks", () => {
    const article = built.read(canopyPath + "index.html");
    const target = built.read(rainPath + "index.html");
    for (const entry of [article, target]) assert.match(entry, /<p class="eyebrow">[^<]*<a href="\/rd\/#garden">/);
    assert.ok(article.includes('<link rel="canonical" href="' + site + canopyPath + '">'));
    assert.ok(article.includes('href="' + rainPath + '#section-baseline">rainfall baseline</a>'));
    assert.match(target, /<h2 id="section-baseline">Baseline<\/h2>/);
    assert.match(target, /<a href="\/rd\/#topics">Browse field topics<\/a>/);
    assert.ok(target.includes('href="' + canopyPath + '#garden-cite-id-plot-survey">survey citation</a>'));
    assert.match(target, /<details data-garden-demo><summary>Try a cube projection<\/summary>/);
    assert.match(target, /src="\/js\/gardendemo\.js\?v=[a-f0-9]{10}"/);
    assert.doesNotMatch(article, /gardendemo\.js/);
    assert.match(article, /Supports · <a href="\/rd\/202-rain-log\/">Rain log<\/a>/u);
    assert.equal([...target.matchAll(/<a href="\/rd\/201-canopy-and-ground\/">Canopy &amp; Ground<\/a>/g)].length, 1);
    assert.match(target, /<h2>Linked from<\/h2>/);
    assert.match(article, /aria-label="Sidenote"[^]*?Sample before noon\./);
    assert.match(article, /id="garden-note-plot">Four quadrats around the oak\./);
    for (const n of [1, 2]) {
      assert.ok(article.includes('<sup id="garden-ref-plot-' + n + '"><a href="#garden-note-plot" aria-label="Note plot">'));
      assert.ok(article.includes('href="#garden-ref-plot-' + n + '" aria-label="Return to note plot, reference ' + n + '"'));
    }
    assert.match(article, /<h2>References<\/h2>.*href="https:\/\/doi\.org\/10\.1234\/plots">Plot survey<\/a>/);
    assert.match(article, /href="\/rd\/201-canopy-and-ground\/#garden-note-plot">the canopy note/);
    assert.match(article, /href="#garden-cite-id-plot-survey" aria-label="Reference Plot survey"/);
    assert.match(article, /href="#garden-source-plot-survey-1" aria-label="Return to reference Plot survey, citation 1"/);
    assert.match(article, /unavailable draft, unavailable section, and \[\^missing\]/);
    assert.doesNotMatch(article, /href="[^"]*(?:section-unknown|garden-note-missing)/);
    for (const warning of ["unavailable link draft-lantern", "unavailable link rain-log#unknown",
      "missing note missing", "unavailable related entry draft-lantern"]) {
      assert.ok(built.log.includes("Garden canopy: " + warning), warning);
    }
  });

  for (const endpoint of ["/garden/feed.xml", "/rd/feed.xml"]) test(endpoint + " preserves the original Atom IDs and links to the canonical articles (task 0037)", () => {
    const feed = built.read(endpoint);
    assert.match(feed, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
    const header = feed.split("<entry>")[0];
    assert.deepEqual([...header.matchAll(/<id>([^<]+)<\/id>/g)].map(([, id]) => id), [site + "/garden/"]);
    assert.ok(header.includes('<link rel="self" href="' + site + endpoint + '"/>'));
    const entries = feed.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
    const identities = entries.map((entry) => [
      entry.match(/<id>([^<]+)<\/id>/)[1], entry.match(/<link href="([^"]+)"/)[1],
    ]).sort(([a], [b]) => a.localeCompare(b));
    assert.deepEqual(identities, [
      [site + "/garden/canopy-fieldwork/", site + canopyPath],
      [site + "/garden/rain-log/", site + rainPath],
    ]);
    const canopyEntry = entries.find((entry) => entry.includes("<id>" + site + "/garden/canopy-fieldwork/</id>"));
    assert.ok(canopyEntry.includes("<title>Canopy &amp; Ground</title>"));
    assert.match(canopyEntry, /<updated>2026-10-18T00:00:00Z<\/updated>.*<published>2026-10-01T00:00:00Z<\/published>/);
  });

  test("Readers and feed clients discover the R&D feed from the collection and its Garden articles (task 0037)", () => {
    const landing = built.read("rd/index.html");
    assert.match(landing, /<a\b[^>]*href="\/rd\/feed\.xml"[^>]*>Atom feed<\/a>/);
    for (const path of ["/rd/", canopyPath, rainPath, "/garden/canopy-fieldwork/", "/garden/rain-log/"]) {
      const head = built.read(path + "index.html").split("</head>")[0];
      const feeds = head.match(/<link\b(?=[^>]*\brel="alternate")(?=[^>]*\btype="application\/atom\+xml")[^>]*>/g) ?? [];
      assert.deepEqual(feeds.map((tag) => tag.match(/href="([^"]+)"/)[1]), ["/rd/feed.xml"], path);
    }
  });

  test("The R&D reading column contains the results and the discovery column groups topics (task 0036)", () => {
    const page = built.read("rd/index.html");
    const reading = page.split('<div class="rd-reading">')[1].split('<div class="rd-discovery">')[0];
    assert.ok(page.includes('<a class="rd-browse-link" href="#entries">Browse all R&amp;D writing</a>'));
    assert.ok(reading.includes("data-garden-results") && reading.includes('id="recent"'));
    const discovery = page.split('<div class="rd-discovery">')[1].split("</section>")[0];
    assert.ok(discovery.includes("<details><summary>Field methods</summary>"));
    assert.ok(discovery.includes(canopyPath));
  });

  test("Inline R&D search has one result per published article with tags and text through its final paragraph (task 0031)", () => {
    const page = built.read("rd/index.html");
    const panel = page.match(/<(?:div|section)\b[^>]*\bid="search"[^>]*>([\s\S]*?<\/ul>)/)?.[1];
    assert.ok(panel, "Search panel at /rd/#search");
    assert.match(panel, /<label\b[^>]*for="garden-query"[^>]*>\s*Search R(?:&amp;|&)D\s*<\/label>/);
    assert.match(panel, /<input\b(?=[^>]*\bid="garden-query")(?=[^>]*\btype="search")[^>]*>/);
    assert.match(panel, /\brole="status"/);
    assert.match(page, /<script\b[^>]*src="\/js\/gardensearch\.js\?v=[a-f0-9]+"/);
    const list = panel.match(/<ul\b(?=[^>]*\bdata-garden-results\b)(?=[^>]*\shidden\b)[^>]*>([\s\S]*?)<\/ul>/)?.[1];
    assert.ok(list, "Search results start hidden");
    const rows = [...list.matchAll(/<li\b[^>]*\bdata-garden-text="([^"]*)"[^>]*>[\s\S]*?<a\b[^>]*href="([^"]+)"[\s\S]*?<\/li>/g)];
    assert.deepEqual(rows.map(([, , path]) => path).sort(), [canopyPath, rainPath, legacyPath].sort());
    for (const [path, terms] of [
      [canopyPath, ["Field methods", "Field note", "Groundcover observations", "Garden final sentence."]],
      [rainPath, ["Open question", "Record daily rainfall."]],
      [legacyPath, ["opinion", "An earlier field report.", "Legacy final sentence."]],
    ]) {
      const [, metadata] = rows.find(([, , href]) => href === path);
      for (const term of terms) assert.ok(metadata.toLowerCase().includes(term.toLowerCase()), path + " missing " + term);
    }
    assert.ok(built.read(legacyPath + "index.html").includes('<link rel="canonical" href="' + site + legacyPath + '">'));
  });

  test("Old directory links redirect to inline R&D sections and disappear from site navigation and sitemap (task 0031)", () => {
    for (const [path, id] of [["/garden/", "garden"], ["/garden/search/", "search"]]) {
      const redirect = built.read(path + "index.html");
      assert.ok(redirect.includes('content="0; url=/rd/#' + id + '"'));
      assert.ok(redirect.includes('href="/rd/#' + id + '"'));
      assert.ok(built.read("rd/index.html").includes('id="' + id + '"'));
      assert.ok(!built.read("sitemap.xml").includes("<loc>" + site + path + "</loc>"));
    }
    for (const file of built.paths.filter((path) => path.endsWith(".html"))) {
      const page = built.read(file);
      if (!page.includes('http-equiv="refresh"')) assert.doesNotMatch(page, /href="(?:https:\/\/emilianomanaloiv\.github\.io)?\/garden\/(?:search\/)?(?:[?#][^"]*)?"/, file);
    }
  });

  test("Portable Markdown re-imports without a Discussion and keeps public relations and notes", () => {
    const source = built.read(canopyPath + "entry.md");
    const entry = parseEntry(source);
    assert.deepEqual([entry.id, entry.path, entry.title, entry.discussion], ["canopy", "/rd/canopy-fieldwork/", "Canopy & Ground", undefined]);
    assert.deepEqual(entry.related, [{ id: "rain-log", relation: "Supports" }]);
    assert.equal(entry.references[0].doi, "10.1234/plots");
    assert.equal(entry.revisions[0].change, "Added the comparison plot.");
    assert.ok(entry.body.includes("[[rain-log#baseline|rainfall baseline]]"));
    assert.ok(entry.body.includes("[^plot]: Four quadrats around the oak."));
    assert.ok(!entry.body.includes("[[rain-log#unknown"));
    assert.match(source, /\[\[literal-sample\]\]/);
    assert.match(source, /\[\[literal-inline-sample\]\]/);
    assert.doesNotMatch(source + built.read(canopyPath + "index.html"), /FIXTURE-PRIVATE-|\/garden\/withdrawn-note\/|#section-withdrawn/);
  });

  test("A published Garden entry with share: discord alone gets a Discord-only manifest row", () => {
    assert.equal(built.manifest.length, 1);
    const [{ kind, number, gardenId, gardenDiscussionSource, slug, url, discord, buffer, revision }] = built.manifest;
    assert.deepEqual({ kind, number, gardenId, gardenDiscussionSource, slug, url, discord, buffer }, {
      kind: "garden", number: 201, gardenId: "canopy", gardenDiscussionSource: true, slug: "canopy-fieldwork",
      url: site + canopyPath, discord: true, buffer: false,
    });
    assert.match(revision, /^[a-f0-9]{64}$/);
    assert.ok(built.read(canopyPath + "index.html").includes("<!-- social-revision: " + revision + " -->"));
  });
});
