// Public Garden model and Markdown rendering (task 0026, ADR 0023).
import { escapeHtml as h, isRdGarden, decodeEntities, shortSummary, readingDetails, gardenDiscussionPath, OWNER } from "./render.mjs";

export const PUBLISH_GARDEN = "garden: publish";
export const hasGardenLabel = (d) => d.labels?.nodes?.some(({ name }) => name === PUBLISH_GARDEN);
export const gardenPath = (slug) => "/garden/" + slug + "/";
const filePath = (slug) => "/rd/" + slug + "/";
const key = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const validKey = (s) => typeof s === "string" && s.length <= 80 && key.test(s);
const validText = (s) => typeof s === "string" && s.trim() !== "";
const date = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const types = ["Essay", "Evergreen note", "Research note", "Field note", "Literature review", "Book annotation",
  "Aphorism", "Technical experiment", "Philosophical inquiry", "Thought experiment", "Design pattern", "Open question",
  "Creative work", "Interactive explanation", "Project reflection", "Bibliography"];
const stages = ["Seed", "Developing", "Evergreen", "Dormant", "Reconsidered", "Retracted"];
export { types as GARDEN_TYPES, stages as GARDEN_STAGES };
const relations = ["Supports", "Challenges", "Extends", "Inspired by", "Depends on", "Revises", "Contradicts", "Related to"];
const components = ["Epigraph", "Marginalia", "Sidenote", "Endnote", "Postscript", "Addendum", "Corrigendum", "Afterword",
  "Scholarly commentary", "Glossary", "Definition", "Axiom", "Hypothesis", "Thought experiment", "Counterargument",
  "Open question", "Author reflection", "Retraction", "Related readings", "Epistemic disclosure", "AI-assistance disclosure"];

// Display canonical labels while accepting the author's capitalization (task 0041).
const componentNames = new Map(components.map((name) => [name.toLowerCase(), name]));
componentNames.set("post script", "Postscript");
const componentName = (line) => line.startsWith("::: ") ? componentNames.get(line.slice(4).trim().toLowerCase()) : undefined;

const safeUrl = (s) => typeof s === "string" && !/[\s\\\u0000-\u001f]/.test(s) &&
  /^(?:https:\/\/[^/]|\/(?!\/))/.test(s);
function formReference(line) {
  const keyed = /^\[([^\]]+)\](?:\s+|$)(.*)$/.exec(line);
  const title = (keyed ? keyed[2] : line).trim();
  if (!title || (keyed && !validKey(keyed[1]))) throw new Error("invalid Garden source key or empty citation");
  const ref = keyed ? { id: keyed[1], title } : { title };
  if (/^https:\/\/\S+$/i.test(title)) ref.url = "https://" + title.slice(8);
  else if (/^10\.\d+\/\S+$/.test(title)) ref.doi = title;
  return ref;
}

// GitHub saves form answers under level-three headings. Everything after Writing
// belongs to the author, even if it contains another form heading (task 0027).
function formEntry(source, discussion) {
  const lines = source.replace(/\r\n/g, "\n").trimStart().split("\n");
  const labels = ["Entry type", "Growth stage", "Topics", "Sources", "Writing"];
  let previous = -1;
  const fields = new Map();
  for (const [i, line] of lines.entries()) {
    const field = /^### (Entry type|Growth stage|Topics|Sources|Writing)\s*$/.exec(line)?.[1];
    if (field) {
      const index = labels.indexOf(field);
      if (index <= previous) throw new Error("Garden form fields are repeated or out of order");
      previous = index;
      fields.set(field, []);
      if (field === "Writing") {
        fields.set(field, lines.slice(i + 1));
        break;
      }
    } else if (previous >= 0) fields.get(labels[previous]).push(line);
    else throw new Error("expected Garden form headings or JSON front matter");
  }
  const answer = (field) => {
    const text = (fields.get(field) ?? []).join("\n").trim();
    return text === "_No response_" ? "" : text;
  };
  if (!answer("Writing")) throw new Error("Garden form requires Writing");
  if (!Number.isSafeInteger(discussion.number) || discussion.number < 1) throw new Error("missing Discussion number");
  const topics = new Map();
  for (const topic of answer("Topics").split(",").map((s) => s.trim()).filter(Boolean)) {
    if (!topics.has(topic.toLowerCase())) topics.set(topic.toLowerCase(), topic);
  }
  return { metadata: { id: "discussion-" + discussion.number, visibility: "published",
    created: discussion.createdAt?.slice(0, 10), type: answer("Entry type") || "Research note",
    stage: answer("Growth stage") || "Seed", topics: [...topics.values()],
    references: answer("Sources").split("\n").map((s) => s.trim()).filter(Boolean).map(formReference) },
    body: answer("Writing") };
}

