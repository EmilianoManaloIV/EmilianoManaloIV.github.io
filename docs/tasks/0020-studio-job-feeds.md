# 0020: Add two curated Studio job feeds

- **Status:** done
- **Requirements:** R-17
- **Decisions:** ADR 0022
- **PR:** [#53](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/53)

## Goal

Show new software and technical art openings in #software-jobs and
#technical-art-jobs. Cover Los Angeles and Orange County and explicitly
U.S.-remote work. Prioritize internships, new-grad and junior roles.

## Scope and acceptance

- Read a short allowlist of public employer job boards. Start with Riot Games,
  Naughty Dog and Sony Interactive Entertainment's Greenhouse feeds.
- Select relevant jobs by title and location. One bounded daily digest per
  affected channel contains employer, role, location, and the official link.
  Preview with current results. Initial live run records existing jobs without
  posting a backlog. Stable job IDs and persisted claims prevent replays.
- Use two channel-specific Discord webhooks with a live flag off by default.
  Check the fixed Studio guild and the fixed channel ID before
  a submission. Disable mentions for all job messages.
- Keep automation independent from the Pages build and Amodeus. No new runtime
  dependencies. Preview and tests use read-only boards or mocks. Live activation
  needs the two webhook secrets.

## After the review

The publisher enforces daily quotas across manual and scheduled runs and deduplicates
Greenhouse requisitions across posting IDs. Display text cannot create unofficial
links. It rechecks a webhook after claiming and preserves any mismatched receipt.
Preview permissions are read-only. The filters cover Beverly Hills, em-dash remote
labels, and software-security roles. Prospect forms are skipped. The daily gate
uses the UTC delivery date from Discord, and a pending receipt pauses only its feed.

## Verification

Test filters, partial or empty boards, secret redaction, first-run baseline,
destination mismatch, ambiguous response and replay. Run all three site builds.
