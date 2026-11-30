# 0018: Use one social sharing label

- **Status:** done
- **Requirements:** R-15, R-16
- **Decisions:** amend ADR 0021
- **Model:** main session
- **PR:** [Shared social label](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0018-one-social-label)

## Goal

Adding `share: social` to one of the owner's R&D articles or Projects write-ups
opts it into all enabled destinations after the page deploys. Discord gets the
same opt-in as LinkedIn, X, and Instagram.

## Context

On November 29, discussion #36 is the only eligible discussion with either share
label. It has both labels and accepted delivery records for all four destinations.
Recheck that inventory before requesting merge. If an older Buffer-only post
might now announce to Discord, surface it to the owner before release.

## Scope and deliverables

Treat `share: discord` as an optional Discord-only label for compatibility.
Keep independent enable switches, role and webhook checks, format selection,
and per-channel claims. Update the public documentation and owner guide.
Deliver a reviewed feature-branch PR with mocked publishing verification.

## Acceptance criteria

1. An owner-authored R&D or Projects item with only `share: social` is eligible
   for Buffer and Amodeus. A discussion with both labels produces one Discord
   candidate.
2. A discussion with only `share: discord` continues to opt in to Discord only.
   Removed labels, stale revisions, moved posts and other authors are rejected by
   the existing eligibility checks.
3. A replay of an accepted delivery creates no second announcement, including
   when the sharing labels or article revision have changed.
4. Offline, fixture and live-read suites pass. Test with mocked sends and verify
   that the live inventory contains no unexpected Discord candidates.

## After the review

Clarified that removing both sharing labels, when present, stops future sends.
The independent review replayed the accepted live state through both publishers
with mocked transports and confirmed zero sends for current and changed revisions.