export function parseEntry(source, discussion) {
  const parts = /^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
  let m, body;
  if (parts) {
    try { m = JSON.parse(parts[1]); } catch { throw new Error("front matter must be valid JSON"); }
    body = parts[2];
  } else if (discussion && typeof source === "string") {
    ({ metadata: m, body } = formEntry(source, discussion));
  } else throw new Error("expected JSON front matter between --- lines");
  if (!m || typeof m !== "object" || Array.isArray(m)) throw new Error("front matter must be an object");
  if (m.visibility !== "published") throw new Error('visibility must be "published"');
  const { id, slug = id, title = discussion?.title, created, revised = created, type, stage } = m;
  if (!validKey(id) || !validKey(slug) || ["feed", "search"].includes(slug)) throw new Error("invalid or reserved id or slug");
  if (!validText(title) || !date(created) || !date(revised) || revised < created ||
      !types.includes(type) || !stages.includes(stage)) throw new Error("check title, dates, type and growth stage");
  for (const field of ["summary", "epistemic", "ai"]) {
    if (m[field] !== undefined && !validText(m[field])) throw new Error("invalid " + field);
  }
  const list = (field, valid) => {
    const items = m[field] ?? [];
    if (!Array.isArray(items) || !items.every(valid)) throw new Error("invalid " + field);
    return items;
  };
  const pick = (items, fields) => items.map((item) => Object.fromEntries(fields.filter((field) => item[field] !== undefined).map((field) => [field, item[field]])));
  const labels = (field) => [...new Set(list(field, validText))];
  const related = list("related", (item) => item && validKey(item.id) && item.id !== id && relations.includes(item.relation ?? "Related to"));
  const references = list("references", (item) => item && validText(item.title) && (item.id === undefined || validKey(item.id)) &&
    (item.url === undefined || safeUrl(item.url)) &&
    (item.doi === undefined || (validText(item.doi) && /^10\.\d+\/\S+$/.test(item.doi))) &&
    ["author", "publication", "date", "pages"].every((field) => item[field] === undefined || validText(item[field])));
  const citationIds = references.flatMap(({ id }) => id === undefined ? [] : [id]);
  if (new Set(citationIds).size !== citationIds.length) throw new Error("duplicate reference id");
  const revisions = list("revisions", (item) => item && date(item.date) && validText(item.change) &&
    ["reason", "evidence", "assumption", "withdrawn"].every((field) => item[field] === undefined || validText(item[field])));
  if (m.demo !== undefined && m.demo !== "cube-projection") throw new Error("unknown Garden demonstration");
  if (m.discussion !== undefined && (!Number.isSafeInteger(m.discussion) || m.discussion < 1)) throw new Error("invalid discussion number");
  if (discussion && (!Number.isSafeInteger(discussion.number) || discussion.number < 1 || !validText(discussion.title))) {
    throw new Error("invalid Discussion number or title");
  }
  return { id, slug, title, created, revised, type, stage, path: discussion ? gardenDiscussionPath(discussion) : filePath(slug), body: body.trim(),
    summary: m.summary ?? "", epistemic: m.epistemic, ai: m.ai, topics: labels("topics"), trails: labels("trails"),
    demo: m.demo, startingPoint: m.startingPoint === true, related: pick(related, ["id", "relation"]),
    references: pick(references, ["id", "title", "url", "doi", "author", "publication", "date", "pages"]),
    revisions: pick(revisions, ["date", "change", "reason", "evidence", "assumption", "withdrawn"]),
    discussion: discussion?.number ?? m.discussion, fromDiscussion: Boolean(discussion) };
}

