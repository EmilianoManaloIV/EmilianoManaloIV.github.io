import { discussionArticle, PROJECT_TYPES } from "../tools/writing-form.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..");
const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/discussions.json"), "utf8"));
const photos = [
  { url: "https://github.com/user-attachments/assets/notebook.png", alt: "Notebook photo",
    bytes: readFileSync(join(import.meta.dirname, "fixtures/article-preview.png")) },
  { url: "https://github.com/user-attachments/assets/notebook-detail.jpg", alt: "Notebook detail",
    bytes: readFileSync(join(root, "assets/img/rd-social.jpg")) },
];
const projectUrl = "https://example.org/notebook";
const noAnswer = "_No response_";
const listSummary = "- Use &lt; in HTML";

test("Projects offers four optional types before Topics, Skills used, and the required Write-up (task 0038)", () => {
  const form = readFileSync(join(root, ".github/DISCUSSION_TEMPLATE/projects.yml"), "utf8");
  const blocks = form.split(/^\s*- type:\s*/m).slice(1).filter((block) => !block.startsWith("markdown"));
  const fields = ["Project URL", "Project description", "Project type", "Topics", "Skills used", "Write-up"];
  assert.deepEqual(blocks.map((block) => /^\s*label:\s*["']?([^"'\r\n]+?)["']?\s*$/m.exec(block)?.[1]), fields);
  assert.deepEqual(blocks.map((block) => /^\s*required:\s*true\s*$/m.test(block)), [false, false, false, false, false, true]);
  const type = blocks[2];
  assert.match(type, /^dropdown\s/);
  assert.doesNotMatch(type, /^\s*default:/m);
  const options = [...type.matchAll(/^\s*- (.+)$/gm)].map((match) => match[1].trim());
  assert.deepEqual(options, ["Software tool", "Interactive artwork", "Technical experiment", "Game"]);
  assert.deepEqual(options, PROJECT_TYPES);
  for (const choice of options) {
    const entry = discussionArticle({ number: 901, body: "### Project type\n\n" + choice + "\n\n### Write-up\n\nBody.",
      bodyHTML: "<h3>Project type</h3><p>" + choice + "</p><h3>Write-up</h3><p>Body.</p>" }, true);
    assert.equal(entry.type, choice);
  }
});

const cases = [
  { number: 401, category: "R&D", summary: listSummary, gallery: true },
  { number: 402, category: "R&D", summary: noAnswer },
  { number: 403, category: "R&D", legacy: true },
  { number: 404, category: "Projects", summary: "A project description.", url: projectUrl, gallery: true },
  { number: 405, category: "Projects", summary: noAnswer, url: "http://example.org/insecure" },
  { number: 406, category: "Projects", summary: noAnswer, url: noAnswer, privateShare: true },
  { number: 407, category: "Projects", legacy: true, url: projectUrl },
  { number: 408, category: "R&D" },
  { number: 409, category: "Projects" },
];

function submission({ number, category, summary, url, legacy, privateShare, gallery }) {
  const project = category === "Projects";
  const raw = [];
  const html = [];
  function field(label, answer, rendered) {
    if (answer === undefined) return;
    raw.push("### " + label, answer);
    const heading = '<h3 dir="auto">' + label.replace("&", "&amp;") + "</h3>";
    html.push(number === 404 ? '<div class="markdown-heading">' + heading +
      '<a class="anchor" aria-hidden="true" href="#' + label.toLowerCase().replaceAll(" ", "-") + '"></a></div>' : heading, rendered);
  }
  const paragraph = (answer) => "<p>" + (answer === noAnswer ? "<em>No response</em>" : answer) + "</p>";
  const writing = ["Observation " + number + " with **detail** intact.",
    ...photos.map(({ url, alt }) => `![${alt}](${url})`)].join("\n\n");
  const rendered = "<p>Observation " + number + " with <strong>detail</strong> intact.</p>" +
    photos.map(({ url, alt }) => `<p><img alt="${alt}" src="${url}"></p>`).join("");
  if (legacy) {
    if (url) {
      raw.push("Link: " + url);
      html.push('<p>Link: <a href="' + url + '">' + url + "</a></p>");
    }
    raw.push(writing);
    html.push(rendered);
  } else {
    if (project) field("Project URL", url, url === noAnswer ? paragraph(url) : '<p><a href="' + url + '">' + url + "</a></p>");
    field(project ? "Project description" : "R&D summary", summary,
      summary === listSummary ? "<ul><li>Use &lt; in HTML</li></ul>" : paragraph(summary));
    field(project ? "Write-up" : "Article", writing, rendered);
  }
  const labels = project ? ["skill: Fieldwork"] : ["opinion"];
  if (!privateShare) labels.push("share: social");
  if (gallery) labels.push("share: linkedin-gallery");
  return { ...fixture.discussions[0], number, category: { name: category }, title: "Notebook " + number,
    url: fixture.discussions[0].url.replace(/\d+$/, String(number)), body: raw.join("\n\n"), bodyHTML: html.join("\n"),
    labels: { nodes: labels.map((name) => ({ name })) }, comments: { nodes: [fixture.discussions[0].comments.nodes[0]] } };
}

