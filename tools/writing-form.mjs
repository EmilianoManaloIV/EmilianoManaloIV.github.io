// Native Discussion forms store their answers as Markdown; GitHub also returns the
// rendered HTML that preserves attachments and article markup (task 0028).
import { decodeEntities, escapeHtml, extractLink, sanitize, shortSummary, skillsOf, summary } from "./render.mjs";

const rdFields = ["R&D summary", "Article"];
export const PROJECT_TYPES = ["Software tool", "Interactive artwork", "Technical experiment", "Game"];
const originalProjectFields = ["Project URL", "Project description", "Write-up"];
const projectFields = ["Project URL", "Project description", "Project type", "Topics", "Skills used", "Write-up"];
// Keep historical answers and freeform headings in the grammar available when
// submitted. Check the last pre-merge Discussion number at rollout (task 0038).
const lastBeforeProjectClassification = 73;

function formAnswers(markdown, fields) {
  const lines = (markdown ?? "").trimStart().split(/\r?\n/);
  const answers = [];
  let i = 0;
  for (const label of fields) {
    if (lines[i] !== "### " + label) {
      if (label === fields.at(-1)) return null;
      answers.push(null);
      continue;
    }
    i++;
    if (label === fields.at(-1)) return answers;
    while (lines[i] === "") i++;
    const line = lines[i] ?? "";
    let next = i + 1;
    while (lines[next] === "") next++;
    // A single-line answer may itself be the next prompt written as Markdown.
    // GitHub then renders two headings, one for the answer and one for the field.
    const laterFields = fields.slice(fields.indexOf(label) + 1);
    const isLaterPrompt = (value) => laterFields.some((field) => value === "### " + field);
    const empty = isLaterPrompt(line) && (!isLaterPrompt(lines[next]) ||
      laterFields.indexOf(line.slice(4)) < laterFields.indexOf(lines[next].slice(4)));
    answers.push(empty || line === "_No response_" ? "" : line.trim());
    if (!empty) i++;
    while (lines[i] === "") i++;
  }
}

// Remove complete GitHub field headings, including the permalink wrapper when
// present. Consume the exact ordered prefix only; headings in the writing survive.
function writingHtml(html, fields) {
  const headings = /(<div\b[^>]*class="markdown-heading"[^>]*>\s*)?<h3\b[^>]*>([^<]*)<\/h3>/gi;
  let rest = html;
  let first = true;
  for (const label of fields) {
    let heading;
    do {
      heading = headings.exec(html);
      if (!heading || (first && html.slice(0, heading.index).trim())) return null;
      first = false;
    } while (heading[2] !== escapeHtml(label));
    rest = html.slice(headings.lastIndex);
    if (heading[1]) {
      const end = /^\s*(?:<a\b[^>]*>[\s\S]*?<\/a>\s*)?<\/div>/i.exec(rest);
      if (!end) return null;
      rest = rest.slice(end[0].length);
    }
  }
  return rest;
}

function projectHref(value) {
  if (!/^https:\/\/[^\s\\]+$/i.test(value) || !URL.canParse(value)) return null;
  return escapeHtml(new URL(value).href);
}

function commaList(answer) {
  const items = new Map();
  for (const part of (answer ?? "").split(",")) {
    const label = part.trim();
    if (label && !items.has(label.toLowerCase())) items.set(label.toLowerCase(), label);
  }
  return [...items.values()];
}

// Scan balanced, sanitized article markup so nested quotations, lists and other
// non-prose blocks cannot supply either the Abstract heading or its prose (task 0038).
function projectExcerpt(html) {
  let skipped = 0, code = 0, abstractLevel = 0;
  let capture = "", text = "", prose = "", first = "";
  const excluded = /^(?:blockquote|ul|ol|pre|figure|table|details|video|sup)$/;
  for (const [token, closing, tag] of html.matchAll(/<(\/?)(\w+)\b[^>]*>|[^<]+/g)) {
    if (skipped) {
      if (closing) skipped--;
      else if (tag && !["br", "hr", "img"].includes(tag)) skipped++;
      continue;
    }
    if (!closing && (excluded.test(tag) || tag === "div" && token.includes('class="markdown-alert '))) {
      skipped = 1;
      continue;
    }
    if (!tag) {
      if (capture) {
        text += token;
        if (!code) prose += token;
      }
    } else if (tag === "code") code += closing ? -1 : 1;
    else if (tag === "br" && capture) { text += " "; prose += " "; }
    else if (tag === "p" || /^h[1-6]$/.test(tag)) {
      if (!closing) {
        capture = tag;
        text = prose = "";
      } else if (capture === tag) {
        capture = "";
        const clean = (value) => decodeEntities(value.replace(/&nbsp;/g, " ")).replace(/\s+/g, " ").trim();
        const label = clean(text);
        if (tag !== "p") {
          const level = Number(tag[1]);
          if (label.toLowerCase() === "abstract") abstractLevel = level;
          else if (level <= abstractLevel) abstractLevel = 0;
        } else if (clean(prose)) {
          if (abstractLevel) return shortSummary(label);
          first ||= label;
        }
      }
    }
  }
  return shortSummary(first);
}

export function discussionArticle(d, project = false) {
  const classified = project && d.number > lastBeforeProjectClassification;
  const fields = classified ? projectFields : project ? originalProjectFields : rdFields;
  // #60 merged before these forms existed. Preserve every earlier freeform
  // heading, including one whose text happens to match a form field.
  const answers = d.number > 60 ? formAnswers(d.body, fields) : null;
  const headings = answers && fields.flatMap((label, i) => {
    if (answers[i] === null) return [];
    const answerHeading = /^### (.+)$/.exec(answers[i] ?? "");
    return answerHeading && fields.includes(answerHeading[1]) ? [label, answerHeading[1]] : [label];
  });
  const writing = headings && writingHtml(d.bodyHTML ?? "", headings);
  const html = writing ?? d.bodyHTML;
  const plain = sanitize(html);
  const headingPrefix = project && writing != null ? d.bodyHTML.slice(0, d.bodyHTML.length - writing.length) : "";
  const rich = sanitize(html, { article: true, headingPrefix });
  const legacy = project && writing == null;
  const { href, body } = legacy ? extractLink(plain) : { href: null, body: plain };
  const description = writing != null && answers[project ? 1 : 0];
  const richBody = legacy ? extractLink(rich).body : rich;
  const formSkills = project && writing != null ? commaList(answers[4]) : [];
  return {
    body, richBody,
    ...(project && {
      type: writing != null && PROJECT_TYPES.includes(answers[2]) ? answers[2] : null,
      topics: writing != null ? commaList(answers[3]) : [],
      skills: formSkills.length ? formSkills : skillsOf(d),
    }),
    link: project && writing != null ? projectHref(answers[0]) : href,
    summary: description ? shortSummary(description) : project ? projectExcerpt(richBody) : summary(body, { skipEmpty: true }),
  };
}
