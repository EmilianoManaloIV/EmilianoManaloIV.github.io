import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { collectEntries, companionMatches, parseEntry, renderGarden } from "../tools/garden.mjs";

const root = join(import.meta.dirname, "..");
const fixturePath = join(import.meta.dirname, "fixtures", "garden-discussions.json");
const { discussions } = JSON.parse(readFileSync(fixturePath, "utf8"));
const [canopy, rain, draft] = discussions;
const site = "https://emilianomanaloiv.github.io";
const canopyPath = "/garden/canopy-fieldwork/";
const rainPath = "/garden/rain-log/";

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

test("Garden authors get a stable path and a matching published companion (task 0026)", () => {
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
    "content/garden/published/local.md": markdown({}, "Local-only field observation."),
    "content/garden/drafts/draft.md": markdown({ id: "local-draft", title: "FIXTURE-PRIVATE-LOCAL" }, "FIXTURE-PRIVATE-LOCAL"),
  });
  assert.ok(workspace.read("garden/index.html").includes('href="/garden/local-fieldwork/"'));
  assert.match(workspace.read("garden/local-fieldwork/index.html"), /Local-only field observation\./);
  assert.match(workspace.read("garden/feed.xml"), /<title>Local fieldwork<\/title>/);
  assert.equal(parseEntry(workspace.read("garden/local-fieldwork/entry.md")).id, "local-fieldwork");
  assert.ok(!workspace.paths.includes("garden/local-draft/index.html"));
  assertNoPrivateOutput(workspace, /FIXTURE-PRIVATE-LOCAL|local-draft/);
  assert.deepEqual(workspace.manifest, []);
});

