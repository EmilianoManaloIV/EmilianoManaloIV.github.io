import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { GARDEN_TYPES, GARDEN_STAGES, parseEntry } from "../tools/garden.mjs";
import { publishDiscord } from "../tools/publish-social.mjs";
import { socialKind } from "../tools/social.mjs";

const root = join(import.meta.dirname, "..");
const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/garden-discussions.json"), "utf8"));
const publish = "garden: publish";
const labels = ["Entry type", "Growth stage", "Topics", "Sources", "Writing"];
const writing = "Compare [[rain-log#baseline|the baseline]] and [@study].\n\n### Topics\n\nA heading inside the writing.";
const sources = "[study] 10.1234/field\nHtTpS://example.org/field\n[book] Field handbook\nUnkeyed field notes";
const fields = ["Field note", "Developing", "Ecology, Methods", sources, writing];

function form(values) {
  return values.flatMap((value, i) => value === undefined ? [] : ["### " + labels[i], "", value, ""]).join("\n");
}

function discussion(number, body, tags = [publish]) {
  return { ...fixture.discussions[0], number, title: "Form entry " + number, body,
    labels: { nodes: tags.map((name) => ({ name })) } };
}

test("Omitted and unanswered metadata use the Garden defaults and renames keep the Garden identity (task 0027)", () => {
  for (const value of [undefined, "", "_No response_"]) {
    const body = form([value, value, value, value, writing]).replaceAll("\n", "\r\n");
    const d = discussion(301, body);
    for (const [title, path] of [[d.title, "/rd/301-form-entry-301/"], ["Renamed", "/rd/301-renamed/"]]) {
      const entry = parseEntry(body, { ...d, title });
      assert.deepEqual([entry.id, entry.slug, entry.path, entry.title, entry.created],
        ["discussion-301", "discussion-301", path, title, "2026-12-03"]);
      assert.deepEqual([entry.type, entry.stage, entry.topics, entry.references, entry.body],
        ["Research note", "Seed", [], [], writing]);
    }
  }
});

test("Malformed answers and incomplete forms cannot become entries (task 0027)", () => {
  for (const body of [
    "### Topics\n\nEcology", "### Writing\n\n_No response_", "Ordinary discussion",
    "### Sources\n\nBook\n\n### Topics\n\nField\n\n### Writing\n\nBody",
    "### Topics\n\nA\n\n### Topics\n\nB\n\n### Writing\n\nBody",
    form(["Unknown", "Seed", "", "", writing]), form(["Essay", "Unknown", "", "", writing]),
    ...["[Bad key] Citation", "[empty]", "[same] First\n[same] Second"].map(
      (source) => form(["Essay", "Seed", "", source, writing])),
    "---\ninvalid JSON\n---\n" + form(fields),
  ]) assert.throws(() => parseEntry(body, discussion(301, body)), undefined, body);
  assert.throws(() => parseEntry(form(fields)), /front matter/i);
});

test("The R&D form offers every supported dropdown choice and selects the defaults (task 0027)", () => {
  const yaml = readFileSync(join(root, ".github/DISCUSSION_TEMPLATE/r-d.yml"), "utf8");
  const blocks = yaml.split(/^\s*- type:\s*/m).slice(1).filter((block) => !block.startsWith("markdown"));
  assert.deepEqual(blocks.map((block) => /^\s*label:\s*(.+)$/m.exec(block)?.[1].trim()), labels);
  const choices = [
    ["Essay", "Evergreen note", "Research note", "Field note", "Literature review", "Book annotation", "Aphorism",
      "Technical experiment", "Philosophical inquiry", "Thought experiment", "Design pattern", "Open question",
      "Creative work", "Interactive explanation", "Project reflection", "Bibliography"],
    ["Seed", "Developing", "Evergreen", "Dormant", "Reconsidered", "Retracted"],
  ];
  for (const [i, expected] of choices.entries()) {
    const block = blocks[i];
    assert.match(block, /^dropdown\s/);
    const options = [...block.matchAll(/^\s*- (.+)$/gm)].map((match) => match[1].trim());
    assert.deepEqual(options.toSorted(), expected.toSorted());
    assert.deepEqual(options.toSorted(), [GARDEN_TYPES, GARDEN_STAGES][i].toSorted());
    const selected = Number(/^\s*default:\s*(\d+)\s*$/m.exec(block)?.[1] ?? 0);
    assert.equal(options[selected], ["Research note", "Seed"][i]);
    for (const option of options) {
      const values = [...fields];
      values[i] = option;
      const d = discussion(301, form(values));
      assert.equal(parseEntry(d.body, d)[["type", "stage"][i]], option);
    }
  }
});