function buildFixture(t, submissions) {
  const media = Object.fromEntries(photos.map(({ url, bytes }) => [url, bytes.toString("base64")]));
  return buildContent(t, { categories: fixture.categories, media, discussions: submissions.map(submission) });
}

function buildContent(t, content) {
  const temp = mkdtempSync(join(tmpdir(), "writing-forms-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  for (const name of ["tools", "templates", "assets", "js", "about", "rd", "projects", "guestbook", "card",
    "index.html", "404.html", "styles.css", "favicon.svg", "emiliano-manalo.vcf", "site.webmanifest", "site-text.md"]) {
    cpSync(join(root, name), join(temp, name), { recursive: true });
  }
  writeFileSync(join(temp, "fixture.json"), JSON.stringify(content));
  const noNetwork = "data:text/javascript," + encodeURIComponent("globalThis.fetch = () => process.exit(91);");
  const result = spawnSync(process.execPath, ["--import", noNetwork, "tools/build.mjs", "--fixture", "fixture.json",
    "--social-manifest", "social.json"], { cwd: temp, encoding: "utf8", timeout: 15000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const read = (path) => readFileSync(join(temp, "_site", path, "index.html"), "utf8");
  const manifest = JSON.parse(readFileSync(join(temp, "social.json"), "utf8"));
  return { temp, read, manifest };
}

const classified = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/classified-projects.json"), "utf8"));

test("Before the expanded form, Projects preserve freeform Topics and literal Topics in descriptions (task 0038)", (t) => {
  const project = (number, raw, html) => ({
    ...submission({ number, category: "Projects" }), body: raw.join("\n\n"), bodyHTML: html,
  });
  const freeform = project(61, ["### Topics", "Light", "### Write-up", "Report."],
    "<h3>Topics</h3><p>Light</p><h3>Write-up</h3><p>Report.</p>");
  const earlierForm = project(72, ["### Project description", "### Topics", "### Write-up", "Report."],
    "<h3>Project description</h3><h3>Topics</h3><h3>Write-up</h3><p>Report.</p>");
  const { read, manifest } = buildContent(t, { categories: fixture.categories, discussions: [freeform, earlierForm] });
  const article = (number) => read("projects/" + number + "-notebook-" + number).match(/<article\b[^>]*>[\s\S]*?<\/article>/)[0];
  assert.match(article(61), />Topics<\/h4>\s*<p>Light<\/p>\s*<h4[^>]*>Write-up<\/h4>\s*<p>Report\.<\/p>/);
  assert.equal(manifest.find((post) => post.number === 61)?.summary, "Light");
  assert.match(article(72), /<p>Report\.<\/p>/);
  assert.doesNotMatch(article(72), />Topics<|>Write-up<|>Project description</);
  assert.equal(manifest.find((post) => post.number === 72)?.summary, "### Topics");
  assert.match(read("projects"), /<p>### Topics<\/p>/);
  assert.doesNotMatch(read("projects"), /Browse by topic/);
});

test("A write-up link to GitHub's duplicate Topics heading reaches the author's heading (task 0038)", (t) => {
  const wrapped = (label, slug) => '<div class="markdown-heading"><h3 dir="auto">' + label +
    '</h3><a id="user-content-' + slug + '" class="anchor" aria-hidden="true" href="#' + slug + '"></a></div>';
  const bare = (label) => "<h3>" + label + "</h3>";
  const discussions = [wrapped, bare].map((heading, i) => ({
    ...submission({ number: 901 + i, category: "Projects" }),
    body: ["### Topics", "Light", "### Write-up", "[Read the notes](#topics-1)", "[Literal suffix](#topics-1-1)",
      "[Later notes](#topics-2)", "### Topics", "Report.", "### Topics-1", "Literal.", "### Topics", "Later."].join("\n\n"),
    bodyHTML: heading("Topics", "topics") + "<p>Light</p>" + heading("Write-up", "write-up") +
      '<p><a href="#topics-1">Read the notes</a></p><p><a href="#topics-1-1">Literal suffix</a></p>' +
      '<p><a href="#topics-2">Later notes</a></p>' + heading("Topics", "topics-1") + "<p>Report.</p>" +
      heading("Topics-1", "topics-1-1") + "<p>Literal.</p>" + heading("Topics", "topics-2") + "<p>Later.</p>",
  }));
  const { read } = buildContent(t, { categories: fixture.categories, discussions });
  for (const { number } of discussions) {
    const page = read("projects/" + number + "-notebook-" + number);
    const article = page.match(/<article\b[^>]*>[\s\S]*?<\/article>/)[0];
    const headings = [...article.matchAll(/<h4\b[^>]*\bid="([^"]+)"[^>]*>(Topics(?:-1)?)<\/h4>/g)];
    assert.deepEqual(headings.map(([, , title]) => title), ["Topics", "Topics-1", "Topics"]);
    const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
    for (const [i, label] of ["Read the notes", "Literal suffix", "Later notes"].entries()) {
      const link = article.match(new RegExp('<a\\b[^>]*\\bhref="#([^"]+)"[^>]*>' + label + '</a>'));
      assert.ok(link, label + " in #" + number + " has a local href");
      assert.equal(link[1], headings[i][1], label + " reaches its intended heading in #" + number);
      assert.equal(ids.filter((id) => id === link[1]).length, 1);
    }
    assert.match(article, /<p>Report\.<\/p>/);
  }
});

test("Project cards select descriptions, Abstract prose or ordinary prose and keep author markup in the write-up (task 0038)", (t) => {
  const { read, temp, manifest } = buildContent(t, classified);
  const listing = read("projects");
  const cards = listing.match(/<article class="card">[\s\S]*?<\/article>/g);
  const paths = ["901-signal-atlas", "902-light-study", "903-blank-form", "904-earlier-form", "24-freeform-study"];
  const summaries = ["A map of field signals.", "Mix light &amp; sound in the room.", "Fallback opening.",
    "Original form description.", "First ordinary prose."];
  assert.equal(cards.length, paths.length);
  for (const [i, path] of paths.entries()) {
    assert.ok(cards[i].includes('href="/projects/' + path + '/"'));
    assert.ok(cards[i].includes("<p>" + summaries[i] + "</p>"), path + " card excerpt");
  }
  assert.match(listing, /data-scene="tesseract"/);
  const homeCards = read("").match(/<article class="card">[\s\S]*?<\/article>/g)
    .filter((card) => card.includes('href="/projects/'));
  assert.equal(homeCards.length, 2);
  for (const [i, card] of homeCards.entries()) assert.ok(card.includes("<p>" + summaries[i] + "</p>"));
  const page = read("projects/" + paths[0]);
  assert.match(page, /<h4[^>]*>Topics<\/h4>\s*<p>Keep this heading\.<\/p>/);
  assert.match(page, /<table>[\s\S]*?<th>Note<\/th>[\s\S]*?<td>A4<\/td>/);
  assert.match(page, /<img src="img-1.png" alt="Signal chart"/);
  assert.ok(cards[0].includes('src="/projects/901-signal-atlas/img-1.png"'));
  assert.equal(readFileSync(join(temp, "_site/projects/901-signal-atlas/img-1.png")).toString("base64"),
    Object.values(classified.media)[0]);
  assert.match(page, /href="https:\/\/example.org\/atlas">Signal Atlas link/);
  const rich = read("projects/" + paths[1]);
  assert.match(rich, /<blockquote><p>Quoted commentary\.<\/p><\/blockquote>/);
  assert.match(rich, /<strong>light<\/strong> &amp; <code>sound<\/code>/);
  assert.match(rich, /href="https:\/\/example.org\/room"[^>]*>room<\/a>/);
  assert.match(read("projects/" + paths[4]), /href="https:\/\/example.org\/prototype">Freeform Study link/);
  assert.deepEqual(manifest.map((post) => post.number), [901]);
  assert.match(manifest[0].text, /Opening prose\.[\s\S]*Topics[\s\S]*Keep this heading\./);
  assert.doesNotMatch(manifest[0].text, /Skills used|Sound design|Superseded|Project type|Software tool/);
});

test("About counts each skill once per project and falls back to labels for omitted or unanswered skills (task 0038)", (t) => {
  const { read } = buildContent(t, classified);
  const about = read("about");
  for (const [skill, count] of [["Rust", 2], ["Sound design", 1], ["Fabrication", 1], ["Soldering", 2]]) {
    assert.ok(about.includes(skill + ' <span class="tag-count">×' + count + '</span>'), skill);
  }
  assert.doesNotMatch(about, /Superseded|_No response_/);
  const page = read("projects/901-signal-atlas");
  assert.equal((page.match(/>Rust<\/span>/gi) ?? []).length, 1);
  assert.doesNotMatch(page, /Superseded/);
});

test("Static topic and type groups link to their projects once and disappear when no projects are classified (task 0038)", (t) => {
  const { read } = buildContent(t, classified);
  const listing = read("projects");
  assert.match(listing, /<details\b[^>]*>\s*<summary>Browse by topic<\/summary>/);
  assert.match(listing, /<details\b[^>]*>\s*<summary>Browse by type<\/summary>/);
  const groups = [...listing.matchAll(/<summary>([^<]+)<\/summary>\s*<ul>([\s\S]*?)<\/ul>/g)]
    .map(([, name, list]) => [name.toLowerCase(), [...list.matchAll(/href="(\/projects\/[^"]+)"/g)].map(([, href]) => href)]);
  const atlas = "/projects/901-signal-atlas/";
  const light = "/projects/902-light-study/";
  assert.deepEqual(groups.sort(([a], [b]) => a.localeCompare(b)), [
    ["audio", [atlas, light]], ["interactive artwork", [light]], ["light", [light]], ["mapping", [atlas]], ["software tool", [atlas]],
  ]);
  const unclassified = buildContent(t, { ...classified, discussions: classified.discussions.slice(2) }).read("projects");
  assert.doesNotMatch(unclassified, /Browse by (?:type|topic)|_No response_/);
  assert.equal((unclassified.match(/<article class="card">/g) ?? []).length, 3);
});

test("Project excerpts preserve literal entity text, skip non-prose, and use the usual word-boundary length limit (task 0038)", () => {
  const excerpt = (bodyHTML) => discussionArticle({ number: 24, bodyHTML }, true).summary;
  assert.equal(excerpt("<blockquote><p>Quote.</p></blockquote><ul><li>List.</li></ul><p><code>code</code></p>"), "");
  assert.equal(excerpt("<p>Use &amp;lt; to encode &lt;.</p>"), "Use &lt; to encode <.");
  assert.equal(excerpt("<p>" + "sample ".repeat(31) + "tail.</p>"), "sample ".repeat(22).trimEnd() + "…");
});

for (const [category, section, heading] of [["R&D", "rd", "Article"], ["Projects", "projects", "Write-up"]]) {
  test(category + " keeps the author's heading at #60 and extracts the form writing at #61 (task 0028)", (t) => {
    const { read, manifest } = buildFixture(t, [{ number: 60, category }, { number: 61, category }]);
    for (const number of [60, 61]) {
      const page = read(section + "/" + number + "-notebook-" + number);
      const article = page.match(/<article\b[^>]*>[\s\S]*?<\/article>/)[0];
      assert.match(article, new RegExp("Observation " + number + " with <strong>detail</strong> intact\\."));
      const headings = [...article.matchAll(/<h[2-6]\b[^>]*>(.*?)<\/h[2-6]>/g)].map(([, title]) => title);
      assert.equal(headings.includes(heading), number === 60);
      const writing = "Observation " + number + " with detail intact.";
      assert.equal(manifest.find((entry) => entry.number === number)?.text,
        number === 60 ? heading + "\n\n" + writing : writing);
    }
  });
}

test("Native and freeform Discussions publish from a local fixture (task 0028)", async (t) => {
  const { temp, read, manifest } = buildFixture(t, cases);
  assert.match(read("about"), /Fieldwork <span class="tag-count">×5</);
  for (const { number, category, summary, url, privateShare, gallery } of cases) {
    await t.test(category + " submission " + number + " keeps its writing and publication metadata", () => {
      const project = category === "Projects";
      const section = project ? "projects" : "rd";
      const path = "/" + section + "/" + number + "-notebook-" + number + "/";
      const page = read(path);
      const listing = read(section);
      const card = (project ? listing.match(/<article class="card">[\s\S]*?<\/article>/g)
        : listing.match(/<li class="post-card">[\s\S]*?<\/li>/g)).find((entry) => entry.includes('href="' + path + '"'));
      const first = "Observation " + number + " with detail intact.";
      const excerpt = summary && summary !== noAnswer ? summary : first;
      const htmlExcerpt = excerpt === listSummary ? "- Use &amp;lt; in HTML" : excerpt;
      assert.ok(card?.includes("<p>" + htmlExcerpt + "</p>"), "Listing summary for " + path);
      assert.ok(page.includes('<meta name="description" content="' + htmlExcerpt + '">'));
      assert.ok(page.includes("Observation " + number + " with <strong>detail</strong> intact."));
      assert.match(page, /Great write-up! Did you try signed distance fields/);
      const prompt = />(?:R&amp;D summary|Article|Project URL|Project description|Write-up|No response)<|_No response_/;
      assert.equal(prompt.exec(page + card)?.[0], undefined, "Form prompt leaked on " + path);
      const article = page.match(/<article\b[^>]*>[\s\S]*?<\/article>/)[0];
      if (summary === listSummary) assert.doesNotMatch(article, /Use (?:&[^ ]*;|<) in HTML/);
      const images = [...article.matchAll(/<img src="([^"/]+)" alt="([^"]*)"/g)];
      assert.deepEqual(images.map(([, , alt]) => alt), photos.map(({ alt }) => alt));
      for (const [i, [, file]] of images.entries()) {
        assert.deepEqual(readFileSync(join(temp, "_site", path, file)), photos[i].bytes);
      }
      if (project) {
        assert.ok(card.includes('src="' + path + images[0][1] + '"'));
        assert.match(page, />Fieldwork</);
        for (const surface of [page, card]) {
          assert.equal(surface.includes(">Notebook " + number + " link</a>"), url === projectUrl);
          if (url === projectUrl) assert.ok(surface.includes('href="' + projectUrl + '">Notebook ' + number + " link</a>"));
        }
      } else assert.match(card, />Opinion</);
      const post = manifest.find((entry) => entry.number === number);
      if (privateShare) return assert.equal(post, undefined);
      assert.equal(post?.summary, excerpt);
      assert.equal(post.text, first);
      assert.equal(post.discord, true);
      assert.notEqual(post.buffer, false);
      const ordered = post.galleries?.x;
      assert.deepEqual(ordered?.map(({ alt }) => alt), photos.map(({ alt }) => alt));
      for (const [i, shared] of ordered.entries()) {
        const localPath = new URL(shared.url).pathname;
        assert.ok(localPath.startsWith(path));
        assert.deepEqual(readFileSync(join(temp, "_site", localPath)), photos[i].bytes);
      }
      assert.deepEqual(post.images.x, ordered[0]);
      assert.deepEqual(post.images.linkedin, ordered[0]);
      assert.deepEqual(post.galleries.linkedin, gallery ? ordered : undefined);
      assert.deepEqual(post.image, ordered[1], "Instagram selects the eligible JPEG");
      assert.equal(post.galleries.instagram, undefined);
    });
  }
});

test("A summary can quote the writing field heading literally (task 0028)", () => {
  for (const [project, label, text] of [[false, "R&D summary", "Article"], [true, "Project description", "Write-up"]]) {
    const body = ["### " + label, "### " + text, "### " + text, "Body."].join("\n\n");
    const bodyHTML = "<h3>" + label.replace("&", "&amp;") + "</h3><h3>" + text + "</h3><h3>" + text + "</h3><p>Body.</p>";
    const entry = discussionArticle({ number: 401, body, bodyHTML }, project);
    assert.equal(entry.body, "<p>Body.</p>");
    assert.equal(entry.summary, "### " + text);
  }
});