// Public companion threads explicitly declare the same ID. An unpublished source is never used as a companion.
export const discussionUrl = (number) => "https://github.com/" + OWNER + "/" + OWNER + ".github.io/discussions/" + number;
export function companionMatches(d, entry) {
  if (!isRdGarden(d)) return false;
  try {
    const parsed = parseEntry(d.body, d);
    return parsed.id === entry.id && parsed.slug === entry.slug;
  } catch { return false; }
}

export function collectEntries(files, discussions, warn) {
  const entries = new Map();
  const slugs = new Set();
  const insert = (entry) => {
    if (entries.has(entry.id) || slugs.has(entry.slug)) throw new Error("duplicate Garden id or slug");
    entries.set(entry.id, entry);
    slugs.add(entry.slug);
  };
  for (const [file, source] of files) {
    try {
      const entry = parseEntry(source);
      entry.companion = discussions.find((d) => d.number === entry.discussion && companionMatches(d, entry));
      if (entry.companion) entry.path = gardenDiscussionPath(entry.companion);
      else if (/^\d+(?:-|$)/.test(entry.slug)) throw new Error("file slug collides with the numbered R&D URL namespace");
      insert(entry);
    } catch (error) { throw new Error(file + ": " + error.message); }
  }
  const proposed = [];
  for (const d of discussions.filter((d) => isRdGarden(d) && hasGardenLabel(d))) {
    try {
      const entry = parseEntry(d.body, d);
      if (entries.has(entry.id) && entries.get(entry.id).slug === entry.slug) continue;
      entry.companion = d;
      proposed.push(entry);
    } catch (error) { warn("Garden discussion #" + d.number + ": " + error.message); }
  }
  for (const entry of proposed) {
    if (slugs.has(entry.slug) || entries.has(entry.id) ||
        proposed.some((other) => other !== entry && (other.id === entry.id || other.slug === entry.slug))) {
      warn("Garden discussion #" + entry.discussion + ": duplicate Garden id or slug");
    } else insert(entry);
  }
  return [...entries.values()].sort((a, b) => a.id.localeCompare(b.id, "en"));
}

const link = (href, body, attrs = "") => '<a href="' + h(href) + '"' + attrs + ">" + body + "</a>";
const list = (items, tag = "ul") => items.length ? "<" + tag + ">" + items.map((s) => "<li>" + s + "</li>").join("") + "</" + tag + ">" : "";
const heading = /^(#{1,5})\s+(.+?)(?:\s+\{#([a-z0-9-]+)\})?$/;
const autoAnchor = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
const wiki = /\[\[([a-z0-9-]+)(?:#([a-z0-9-]+))?(?:\|([^\]\n]+))?\]\]/g;

const fence = /^(~~~|\x60\x60\x60)([\w-]*)\s*$/;
function compile(entry) {
  const anchors = new Set();
  const notes = new Map();
  let code = null;
  let component = false;
  const blocks = entry.body.split(/\r?\n/).flatMap((line) => {
    if (component) {
      if (line.trim() === ":::") component = false;
      return [{ line }];
    }
    if (code) {
      if (line.trim() === code) code = null;
      return [{ line }];
    }
    if (fence.test(line)) {
      code = fence.exec(line)[1];
      return [{ line }];
    }
    const name = componentName(line);
    if (name) {
      component = true;
      return [{ line, componentName: name }];
    }
    const note = /^\[\^([a-z0-9-]+)\]:\s*(.+)$/.exec(line);
    if (note) {
      if (notes.has(note[1])) throw new Error("duplicate note " + note[1]);
      notes.set(note[1], note[2]);
      return [];
    }
    const match = heading.exec(line);
    if (!match) return [{ line }];
    let anchor = "section-" + (match[3] ?? autoAnchor(match[2]));
    if (match[3] && anchors.has(anchor)) throw new Error("duplicate section anchor " + match[3]);
    while (anchors.has(anchor)) anchor += "-2";
    anchors.add(anchor);
    return [{ line, anchor, level: match[1].length + 1, title: match[2] }];
  });
  if (code || component) throw new Error("unclosed code fence or editorial component");
  return { blocks, notes, anchors };
}

const inlineToken = /(!?)\[([^\]]+)\]\(([^)\s]+)\)|\[\[[^\]\n]+\]\]|\[\^([a-z0-9-]+)\]|\x60([^\x60]+)\x60|\*\*([^*]+)\*\*|\*([^*]+)\*|~~([^~]+)~~|\[@([a-z0-9-]+)\]/g;
function highlight(code, language) {
  if (!["js", "javascript"].includes(language)) return h(code);
  const tokens = /\/\/[^\n]*|"[^"\n]*"|\x27[^\x27\n]*\x27|\b(?:const|let|function|return|import|export|if|else|for|of|true|false|null)\b/g;
  let end = 0;
  let html = "";
  for (const token of code.matchAll(tokens)) {
    html += h(code.slice(end, token.index)) + "<strong>" + h(token[0]) + "</strong>";
    end = token.index + token[0].length;
  }
  return html + h(code.slice(end));
}

