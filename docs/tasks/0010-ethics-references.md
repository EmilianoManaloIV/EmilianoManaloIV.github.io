# 0010: Add ethics references to About

- **Status:** done
- **Requirements:** R-06, Q-04, Q-09
- **Decisions:** ADR 0010 (existing site-text convention)
- **Model:** main session
- **PR:** [Ethics references on About](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0010-ethics-references)

## Goal
Visitors can read the professional references that inform Emiliano's work across software
engineering, computing, art, and AI.

## Context and scope
About already introduces the owner's interest in ethics and explains the site's AI use.
Add “Ethics and professional practice” at `/about/#ethics`, after that disclosure.
Use the approved introduction and four annotated links in a new editable section of
`site-text.md`. Reuse the existing static prose renderer and About section styles.
Scope is limited to About and its documentation.

## Deliverables
The About section, a built-site test, owner editing instructions, and a PR based on main.

## Acceptance criteria
1. About exposes the stable anchor after the AI disclosure with the four supplied HTTPS destinations.
2. The approved copy and links come from one editable block and render without JavaScript.
3. Keyboard users can reach all four links, and the layout fits at the site's mobile and desktop breakpoints.
4. The full suite passes on the offline, fixture, and live builds within the existing budgets.

## After the review
The reviewer found that hard-coded destinations in CI would block an owner editing a URL.
The built-site test instead checks the rendered text and four distinct HTTPS links, and a
unit test exercises editing a reference. The source HTML fallback and the editing notes
were also corrected.
