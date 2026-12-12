# ADR 0023 — Build a portable Virtual Garden

- **Status:** accepted (task 0026)
- **Deciders:** site owner and main session

## Context

The website already publishes GitHub Discussions through a dependency-free Node build. The Garden needs durable paths and portable authoring. Maggie Appleton's [Digital Garden Ethos](https://maggieappleton.com/garden-history) and [epistemic disclosure](https://maggieappleton.com/epistemic-disclosure) inform the separate maturity and confidence fields. [IndieWeb ownership](https://indieweb.org/own-your-data) informs the Markdown export. The layout follows existing site tokens and [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Alternatives

A Discussions-only garden would depend on GitHub for primary content. A framework or a runtime content service would introduce new operational and client dependencies.

## Decision

Build static pages from an explicit repository publication folder and owner-authored Garden Discussions. Use the same JSON front matter and constrained Markdown in both. Build navigation, backlinks and exports from the resulting public set. Keep stable identities independent of the Discussion number and bind a social handoff to the published revision. Use Amodeus in the existing announcement channel with the existing R&D Updates role for social sharing when configured (task 0033). Discord-only sharing remains quiet. Garden sends require a dedicated rollout switch.

## Consequences

The site remains portable. Authors keep private drafts outside the public repository and public Discussions. Markdown has a documented subset. The publishing switch is separate from publication to the website.

## Garden Discussion form (task 0027)

Accept GitHub’s category form Markdown alongside existing JSON front matter. The form captures editorial choices and the build derives the title, creation date and stable number-based identity. Publication and external sharing remain separate label decisions. A browser-side editor would require a second authoring surface. See [GitHub Discussion form syntax](https://docs.github.com/en/discussions/managing-discussions-for-your-community/syntax-for-discussion-category-forms).

## Garden form publication default (task 0029)

Submitting the Garden form requests website publication. The template applies the existing publication label using [GitHub’s discussion form labels](https://docs.github.com/en/discussions/managing-discussions-for-your-community/syntax-for-discussion-category-forms). Removing the label still withdraws a Discussion-sourced entry. Sharing requires its own opt-in. This uses the existing build and avoids a backfill of older Discussions.

## Accepted amendment — R&D as the Garden (task 0030)

Use the existing R&D category as the primary authoring entry point and /rd/ as the reader entrance. Keep Garden addresses stable and preserve existing R&D articles. Identify Garden-form submissions independently of the publication label so withdrawal and announcement opt-in continue to work.

The creation timestamp uses a UTC boundary of December 3, 2026. All three published R&D articles predate that boundary. Publication labels remain removable without changing which renderer owns a Discussion.

An R&D submission using the former article form’s opening field keeps the article renderer even across the rollout. This protects authors who opened the old form before deployment. A Garden form begins with its own fields. Editing the writing inside those fields keeps the Garden identity.

## R&D discovery (task 0031)

Render Garden indexes and combined local search on R&D. The previous directory and search addresses redirect to the corresponding R&D sections. Preserve article, feed and Markdown URLs. Search progressively enhances native links with a labeled input and a result count.

## Retire the former Discussion category (task 0032)

R&D is the sole Discussion source for Garden entries and announcement companions. The original category is absent on GitHub and no Discussions use it. Its duplicate template and category-specific fallback can be removed. Published Markdown files and their permanent URLs continue through the same renderer.

## Amendment (task 0034)

Unify the R&D listing without converting historical Discussions. Preserve article URLs, original formatting, comments and sharing records. Use a recorded Garden revision or the original publication date for ordering. Only show a comment count when a verified discussion exists.

## Amendment (task 0035)

Garden cards prefer the authored summary, then a short excerpt from the first prose paragraph in the Abstract section, then the first prose paragraph of the entry. Excerpts are listing text only. Authored metadata, downloads and announcement content retain their existing meaning.

## Amendment (task 0036)

At the existing desktop breakpoint the R&D directory separates the article list from discovery controls. Topic names expand into links and keyboard search operates on the same combined article set. Long-form pages retain their prose measure.

## R&D permalinks (task 0037)

A verified R&D Discussion supplies the number and title words for the canonical address. A file-only entry uses its stable slug under R&D. The historical article slug algorithm still owns older article addresses. The numeric shortcut follows retitles. The previous 60-character spelling also redirects when it differs from the new full title.

The former Garden URL serves the complete article with its original fragment IDs and local attachments. Its canonical link points at R&D, and discovery lists only the R&D URL. Readers find the feed at `/rd/feed.xml`. Existing subscriptions to `/garden/feed.xml` receive the same entries. Both endpoints preserve the original feed and entry IDs and identify their own URL with the Atom self link. The announcement pipeline uses the verified R&D URL for the live revision check and retains the Garden ID as its delivery key. These choices follow the existing static publication model in ADR 0005 and the persistent identity of an Atom entry in [RFC 4287, section 4.2.6](https://www.rfc-editor.org/rfc/rfc4287#section-4.2.6).

## Editorial block labels (task 0041)

Match supported editorial block names without regard to capitalization. Accept the two-word spelling Post Script for Postscript. Resolve the standard label before rendering so sidebar layout and accessible names are consistent, while Markdown export retains the authored delimiter.