// Input is the inline HTML produced by the Garden renderer, already escaped once.
const inlineText = (html) => decodeEntities(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

function paragraphExcerpt(html) {
  const text = html.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/g, "");
  if (!inlineText(text.replace(/<code>[\s\S]*?<\/code>/g, ""))) return "";
  return shortSummary(inlineText(text));
}

function renderEntry(entry, compiled, lookup, routes, legacyArticles, warn) {
  const edges = new Set();
  const uses = new Map();
  const citations = new Map();
  const resolve = (id, fragment) => {
    const target = lookup.get(id);
    return target && (!fragment || target.compiled.anchors.has("section-" + fragment)) ? target : null;
  };
  const directLink = (url) => {
    const site = "https://emilianomanaloiv.github.io";
    let parsed;
    try { parsed = new URL(url, site); } catch { return undefined; }
    if (parsed.origin !== site) return undefined;
    const { pathname, search, hash } = parsed;
    const oldPath = pathname.startsWith("/garden/");
    if (!oldPath && !pathname.startsWith("/rd/")) return undefined;
    if (pathname === "/garden/feed.xml") return { href: "/rd/feed.xml" + search + hash };
    if (["/garden/", "/garden/index.html"].includes(pathname)) return { href: "/garden/" + hash };
    if (["/garden/search", "/garden/search/", "/garden/search/index.html"].includes(pathname)) {
      return { href: "/rd/#search" };
    }
    const match = /^\/(?:garden|rd)\/([a-z0-9-]+)(?:\/(index\.html|entry\.md)?)?$/.exec(pathname);
    if (!match) return oldPath ? null : undefined;
    const [, slug, page] = match;
    const number = !oldPath && /^(\d+)(?:-|$)/.exec(slug)?.[1];
    const fragment = hash.slice(1);
    const legacy = legacyArticles.get(number);
    if (legacy) {
      if (page === "entry.md" || (fragment && !legacy.anchors.has(fragment))) return null;
      return { href: legacy.path + search + hash };
    }
    const target = routes.get(number ? filePath(number) : oldPath ? gardenPath(slug) : filePath(slug));
    if (!target || (fragment && (page === "entry.md" ||
        !(target.compiled.anchors.has(fragment) ||
          (fragment.startsWith("garden-note-") && target.compiled.notes.has(fragment.slice("garden-note-".length))) ||
          target.references.some(({ id }, i) => fragment === "garden-cite-" + (id ? "id-" + id : i + 1)))))) return null;
    return { entry: target, href: target.path + (page === "entry.md" ? page : "") + search + hash };
  };
  const internalToken = (token) => token.startsWith("[[") ? [...token.matchAll(wiki)][0] : null;
  const format = (value, allowNotes = true) => {
    let end = 0;
    let html = "";
    for (const m of value.matchAll(inlineToken)) {
      html += h(value.slice(end, m.index));
      end = m.index + m[0].length;
      const internal = internalToken(m[0]);
      if (internal) {
        const [, id, fragment, label] = internal;
        const target = resolve(id, fragment);
        if (!target) {
          warn("Garden " + entry.id + ": unavailable link " + id + (fragment ? "#" + fragment : ""));
          html += h(label ?? "Unavailable entry");
        } else {
          edges.add(id);
          html += link(target.path + (fragment ? "#section-" + fragment : ""), h(label ?? target.title));
        }
      } else if (m[4] && allowNotes) {
        const id = m[4];
        if (!compiled.notes.has(id)) {
          warn("Garden " + entry.id + ": missing note " + id);
          html += h(m[0]);
        } else {
          const refs = uses.get(id) ?? [];
          const ref = "garden-ref-" + id + "-" + (refs.length + 1);
          refs.push(ref);
          uses.set(id, refs);
          html += '<sup id="' + ref + '">' + link("#garden-note-" + id, h(id), ' aria-label="Note ' + h(id) + '"') + "</sup>";
        }
      } else if (m[9]) {
        const id = m[9];
        const index = entry.references.findIndex((item) => item.id === id);
        if (index < 0) {
          warn("Garden " + entry.id + ": missing citation " + id);
          html += h(m[0]);
        } else {
          const refs = citations.get(id) ?? [];
          const ref = "garden-source-" + id + "-" + (refs.length + 1);
          refs.push(ref);
          citations.set(id, refs);
          html += '<sup id="' + ref + '">' + link("#garden-cite-id-" + id, "[" + (index + 1) + "]",
            ' aria-label="Reference ' + h(entry.references[index].title) + '"') + "</sup>";
        }
      } else if (m[3] && safeUrl(m[3])) {
        const target = m[1] ? undefined : directLink(m[3]);
        if (target === null) {
          warn("Garden " + entry.id + ": unavailable link " + m[3]);
          html += h(m[2]);
          continue;
        }
        if (target?.entry) edges.add(target.entry.id);
        html += m[1] ? '<img src="' + h(m[3]) + '" alt="' + h(m[2]) + '">' : link(target?.href ?? m[3], h(m[2]));
      } else if (m[5]) html += "<code>" + h(m[5]) + "</code>";
      else if (m[6]) html += "<strong>" + h(m[6]) + "</strong>";
      else if (m[7]) html += "<em>" + h(m[7]) + "</em>";
      else if (m[8]) html += "<del>" + h(m[8]) + "</del>";
      else html += h(m[0]);
    }
    return html + h(value.slice(end));
  };

  // Capture card prose as blocks are rendered, without treating notes or code as paragraphs.
  let firstProse = "";
  let abstractProse = "";
  let abstractLevel = 0;
  const output = [];
  const blocks = compiled.blocks;
  const marker = /^(?:([-*])|(\d+)\.)\s+(.+)$/;
  const special = (line) => fence.test(line) || marker.test(line) || /^(?:>|::: )/.test(line);
  for (let i = 0; i < blocks.length; i++) {
    const { line, anchor, level, title } = blocks[i];
    if (!line.trim()) continue;
    if (anchor) {
      const label = format(title);
      if (inlineText(label).toLowerCase() === "abstract") abstractLevel = level;
      else if (level <= abstractLevel) abstractLevel = 0;
      output.push('<h' + level + ' id="' + anchor + '">' + label + '</h' + level + '>');
    } else if (fence.test(line)) {
      const [ , delimiter, language] = fence.exec(line);
      const code = [];
      while (i + 1 < blocks.length && blocks[++i].line.trim() !== delimiter) code.push(blocks[i].line);
      output.push("<pre><code" + (language ? ' class="language-' + h(language) + '"' : "") + ">" + highlight(code.join("\n"), language) + "</code></pre>");
    } else if (marker.test(line)) {
      const items = [];
      const ordered = Boolean(marker.exec(line)[2]);
      for (; i < blocks.length; i++) {
        const item = marker.exec(blocks[i].line);
        if (!item || Boolean(item[2]) !== ordered) break;
        const task = /^\[([x ])\] (.+)$/i.exec(item[3]);
        items.push(task ? (task[1] === " " ? "Incomplete · " : "Complete · ") + format(task[2]) : format(item[3]));
      }
      i--;
      output.push(list(items, ordered ? "ol" : "ul"));
    } else if (line.startsWith(">")) {
      const quote = [];
      for (; i < blocks.length && blocks[i].line.startsWith(">"); i++) quote.push(blocks[i].line.slice(1).trim());
      i--;
      output.push("<blockquote><p>" + format(quote.join(" ")) + "</p></blockquote>");
    } else if (blocks[i].componentName) {
      const name = blocks[i].componentName;
      const note = [];
      while (i + 1 < blocks.length && blocks[++i].line.trim() !== ":::") note.push(blocks[i].line);
      const paragraphs = note.join("\n").split(/\n\s*\n/).filter(validText).map((text) => "<p>" + format(text.replace(/\n/g, " ")) + "</p>").join("");
      const style = ["Marginalia", "Sidenote"].includes(name) ? "garden-margin" : "garden-note";
      output.push('<section class="' + style + '" aria-label="' + h(name) + '"><p class="eyebrow">' + h(name) + "</p>" + paragraphs + "</section>");
    } else {
      const para = [line.trim()];
      while (i + 1 < blocks.length && blocks[i + 1].line.trim() && !blocks[i + 1].anchor && !special(blocks[i + 1].line)) {
        para.push(blocks[++i].line.trim());
      }
      const paragraph = format(para.join(" "));
      if (!entry.summary && (!firstProse || (abstractLevel && !abstractProse))) {
        const excerpt = paragraphExcerpt(paragraph);
        firstProse ||= excerpt;
        if (abstractLevel) abstractProse ||= excerpt;
      }
      output.push("<p>" + paragraph + "</p>");
    }
  }
  const article = output.join("\n");
  const notes = compiled.notes.size ? '<section><h2>Notes</h2>' + list([...compiled.notes].map(([id, note]) =>
    '<span id="garden-note-' + id + '">' + format(note, false) + "</span> " +
    (uses.get(id) ?? []).map((ref, i) => link("#" + ref, "Return " + (i + 1), ' aria-label="Return to note ' + id + ', reference ' + (i + 1) + '"')).join(" ")), "ol") + "</section>" : "";
  const related = entry.related.flatMap(({ id, relation = "Related to" }) => {
    const target = lookup.get(id);
    if (!target) {
      warn("Garden " + entry.id + ": unavailable related entry " + id);
      return [];
    }
    edges.add(id);
    return [h(relation) + " · " + link(target.path, h(target.title))];
  });
  const references = entry.references.map(({ url, ...reference }) => {
    const target = url ? directLink(url) : undefined;
    if (target === null) {
      warn("Garden " + entry.id + ": unavailable reference " + url);
      return reference;
    }
    return url ? { ...reference, url: target?.href ?? url } : reference;
  });
  const rewrite = (text) => text.replace(inlineToken, (raw, image, label, href) => {
    const internal = internalToken(raw);
    if (internal && !resolve(internal[1], internal[2])) return internal[3] ?? "Unavailable entry";
    if (!image && href) {
      const target = directLink(href);
      if (target === null) return label.replace(/\r?\n/g, " ");
      if (target) return "[" + label + "](" + target.href + ")";
    }
    return raw;
  });
  let code = null;
  let component = false;
  let text = [];
  const exportLines = [];
  const flush = () => {
    if (text.length) exportLines.push(rewrite(text.join("\n")));
    text = [];
  };
  for (const line of entry.body.split(/\r?\n/)) {
    if (code) {
      exportLines.push(line);
      if (line.trim() === code) code = null;
      continue;
    }
    if (!component && fence.test(line)) {
      flush();
      code = fence.exec(line)[1];
      exportLines.push(line);
      continue;
    }
    if (componentName(line)) component = true;
    if (line.trim() === ":::") component = false;
    if (!line.trim()) {
      flush();
      exportLines.push(line);
    } else text.push(line);
  }
  flush();
  return { article, notes, related, references, citations, edges, cardSummary: entry.summary || abstractProse || firstProse, publicBody: exportLines.join("\n") };
}

