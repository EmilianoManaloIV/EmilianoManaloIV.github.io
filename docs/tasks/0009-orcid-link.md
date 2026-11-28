# 0009 · Add ORCID to About & CV

- **Status:** in review
- **Requirements:** R-06, R-14
- **Decisions:** ADR 0010
- **Model:** main session
- **PR:** [#40](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/40)

## Goal
Show the owner's ORCID iD directly below the CV download on the About & CV page. The owner updates the résumé PDF separately.

## Acceptance criteria
The ORCID entry in `site-text.md` supplies a visible link to the record. A blank or missing entry
hides the link. The built About page retains the existing CV download, and the link fits at mobile
and desktop widths. Verify offline, fixture, and live builds, and open a PR for the owner to merge.

## After the review
The reviewer confirmed placement, optional behavior and the exact destination. ADR 0010 now documents
the optional About-only link key.
