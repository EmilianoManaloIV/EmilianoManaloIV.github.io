# Task 0038 — Project authoring and discovery

PR: [#73](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/73). Implementation ready for owner review. Requirements R-03 and R-13.

Approved scope: optional Project type, Topics, Skills used before Write-up; current and freeform compatibility; editorial card previews; static topic/type browsing; per-project skills on About. Document R&D and Projects publishing taxonomies and how owners can extend them. Preserve existing URLs, rich Markdown and delivery identity. Verify three builds, rendered existing content, mock publishing and keyboard/no-script usability before owner merge.

## Acceptance criteria

1. The owner can publish a write-up with all classification fields empty, or choose a type and enter several topics and skills.
2. Both card surfaces use the same excerpt. A project belongs once to each selected group. A populated skills field supplies the About counts, with label fallback for older projects.
3. Topic and type disclosures lead to projects using a keyboard with JavaScript disabled. A listing with no classified projects shows no empty controls.
4. Previously published pages retain their links, Markdown, comments and delivery identity. New classification data alone cannot authorize a social or Discord post.
5. The manual provides worked examples for both forms and explains how to add, rename, retire and verify choices.

## After the review

The parser now applies the historical field list to older submissions. The renderer accounts for removed prompts when resolving fragment links. Regression fixtures verify ordinary and GitHub-wrapped headings, including collisions with numbered names. The three build checks and breakpoints are recorded in round 57 of the changelog.

Decision: ADR 0006. The owner reviews and merges the task PR.
