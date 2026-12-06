# Task 0037 — R&D entry permalinks

**Status** Approved for implementation. Independent tests are owned by the test specialist.

**Requirements** R-02, R-15, R-16, R-18, Q-04, Q-08. **Decision** ADR 0023.

## Goal

Publish entries with a verified R&D Discussion at a numbered R&D address using the full normalized Discussion title, including Discussion #66. Use the stable slug under R&D for a file-only entry.

## Context and scope

The build currently uses the Garden slug for the page, Markdown download, localized attachments, Atom entry ID and announcement URL. The Garden ID also identifies delivery state. Separate the public reading address from the stable identity while retaining both historical sources of content. Layout, publication gates, tests and delivery operations have separate ownership.

## Acceptance criteria

1. A verified Discussion gets the number and complete normalized title. Only the filesystem component limit can shorten a new slug, at a word boundary. Historical article URLs keep their 60-character slug rule. The numeric shortcut reaches its current URL, including through the existing 404 recovery for unknown previous titles. A file without a verified Discussion uses its stable slug.
2. Old Garden HTML renders the full entry and fragment targets without JavaScript, with the new canonical and preview URL. Old downloads and localized media remain usable. R&D advertises `/rd/feed.xml` in its reader link and Atom discovery tags. Both feed endpoints preserve identical Atom IDs and entry links. The old directory and search URLs remain available.
3. R&D cards, search, relationships, feed entry links, Markdown download links and sitemap advertise canonical pages. Compatibility pages and redirects are absent from the sitemap.
4. Reject ambiguous output paths including numbered shortcut and legacy article collisions before an existing page can be overwritten.
5. Announcements require the verified companion, applicable publication and sharing labels, the current canonical page and its revision. Preserve Garden ID delivery keys, channel history and photo eligibility. Generate manifests only.

## Checks and handoff

Inspect a local fixture build and a read-only live build with #66. The test specialist owns regression coverage. The owner coordinates the separate layout work, review and publication.

## After the review

Independent review identified stale numbered links following a rename or withdrawal. Links now resolve against published identities and validated anchors in both HTML and Markdown. Re-review approved the fix. The integrated build preserved ten previous HTML addresses and 41 IDs. Both case-study Abstract links opened with JavaScript disabled. The offline, fixture and live suites passed. Ready for owner review in the task 0037 pull request.