export function renderGarden(entries, warn, legacyArticles = new Map()) {
  const lookup = new Map();
  for (const entry of entries) {
    try { lookup.set(entry.id, { ...entry, compiled: compile(entry) }); }
    catch (error) {
      const message = "Garden " + entry.id + ": " + error.message;
      if (!entry.fromDiscussion) throw new Error(message);
      warn(message);
    }
  }
  const routes = new Map();
  for (const entry of lookup.values()) {
    routes.set(entry.path, entry);
    routes.set(gardenPath(entry.slug), entry);
    if (entry.fromDiscussion || entry.companion) routes.set(filePath(entry.discussion), entry);
  }
  return [...lookup.values()].map((entry) => ({ ...entry, relatedMetadata: entry.related,
    ...renderEntry(entry, entry.compiled, lookup, routes, legacyArticles, warn) }));
}

const section = (name, contents) => contents ? "<section><h2>" + h(name) + "</h2>" + contents + "</section>" : "";
const entryLink = ({ path, title }) => link(path, h(title));
export function gardenArticle(entry, all, companion, article, notes = entry.notes) {
  const details = [
    "Created " + entry.created,
    readingDetails(entry.minutes, entry.commentCount),
    ...(entry.created === entry.revised ? [] : ["Revised " + entry.revised]),
    ...(entry.topics.length ? ["Topics · " + h(entry.topics.join(", "))] : []),
  ];
  const references = list(entry.references.map(({ id, title, url, doi, author, publication, date, pages }, index) =>
    '<span id="garden-cite-' + (id ? "id-" + id : index + 1) + '">' + (url || doi ? link(url ?? "https://doi.org/" + doi, h(title)) : h(title)) +
    [author, publication, date, pages].filter(Boolean).map((value) => " · " + h(value)).join("") + "</span>" + (entry.citations.get(id) ?? []).map((ref, i) =>
      " " + link("#" + ref, "Return " + (i + 1), ' aria-label="Return to reference ' + h(title) + ", citation " + (i + 1) + '"')).join("")), "ol");
  const revisions = list(entry.revisions.map(({ date, change, reason, evidence, assumption, withdrawn }) =>
    "<time datetime=\"" + date + "\">" + date + "</time> · " + h(change) +
    [[reason, "Reason"], [evidence, "Evidence"], [assumption, "Assumption"], [withdrawn, "Withdrawn"]]
      .filter(([value]) => value).map(([value, label]) => "<br><strong>" + label + "</strong> · " + h(value)).join("")));
  const demo = entry.demo === "cube-projection" ? '<details data-garden-demo><summary>Try a cube projection</summary><p>Turning the cube changes how its edges overlap. The nearer vertices appear larger because of perspective.</p><div data-garden-rotate hidden><label for="garden-angle">Cube rotation</label><input id="garden-angle" type="range" min="0" max="360" value="35"><canvas aria-hidden="true" width="320" height="180"></canvas></div></details>' : "";
  return '<article class="section post garden"><div class="container prose"><p class="eyebrow">' + link("/rd/#garden", "Virtual Garden") +
    " / " + h(entry.type) + " · " + h(entry.stage) + "</p><h1>" + h(entry.title) + "</h1>" +
    '<p class="note">' + details.join(" · ") + "</p>" +
    (entry.summary ? '<p class="garden-summary">' + h(entry.summary) + "</p>" : "") +
    (entry.epistemic ? "<p><strong>Epistemic status</strong> · " + h(entry.epistemic) + "</p>" : "") +
    (entry.stage === "Retracted" ? "<p><strong>Retracted.</strong> The author no longer endorses this entry.</p>" : "") +
    article + demo + notes + section("References", references) + section("Revision history", revisions) +
    section("Related entries", list(entry.related)) +
    section("Linked from", list(all.filter((other) => other.id !== entry.id && other.edges.has(entry.id)).map(entryLink))) +
    section("AI assistance", entry.ai ? "<p>" + h(entry.ai) + "</p>" : "") +
    '<p class="garden-actions">' + link(entry.path + "entry.md", "Read as Markdown") +
    (companion ? " · " + link(discussionUrl(companion.number), "Discuss this entry") : "") + "</p></div></article>";
}

