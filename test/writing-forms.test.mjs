import { discussionArticle } from "../tools/writing-form.mjs";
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

test("GitHub offers optional metadata followed by required writing in each category (task 0028)", () => {
  for (const [category, fields] of [
    ["r-d", ["R&D summary", "Article"]],
    ["projects", ["Project URL", "Project description", "Write-up"]],
  ]) {
    const yaml = readFileSync(join(root, ".github/DISCUSSION_TEMPLATE", category + ".yml"), "utf8");
    const blocks = yaml.split(/^\s*- type:\s*/m).slice(1).filter((block) => !block.startsWith("markdown"));
    assert.deepEqual(blocks.map((block) => /^\s*label:\s*["']?([^"'\r\n]+?)["']?\s*$/m.exec(block)?.[1]), fields);
    assert.deepEqual(blocks.map((block) => /^\s*required:\s*true\s*$/m.test(block)), fields.map((_, i) => i === fields.length - 1));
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
  const temp = mkdtempSync(join(tmpdir(), "writing-forms-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  for (const name of ["tools", "templates", "assets", "js", "about", "rd", "projects", "guestbook", "card",
    "index.html", "404.html", "styles.css", "favicon.svg", "emiliano-manalo.vcf", "site.webmanifest", "site-text.md"]) {
    cpSync(join(root, name), join(temp, name), { recursive: true });
  }
  const media = Object.fromEntries(photos.map(({ url, bytes }) => [url, bytes.toString("base64")]));
  writeFileSync(join(temp, "fixture.json"), JSON.stringify({ categories: fixture.categories,
    media, discussions: submissions.map(submission) }));
  const noNetwork = "data:text/javascript," + encodeURIComponent("globalThis.fetch = () => process.exit(91);");
  const result = spawnSync(process.execPath, ["--import", noNetwork, "tools/build.mjs", "--fixture", "fixture.json",
    "--social-manifest", "social.json"], { cwd: temp, encoding: "utf8", timeout: 15000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const read = (path) => readFileSync(join(temp, "_site", path, "index.html"), "utf8");
  const manifest = JSON.parse(readFileSync(join(temp, "social.json"), "utf8"));
  return { temp, read, manifest };
}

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