test("Published forms render linked writing, export portable Markdown and share only with opt-in (task 0027)", async (t) => {
  const temp = mkdtempSync(join(tmpdir(), "garden-form-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  for (const name of ["tools", "templates", "assets", "js", "about", "rd", "projects", "guestbook", "card",
    "index.html", "404.html", "styles.css", "favicon.svg", "emiliano-manalo.vcf", "site.webmanifest", "site-text.md"]) {
    cpSync(join(root, name), join(temp, name), { recursive: true });
  }
  const body = form(fields);
  const template = readFileSync(join(root, ".github/DISCUSSION_TEMPLATE/r-d.yml"), "utf8");
  const defaultLabels = JSON.parse(/^labels:[ \t]*(\[.*\])[ \t]*\r?$/m.exec(template)?.[1] ?? "[]");
  const retired = { ...discussion(306, body, [publish, "share: social"]), category: { name: "Garden" } };
  const discussions = [
    fixture.discussions[1], // Existing front matter entry targeted by the form's wiki link.
    discussion(301, body, [publish, "share: discord"]),
    discussion(302, body, defaultLabels), discussion(303, body, ["share: social"]),
    { ...discussion(304, body, [publish, "share: social"]), author: { login: "visitor" } },
    discussion(305, body, [publish, "share: social"]), retired,
  ];
  writeFileSync(join(temp, "fixture.json"), JSON.stringify({ ...fixture, discussions }));
  const noNetwork = "data:text/javascript," + encodeURIComponent("globalThis.fetch = () => process.exit(91);");
  const result = spawnSync(process.execPath, ["--import", noNetwork, "tools/build.mjs", "--fixture", "fixture.json",
    "--social-manifest", "social.json"], { cwd: temp, encoding: "utf8", timeout: 15000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const read = (path) => readFileSync(join(temp, "_site", path), "utf8");
  const path = "rd/301-form-entry-301/";
  const article = read(path + "index.html");
  for (const part of ["<h1>Form entry 301</h1>", "Field note · Developing", "Ecology, Methods",
    'href="/rd/202-rain-log/#section-baseline"', 'id="section-topics"', 'href="#garden-cite-id-study"',
    'href="https://doi.org/10.1234/field"', 'href="https://example.org/field"', 'href="/' + path + 'entry.md"',
    '/discussions/301">Discuss this entry']) assert.ok(article.includes(part), part);
  const entry = parseEntry(read(path + "entry.md"));
  assert.deepEqual([entry.id, entry.slug, entry.title, entry.type, entry.stage, entry.topics, entry.body],
    ["discussion-301", "discussion-301", "Form entry 301", "Field note", "Developing", ["Ecology", "Methods"], writing]);
  assert.deepEqual(entry.references.map(({ id, title, doi, url }) => [id, title, doi, url]), [
    ["study", "10.1234/field", "10.1234/field", undefined],
    [undefined, "HtTpS://example.org/field", undefined, "https://example.org/field"],
    ["book", "Field handbook", undefined, undefined], [undefined, "Unkeyed field notes", undefined, undefined],
  ]);
  for (const n of [303, 304]) {
    assert.equal(existsSync(join(temp, "_site/garden/discussion-" + n)), false);
    for (const page of ["rd/index.html", "garden/feed.xml", "sitemap.xml"]) {
      assert.doesNotMatch(read(page), new RegExp("discussion-" + n + "|Form entry " + n));
    }
  }
  const manifest = JSON.parse(readFileSync(join(temp, "social.json"), "utf8")).sort((a, b) => a.number - b.number);
  await t.test("An owner submission in the retired Garden category cannot publish or enter the sharing manifest (task 0032)", () => {
    assert.equal(socialKind(retired), null);
    for (const path of ["garden/discussion-306", "rd/306", "rd/306-form-entry-306"]) {
      assert.equal(existsSync(join(temp, "_site", path)), false, path);
    }
    for (const path of ["rd/index.html", "garden/feed.xml", "sitemap.xml"]) {
      assert.doesNotMatch(read(path), /Form entry 306|discussion-306|\/rd\/306/, path);
    }
    assert.equal(manifest.some((post) => post.number === retired.number), false);
  });
  await t.test("Submitting the R&D form with its default labels publishes the entry without a social handoff (task 0029)", () => {
    assert.deepEqual(defaultLabels, [publish]);
    assert.match(read("rd/302-form-entry-302/index.html"), /<h1>Form entry 302<\/h1>/);
    assert.equal(manifest.some((post) => post.number === 302), false);
  });
  assert.deepEqual(manifest.map((post) => [post.number, post.kind, post.gardenId, post.slug, post.gardenDiscussionSource,
    post.discord, post.buffer !== false]), [
    [301, "garden", "discussion-301", "discussion-301", true, true, false],
    [305, "garden", "discussion-305", "discussion-305", true, true, true],
  ]);
  assert.ok(article.includes("<!-- social-revision: " + manifest[0].revision + " -->"));
  await t.test("Removing the publish label after the build also blocks delivery (task 0027)", async () => {
    const current = discussion(301, body, ["share: discord"]);
    current.labels.pageInfo = { hasNextPage: false };
    const reports = [];
    const env = { PAGES_DEPLOYED: "success", DISCORD_PUBLISH: "true", GARDEN_PUBLISH: "true",
      GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: "EmilianoManaloIV/EmilianoManaloIV.github.io",
      GITHUB_REF: "refs/heads/main", GITHUB_TOKEN: "fixture", DISCORD_BOT_TOKEN: "fixture" };
    await publishDiscord([manifest[0]], env, {
      fetch: async (url, options) => {
        if (options.method === "GET" && url.includes("/contents/")) return new Response(null, { status: 404 });
        assert.equal(url, "https://api.github.com/graphql");
        assert.equal(JSON.parse(options.body).variables.number, current.number);
        return Response.json({ data: { repository: { discussion: current } } });
      },
      report: (...args) => reports.push(args),
    });
    assert.deepEqual(reports, [[manifest[0], null, "discussion no longer eligible"]]);
  });
});
