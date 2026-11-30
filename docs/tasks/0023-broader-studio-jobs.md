# 0023: Broaden Studio job digests

- **Status:** done
- **Requirements:** R-17
- **Decisions:** ADR 0022
- **Model:** main session
- **PR:** [#55](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/55)

## Goal
Give Studio members more relevant software and technical art openings and a one-time digest of roles already open.

## Context
The three existing boards had no newly listed jobs inside the title and location filters. Some relevant current openings predate the feed's baseline.

## Scope
- Add Scopely, Crystal Dynamics and Absurd Ventures. Accept their verified location and link formats.
- Include technical game design, real-time VFX, pipeline tool engineering and data science roles. Prioritize early-career roles and retain LA/OC and explicitly U.S. remote eligibility.
- Add a manual current-openings option. Scheduled runs continue to send new openings only. Existing schedules and Discord destinations stay in place.

## Dependencies
The existing Greenhouse feeds, Discord destinations and job delivery ledger.

## Deliverables
Updated publisher and Actions workflow, tests, owner instructions and a PR.

## Likely files
`tools/studio-jobs.mjs`, `.github/workflows/studio-jobs.yml`, `test/studio-jobs.test.mjs` and job feed documentation.

## Acceptance criteria
1. The six boards use verified employer application links and only approved locations enter the feeds.
2. The optional digest sends up to five currently open jobs per channel, within the same daily cap. It requires a complete snapshot and subsequent dispatches preserve per-channel delivery and pending claims.
3. Earlier delivery records remain valid, posted IDs are deduplicated across modes, and a regular run baselines newly added boards.
4. Offline, fixture and live site builds pass their suites and size budgets. Public preview reads the six boards without posting.

## Tests and checks to run
Run publisher tests with mocked state, boards and webhooks, then run the three site builds and suites. Preview the live boards without credentials. This task has no browser layout changes.

## Risks and edge cases
Incomplete boards, ambiguous locations, conflicting writes, a full daily quota and unconfirmed Discord delivery.

## Documentation to update
Update the manual, README, architecture, requirements, usability notes, ADR and changelog.

## After the review
The reviewer reproduced a film and episodic VFX false positive. The filter now excludes explicit screen-production titles from the VFX match, with fixture coverage. The workflow queues overlapping runs so a scheduled run cannot replace a waiting manual dispatch. The manual describes the coverage limit of Greenhouse location labels.