describe("Garden Discussion fixture build (task 0026)", () => {
  let built;
  let cleanup;
  before(() => { built = build((fn) => { cleanup = fn; }, ["--fixture", fixturePath]); });
  after(() => cleanup?.());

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
    const index = built.read("garden/index.html");
    assert.match(index, /<section id="start"><h2>Start here<\/h2>.*Canopy &amp; Ground/);
    assert.match(index, /<section id="questions"><h2>Open questions<\/h2>.*Rain log/);
    assert.match(index, /<h3>Field methods<\/h3>/);
    assert.match(index, /<h3>Urban ecology<\/h3>/);
  });

  test("Visitors can follow anchored links, note returns, references and backlinks", () => {
    const article = built.read("garden/canopy-fieldwork/index.html");
    const target = built.read("garden/rain-log/index.html");
    assert.ok(article.includes('<link rel="canonical" href="' + site + canopyPath + '">'));
    assert.ok(article.includes('href="' + rainPath + '#section-baseline">rainfall baseline</a>'));
    assert.match(target, /<h2 id="section-baseline">Baseline<\/h2>/);
    assert.match(target, /<details data-garden-demo><summary>Try a cube projection<\/summary>/);
    assert.match(target, /src="\/js\/gardendemo\.js\?v=[a-f0-9]{10}"/);
    assert.doesNotMatch(article, /gardendemo\.js/);
    assert.match(article, /Supports · <a href="\/garden\/rain-log\/">Rain log<\/a>/u);
    assert.equal([...target.matchAll(/<a href="\/garden\/canopy-fieldwork\/">Canopy &amp; Ground<\/a>/g)].length, 1);
    assert.match(target, /<h2>Linked from<\/h2>/);
    assert.match(article, /aria-label="Sidenote"[^]*?Sample before noon\./);
    assert.match(article, /id="garden-note-plot">Four quadrats around the oak\./);
    for (const n of [1, 2]) {
      assert.ok(article.includes('<sup id="garden-ref-plot-' + n + '"><a href="#garden-note-plot" aria-label="Note plot">'));
      assert.ok(article.includes('href="#garden-ref-plot-' + n + '" aria-label="Return to note plot, reference ' + n + '"'));
    }
    assert.match(article, /<h2>References<\/h2>.*href="https:\/\/doi\.org\/10\.1234\/plots">Plot survey<\/a>/);
    assert.match(article, /href="\/garden\/canopy-fieldwork\/#garden-note-plot">the canopy note/);
    assert.match(article, /href="#garden-cite-id-plot-survey" aria-label="Reference Plot survey"/);
    assert.match(article, /href="#garden-source-plot-survey-1" aria-label="Return to reference Plot survey, citation 1"/);
    assert.match(article, /unavailable draft, unavailable section, and \[\^missing\]/);
    assert.doesNotMatch(article, /href="[^"]*(?:section-unknown|garden-note-missing)/);
    for (const warning of ["unavailable link draft-lantern", "unavailable link rain-log#unknown",
      "missing note missing", "unavailable related entry draft-lantern"]) {
      assert.ok(built.log.includes("Garden canopy: " + warning), warning);
    }
  });

  test("The feed and no-script search list expose published entries", () => {
    const feed = built.read("garden/feed.xml");
    assert.match(feed, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
    assert.ok(feed.includes('<link rel="self" href="' + site + '/garden/feed.xml"/>'));
    assert.equal((feed.match(/<entry>/g) ?? []).length, 2);
    assert.ok(feed.includes("<entry><id>" + site + canopyPath + "</id><title>Canopy &amp; Ground</title>"));
    assert.match(feed, /<updated>2026-10-18T00:00:00Z<\/updated>.*<published>2026-10-01T00:00:00Z<\/published>/);
    const search = built.read("garden/search/index.html");
    assert.match(search, /<label for="garden-query">Search entries<\/label>/);
    assert.match(search, /<script type="module" src="\/js\/gardensearch\.js\?v=[a-f0-9]+"><\/script>/);
    assert.match(search, /<ul data-garden-results><li data-garden-text="[^"]*Groundcover observations[^"]*"><a href="\/garden\/canopy-fieldwork\/">/);
    assert.ok(search.includes('href="' + rainPath + '">Rain log</a>'));
  });

  test("Portable Markdown re-imports without a Discussion and keeps public relations and notes", () => {
    const source = built.read("garden/canopy-fieldwork/entry.md");
    const entry = parseEntry(source);
    assert.deepEqual([entry.id, entry.path, entry.title, entry.discussion], ["canopy", canopyPath, "Canopy & Ground", undefined]);
    assert.deepEqual(entry.related, [{ id: "rain-log", relation: "Supports" }]);
    assert.equal(entry.references[0].doi, "10.1234/plots");
    assert.equal(entry.revisions[0].change, "Added the comparison plot.");
    assert.ok(entry.body.includes("[[rain-log#baseline|rainfall baseline]]"));
    assert.ok(entry.body.includes("[^plot]: Four quadrats around the oak."));
    assert.ok(!entry.body.includes("[[rain-log#unknown"));
    assert.match(source, /\[\[literal-sample\]\]/);
    assert.match(source, /\[\[literal-inline-sample\]\]/);
    assert.doesNotMatch(source + built.read("garden/canopy-fieldwork/index.html"), /FIXTURE-PRIVATE-|\/garden\/withdrawn-note\/|#section-withdrawn/);
  });

  test("A published Garden entry with share: discord alone gets a Discord-only manifest row", () => {
    assert.equal(built.manifest.length, 1);
    const [{ kind, number, gardenId, gardenDiscussionSource, slug, url, discord, buffer, revision }] = built.manifest;
    assert.deepEqual({ kind, number, gardenId, gardenDiscussionSource, slug, url, discord, buffer }, {
      kind: "garden", number: 201, gardenId: "canopy", gardenDiscussionSource: true, slug: "canopy-fieldwork",
      url: site + canopyPath, discord: true, buffer: false,
    });
    assert.match(revision, /^[a-f0-9]{64}$/);
    assert.ok(built.read("garden/canopy-fieldwork/index.html").includes("<!-- social-revision: " + revision + " -->"));
  });
});
