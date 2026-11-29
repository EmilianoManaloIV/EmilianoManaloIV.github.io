# 0013: Give R&D articles social link cards

- **Status:** done
- **Requirements:** Q-01, Q-04
- **Decisions:** ADR 0011 and 0020, as amended
- **Model:** main session
- **PR:** [R&D article link cards](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0013-article-link-cards)

## Goal
LinkedIn announcements open the right article from their native card.
Shared R&D URLs supply article-specific preview metadata.

## Scope
LinkedIn cards use the article title, excerpt and URL, plus the existing
eligible photo as the optional thumbnail. R&D pages independently use the
first localized author JPG or PNG that fits the shared preview size envelope.
X publishing retains its photo attachments and text rules. Instagram retains
its feed photo or cover and link-in-bio caption. No public test post is in scope.

## Acceptance criteria
Compatible images are selected in article order and inaccessible thumbnails
leave a valid LinkedIn card. Unsupported images, small images, comment photos,
and articles without photos cannot supply a page preview. R&D keeps a summary
card when there is no eligible preview. All three build suites pass. The PR
includes preview evidence from fixtures and mocked Buffer input.

## After the review
R&D excerpts now skip image-only paragraphs. The LinkedIn publisher retries
without a thumbnail only after a definitive thumbnail rejection and a fresh
eligibility check. Added coverage for unsupported formats and uncertain
submission results. An article waiting for its latest deploy remains eligible
for a later publishing run.
