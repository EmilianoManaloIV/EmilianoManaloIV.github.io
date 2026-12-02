// Native Discussion forms store their answers as Markdown; GitHub also returns the
// rendered HTML that preserves attachments and article markup (task 0028).
import { escapeHtml, extractLink, sanitize, shortSummary, summary } from "./render.mjs";

const rdFields = ["R&D summary", "Article"];
const projectFields = ["Project URL", "Project description", "Write-up"];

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
    const empty = isLaterPrompt(line) && !isLaterPrompt(lines[next]);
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

export function discussionArticle(d, project = false) {
  const fields = project ? projectFields : rdFields;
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
  const rich = sanitize(html, { article: true });
  const legacy = project && writing == null;
  const { href, body } = legacy ? extractLink(plain) : { href: null, body: plain };
  const description = writing != null && answers.at(-1);
  return {
    body, richBody: legacy ? extractLink(rich).body : rich,
    link: project && writing != null ? projectHref(answers[0]) : href,
    summary: description ? shortSummary(description) : summary(body, { skipEmpty: !project || writing != null }),
  };
}
