# 0012: Make R&D and shared site copy editable

- **Status:** done
- **Requirements:** R-06, Q-04
- **Decisions:** ADR 0010
- **Model:** main session
- **PR:** [Editable landing copy](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0012-editable-landing-copy)

## Goal
Let the owner edit R&D landing copy, Guestbook copy, the Projects empty
message and the shared footer tagline in `site-text.md`.

## Scope
Move the seven approved fields using the existing Markdown renderer. Preserve
the current copy, source fallbacks and HTML structure. Articles, project
write-ups, search previews and interface labels retain their existing sources.

## Acceptance criteria
The seven sections render in their intended locations. The R&D empty message
keeps its editable Discussions link, the explanatory copy supports multiple
paragraphs, and the tagline reaches all shared footers. Empty messages appear
only when the lists are empty. The offline, fixture and live suites pass.

## After the review
Independent review found no blockers. A separate fixture build with the
Projects empty message edited in both Markdown and source fallbacks verified
that populated lists still omit the message.
