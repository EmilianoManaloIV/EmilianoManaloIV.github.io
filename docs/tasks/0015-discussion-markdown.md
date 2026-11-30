# 0015: Preserve Markdown in R&D and Projects

- **Status:** done
- **Requirements:** Q-01, Q-04, Q-06, Q-07, Q-09
- **Decisions:** ADR 0005, as amended
- **Model:** main session
- **PR:** [Discussion Markdown](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0015-discussion-markdown)

## Goal
Keep GitHub Discussion formatting readable and navigable in owner-authored
R&D and project write-ups.

## Scope and acceptance criteria
Preserve selectable code, recognized syntax tokens, checklist states, tables,
alert labels, local heading links, and footnote links. Keep the page narrow
enough to reflow on a phone by containing wide code and tables in their own
keyboard-accessible scroll areas. Reuse existing attachment and sanitization
rules. The enhancements apply only to the owner's article and project body.

Use GitHub-rendered fixtures for both article types, malformed input tests,
mobile and desktop browser checks without JavaScript, the three build suites,
and a PR with previews.

## After the review
Heading targets preserve spacing, inline text boundaries, and numeric
collisions. Footnote keys accept punctuation and normalize case while page
IDs remain generated. Added regression cases for GitHub's markup.
