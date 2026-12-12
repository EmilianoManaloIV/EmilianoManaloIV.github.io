import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const site = resolve(root, process.env.SITE_DIR ?? "_site");
const origin = "https://emilianomanaloiv.github.io";
const read = (path) => readFileSync(join(site, path), "utf8");
const files = readdirSync(site, { recursive: true }).map((path) => path.split(sep).join("/"));
const pages = files.filter((file) => file.endsWith(".html"));
const pathOf = (file) => "/" + file.replace(/index\.html$/, "");
const html = (file) => read(file).replace(/<!--[\s\S]*?-->/g, "");
const brokerDirective = /broker|profil|enrich|resale|resell|onward/i;

function tags(source, tag) {
  return [...source.matchAll(new RegExp("<" + tag + "\\b[^>]*>", "gi"))].map(([text]) =>
    Object.fromEntries([...text.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
      .map(([, name, quoted, single]) => [name.toLowerCase(), quoted ?? single])));
}

test("readers and crawlers find rights on static pages, published entries and compatibility copies [task 0042]", () => {
  assert.ok(pages.includes("index.html"));
  for (const file of pages) {
    const page = html(file);
    const head = page.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)[1];
    const meta = tags(head, "meta");
    const values = (name) => meta.filter((tag) => tag.name?.toLowerCase() === name).map((tag) => tag.content);
    const directives = values("robots").join(",").toLowerCase().split(/[\s,]+/);
    for (const tag of meta) assert.doesNotMatch(tag.name ?? tag.property ?? "", brokerDirective, file);
    for (const token of directives) assert.doesNotMatch(token, brokerDirective, file + " robots directive");
    const redirect = meta.some((tag) => tag["http-equiv"]?.toLowerCase() === "refresh");
    const hidden = redirect || file === "404.html" || file.startsWith("garden/");
    assert.equal(directives.includes("noindex"), hidden, file + " search indexing");
    if (redirect) continue;
    for (const token of ["noarchive", "noai", "noimageai"]) assert.ok(directives.includes(token), file + " " + token);
    if (!hidden) {
      for (const token of ["none", "nofollow", "nosnippet", "max-snippet:0"]) {
        assert.ok(!directives.includes(token), file + " " + token);
      }
    }
    assert.deepEqual([...new Set(values("tdm-reservation"))], ["1"], file);
    const rights = [...values("dc.rights"), ...values("dcterms.rights")].join(" ");
    for (const term of [/prior written permission/i, /data broker/i, /profil/i, /enrich/i, /resale|sell/i, /licens/i, /onward|supply/i]) {
      assert.match(rights, term, file + " Dublin Core rights");
    }
    assert.ok(tags(head, "link").some(({ rel, href, type }) => rel?.split(/\s+/).includes("license")
      && type === "application/rsl+xml" && new URL(href, origin + pathOf(file)).href === origin + "/license.xml"), file);
    const footer = page.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)[1];
    const notice = footer.match(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?data broker(?:(?!<\/p>)[\s\S])*?<\/p>/i)?.[0] ?? "";
    assert.match(notice, /prior written permission/i, file + " visible broker notice");
    assert.ok(tags(notice, "a").some((tag) => tag.href === "/about/#rights"), file + " broker policy link");
  }
});