export function gardenIndex(entries) {
  if (!entries.length) return "";
  const groups = (values, expandable = false) => {
    const groups = new Map();
    for (const entry of entries) for (const value of values(entry)) {
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(entry);
    }
    return [...groups].sort(([a], [b]) => a.localeCompare(b, "en")).map(([name, items]) =>
      expandable ? "<details><summary>" + h(name) + "</summary>" + list(items.map(entryLink)) + "</details>" :
      "<h4>" + h(name) + "</h4>" + list(items.map(entryLink))).join("");
  };
  const section = (id, name, items) => items ? '<section id="' + id + '"><h3>' + name + "</h3>" + items + "</section>" : "";
  const more =
    section("start", "Start here", list(entries.filter((e) => e.startingPoint).map(entryLink))) +
    section("types", "Entry types", groups((e) => [e.type])) +
    section("questions", "Open questions", list(entries.filter((e) => e.type === "Open question").map(entryLink))) +
    section("trails", "Research trails", groups((e) => e.trails)) +
    section("library", "Reading library", list(entries.filter((e) => ["Bibliography", "Book annotation", "Literature review"].includes(e.type)).map(entryLink)));
  return section("topics", "Topics", groups((e) => e.topics, true)) +
    (more ? "<details><summary>More ways to browse</summary>" + more + "</details>" : "");
}

