# ADR 0023 — Build a portable Virtual Garden

- **Status:** accepted (task 0026)
- **Deciders:** site owner and main session

## Context

The website already publishes GitHub Discussions through a dependency-free Node build. The Garden needs durable paths and portable authoring. Maggie Appleton's [Digital Garden Ethos](https://maggieappleton.com/garden-history) and [epistemic disclosure](https://maggieappleton.com/epistemic-disclosure) inform the separate maturity and confidence fields. [IndieWeb ownership](https://indieweb.org/own-your-data) informs the Markdown export. The layout follows existing site tokens and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Alternatives

A Discussions-only garden would depend on GitHub for primary content. A framework or a runtime content service would introduce new operational and client dependencies.

## Decision

Build static pages from an explicit repository publication folder and owner-authored Garden Discussions. Use the same JSON front matter and constrained Markdown in both. Build navigation, backlinks and exports from the resulting public set. Keep stable identities independent of the Discussion number and bind a social handoff to the published revision. Use Amodeus in the existing announcement channel without Garden role mentions. Garden sends require a dedicated rollout switch.

## Consequences

The site remains portable. Authors keep private drafts outside the public repository and public Discussions. Markdown has a documented subset. The publishing switch is separate from publication to the website.

## Garden Discussion form (task 0027)

Accept GitHub’s category form Markdown alongside existing JSON front matter. The form captures editorial choices and the build derives the title, creation date and stable number-based identity. Publication and external sharing remain separate label decisions. A browser-side editor would require a second authoring surface. See [GitHub Discussion form syntax](https://docs.github.com/en/discussions/managing-discussions-for-your-community/syntax-for-discussion-category-forms).

## Garden form publication default (task 0029)

Submitting the Garden form requests website publication. The template applies the existing publication label using [GitHub’s discussion form labels](https://docs.github.com/en/discussions/managing-discussions-for-your-community/syntax-for-discussion-category-forms). Removing the label still withdraws a Discussion-sourced entry. Sharing requires its own opt-in. This uses the existing build and avoids a backfill of older Discussions.