test("the rights section explains permission, the contact route and separately held rights [task 0042]", () => {
  const address = readFileSync(join(root, "site-text.md"), "utf8").match(/^Email:\s*(\S+)/m)[1];
  const href = tags(html("index.html").match(/<footer\b[\s\S]*?<\/footer>/i)[0], "a")
    .map((tag) => tag.href).find((value) => value?.includes("rights"));
  const target = new URL(href, origin);
  assert.equal(target.origin, origin);
  const file = target.pathname.slice(1).replace(/(^|\/)$/, "$1index.html");
  const page = html(file);
  const section = page.match(/<section\b[^>]*\bid=["']rights["'][^>]*>[\s\S]*?<\/section>/i)?.[0];
  assert.ok(section, "permanent rights section");
  assert.equal(target.hash, "#rights");
  assert.ok(tags(section, "a").some((tag) => tag.href === "mailto:" + address), "licensing contact");
  const prose = section.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const brokers = section.match(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?data brokers?(?:(?!<\/p>)[\s\S])*?<\/p>/i)?.[0] ?? "";
  for (const term of [/prior written permission/i, /personal information/i, /original content/i, /profil/i, /enrich/i,
    /sell|resale/i, /licens/i, /supply|onward/i, /email/i, /purpose/i, /recipients/i]) assert.match(brokers, term);
  for (const term of [/train/i, /index/i, /input/i, /prior written permission/i, /quot/i, /visitor|contribut/i, /Open Font Licen[cs]e|OFL/i, /law/i]) {
    assert.match(prose, term);
  }
});

// RFC 9309 ignores blank lines and extension records when determining group boundaries.
// Multiple matching groups are combined; wildcard groups apply only in the absence of a named match.
function robotsGroups(source) {
  const groups = [];
  const globalLicenses = [];
  let group;
  for (const line of source.split(/\r?\n/)) {
    const record = line.split("#")[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!record) continue;
    const key = record[1].toLowerCase();
    const value = record[2];
    if (key === "user-agent") {
      if (!group || group.rules.length) {
        group = { agents: [], rules: [], signals: [], licenses: [] };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
    } else if (group && ["allow", "disallow"].includes(key)) {
      group.rules.push({ key, value });
    } else if (key === "license") {
      (group?.licenses ?? globalLicenses).push(value);
    } else if (group && key === "content-signal") {
      group.signals.push(...value.toLowerCase().split(/\s*,\s*/));
    }
  }
  return { groups, globalLicenses };
}

// Both protocols use path prefixes with optional wildcards and an end anchor.
function matchesPath(pattern, path) {
  const parts = pattern.replace(/\$$/, "").split("*").map(RegExp.escape);
  return new RegExp("^" + parts.join(".*") + (pattern.endsWith("$") ? "$" : "")).test(path);
}

test("named training crawlers are blocked while search engines and social previews can crawl [task 0042]", () => {
  const robots = read("robots.txt");
  for (const line of robots.split(/\r?\n/)) {
    const [record] = line.split("#");
    const key = record.split(":")[0].trim();
    assert.doesNotMatch(key, brokerDirective, "robots.txt directive");
    if (/^content-signal$/i.test(key)) assert.doesNotMatch(record, brokerDirective, "Content Signal");
  }
  const { groups, globalLicenses } = robotsGroups(robots);
  const paths = files.filter((file) => /\.(?:html|png|jpe?g|xml|md|pdf)$/i.test(file)).map(pathOf);
  for (const [agent, allowed] of Object.entries({
    GPTBot: false, "Google-Extended": false, "Applebot-Extended": false, ClaudeBot: false, CCBot: false,
    Googlebot: true, bingbot: true, Applebot: true, Twitterbot: true, LinkedInBot: true,
    facebookexternalhit: true, Discordbot: true, UnlistedBot: true,
  })) {
    const specific = groups.filter((g) => g.agents.includes(agent.toLowerCase()));
    const effective = specific.length ? specific : groups.filter((g) => g.agents.includes("*"));
    const licenses = effective.flatMap((g) => g.licenses);
    assert.ok((licenses.length ? licenses : globalLicenses).includes(origin + "/license.xml"), agent + " RSL discovery");
    const exceptions = ["/license.xml", "/.well-known/tdmrep.json", "/trust.txt",
      ...files.filter((file) => file.startsWith("assets/fonts/")).map(pathOf)];
    for (const path of allowed ? paths : ["/", "/about/", "/rd/", "/projects/", ...exceptions]) {
      const rules = effective.flatMap((g) => g.rules).filter((r) => r.value && matchesPath(r.value, path));
      const longest = Math.max(...rules.map((r) => Buffer.byteLength(r.value)));
      const canCrawl = !rules.length || rules.some((r) => Buffer.byteLength(r.value) === longest && r.key === "allow");
      assert.equal(canCrawl, allowed || exceptions.includes(path), agent + " " + path);
    }
  }
  const signals = groups.filter((g) => g.agents.includes("*")).flatMap((g) => g.signals);
  for (const value of ["search=yes", "ai-train=no", "ai-input=no"]) {
    assert.deepEqual([...new Set(signals.filter((s) => s.split("=")[0] === value.split("=")[0]))], [value]);
  }
});

// Derive the expected policy from public resources and their authorship, independently of the build's path list.
function rightsCases() {
  const owner = new Set(["/rd/feed.xml", "/garden/feed.xml",
    "/assets/cv/emiliano-manalo-cv.pdf", "/assets/cv/emiliano-manalo-cv.pdf.pdf"]);
  const exceptions = new Set(files.filter((file) => /^assets\/(fonts|img)\//.test(file)).map(pathOf));
  for (const file of pages) {
    owner.add("/" + file);
    owner.add(pathOf(file));
    // The detail page's article excludes its separate comments section.
    const article = html(file).match(/<article\b[^>]*class="section post[^"]*"[^>]*>([\s\S]*?)<\/article>/i)?.[1];
    if (!article) continue;
    for (const { src } of [...tags(article, "img"), ...tags(article, "video")]) {
      const url = new URL(src, origin + pathOf(file));
      if (url.origin === origin && !url.pathname.startsWith("/assets/")) owner.add(url.pathname);
    }
  }
  for (const file of files.filter((path) => path.endsWith("/entry.md"))) owner.add("/" + file);
  const article = "rd/14-learning-shaders-one-triangle-at-a-time/index.html";
  if (pages.includes(article) && html(article).includes("FIXTURE-VISITOR-VIDEO")) {
    const { media } = JSON.parse(readFileSync(join(root, "test/fixtures/discussions.json"), "utf8"));
    for (const [file, marker, name, alt] of [
      [article, "My shader sample.", "visitor-shader.png", "Visitor shader sample"],
      ["guestbook/index.html", "Met you at the poster session.", "visitor-poster.png", "Visitor poster sample"],
    ]) {
      const comment = html(file).split(marker)[1]?.split("</div>")[0];
      const image = tags(comment ?? "", "img").find((tag) => tag.alt === alt);
      assert.ok(image?.src, file + " retains the visitor image in the comment");
      const url = new URL(image.src, origin + pathOf(file));
      assert.equal(url.origin, origin);
      const published = readFileSync(join(site, decodeURIComponent(url.pathname.slice(1))));
      assert.deepEqual(published, Buffer.from(media["https://github.com/user-attachments/assets/" + name], "base64"), alt);
      assert.ok(!owner.has(url.pathname), alt + " is visitor-only");
      exceptions.add(url.pathname);
    }
  }
  const variants = (paths) => [...paths].flatMap((path) => [path, path + "?ref=card"]);
  return { owner: variants(owner), exceptions: variants(exceptions) };
}

test("TDMRep reserves owner pages and downloads while preserving visitor images and separate licenses [task 0042]", () => {
  const rules = JSON.parse(read(".well-known/tdmrep.json"));
  assert.ok(Array.isArray(rules));
  for (const rule of rules) {
    for (const key of Object.keys(rule)) assert.ok(["location", "tdm-reservation", "tdm-policy"].includes(key), key);
    assert.match(rule.location, /^\//);
    assert.ok([0, 1].includes(rule["tdm-reservation"]));
  }
  const reservation = (path) => rules.find((rule) => matchesPath(rule.location, path))?.["tdm-reservation"];
  const { owner, exceptions } = rightsCases();
  for (const path of owner) assert.equal(reservation(path), 1, path);
  for (const path of exceptions) assert.notEqual(reservation(path), 1, path);
  const trust = read("trust.txt").split(/\r?\n/);
  for (const line of trust) {
    if (line.includes("=") && !line.trimStart().startsWith("#")) assert.doesNotMatch(line.split("=")[0], brokerDirective);
  }
  const decisions = trust.filter((line) => /^\s*datatrainingallowed\s*=/i.test(line));
  assert.equal(decisions.length, 1);
  assert.match(decisions[0], /^\s*datatrainingallowed\s*=\s*no\s*$/i);
});

for (const [mode, name] of [["rsl", "RSL reserves owner works, preserves visitor files, and permits search, preview and feed use"],
  ["archive", "the Pages archive delivers the policy and rejects unexpected hidden files"]]) {
  test(name + " [task 0042]", () => {
    execFileSync(process.platform === "win32" ? "py" : "python3",
      [join(root, "test", "publisher_rights.py"), mode, site],
      { encoding: "utf8", input: mode === "rsl" ? JSON.stringify(rightsCases()) : undefined });
  });
}
