# 0016: Share selected Projects on social media

- **Status:** done
- **Requirements:** R-03, Q-01, Q-07
- **Decisions:** ADR 0020
- **Model:** main session
- **PR:** [Project social sharing](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0016-project-social-sharing)

## Goal
The owner can opt a Projects discussion into the existing publishing workflow
by applying `share: social`.

## Scope and acceptance criteria
Share the deployed project write-up URL on LinkedIn and X. Reuse the existing
caption and photo rules, including LinkedIn card and gallery modes. Instagram
points to Projects in the owner's bio and waits for a compatible reachable
project JPEG. Other channels can complete while Instagram waits. Accepted
announcements are deduplicated by discussion and channel.

Check author, category, labels, and the deployed revision before posting.
Verify that renamed or moved discussions cannot publish through a stale
manifest and that older R&D manifests still work. Use build fixtures, mocked
Buffer submissions, and preview mode. Public test posts require separate
approval. Deliver a dedicated pull request with example project announcements.

## After the review
Verify project JPEG availability before querying Buffer so a simultaneous outage leaves Instagram retryable. The regression test recovers on the same deployed revision and preserves both accepted channels. Limit additional label pages to sharing labels so the manifest flag cannot change which skills appear on the site.