export function rdSearchResults(entries, posts) {
  const row = (entry, terms) => '<li data-garden-text="' + h([entry.title, entry.summary, ...terms].join(" ")) +
    '">' + entryLink(entry) + (entry.summary ? " · " + h(entry.summary) : "") + "</li>";
  return '<ul id="search-results" data-garden-results hidden>' +
    entries.map((entry) => row(entry, [entry.type, ...entry.topics, entry.publicBody])).join("") +
    posts.map((post) => row(post, [post.searchText])).join("") + "</ul>";
}

export function gardenFeed(entries, site, feedPath = "/garden/feed.xml") {
  const base = site + "/garden/";
  const stamp = (s) => s + "T00:00:00Z";
  const updated = entries.map((e) => e.revised).sort().at(-1) ?? "1970-01-01";
  return '<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><id>' + base +
    '</id><title>Virtual Garden</title><author><name>Emiliano Panday Manalo IV</name></author><updated>' + stamp(updated) +
    '</updated><link href="' + site + '/rd/#garden"/><link rel="self" href="' + site + feedPath + '"/>' +
    entries.map((e) => '<entry><id>' + site + gardenPath(e.slug) + '</id><title>' + h(e.title) + '</title><link href="' + site + e.path +
      '"/><updated>' + stamp(e.revised) + '</updated><published>' + stamp(e.created) + '</published><summary>' +
      h(e.summary || e.type) + '</summary></entry>').join("") + '</feed>\n';
}

export function gardenMarkdown(entry, entries) {
  const publicIds = new Set(entries.map((e) => e.id));
  const metadata = Object.fromEntries(["id", "slug", "title", "created", "revised", "type", "stage", "summary", "epistemic",
    "ai", "topics", "trails", "demo", "startingPoint", "references", "revisions"].filter((field) => entry[field] !== undefined && entry[field] !== "")
    .map((field) => [field, entry[field]]));
  return "---\n" + JSON.stringify({ ...metadata, visibility: "published",
    related: entry.relatedMetadata.filter(({ id }) => publicIds.has(id)) }, null, 2) + "\n---\n\n" + entry.publicBody + "\n";
}
