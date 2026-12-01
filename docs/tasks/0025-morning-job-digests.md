# 0025: Publish scheduled Studio job digests in the morning

- **Status:** done
- **Requirements:** R-17
- **Decisions:** ADR 0022
- **Model:** main session
- **PR:** [#58](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/58)

## Goal
Automatic Studio job messages arrive during Pacific mornings.

## Context
The workflow schedules 16:23 UTC. Its latest scheduled run started at 10:59 p.m. Pacific on November 30, despite the morning cron target. GitHub Actions can delay scheduled runs.

## Scope
Schedule the workflow daily at 5:00 a.m. America/Los_Angeles, including daylight saving changes. Allow scheduled Discord submissions only from 5:00 a.m. up to noon Pacific. If a scheduled run arrives outside the window, it can skip publishing and the next morning run can reconsider openings still live. Manual runs retain their existing behavior, including the UTC daily cap. The change applies to both job channels.

## Dependencies
Owner approved the morning posting policy. The owner merges the PR. GitHub Actions timezone support and the existing Node publisher.

## Deliverables
Workflow and publisher changes, boundary tests, documentation and a PR.

## Likely files
`.github/workflows/studio-jobs.yml`, `tools/studio-jobs.mjs`, `test/studio-jobs.test.mjs`, and job feed documentation.

## Acceptance criteria
1. The workflow targets 5:00 a.m. Pacific year-round.
2. Scheduled submissions may start in the morning window only. Delayed scheduled runs leave unsent jobs eligible for the next morning and never leave a pending claim merely because the window closed.
3. Manual dispatch, deduplication and the existing per-channel UTC cap still work.
4. The offline, fixture and live builds pass their test suites.

## Tests and checks to run
Use mocked scheduled and manual runs around winter and summer Pacific boundaries. Check the cutoff across a live preflight and run the full three-build chain.

## Risks and edge cases
GitHub may delay or drop scheduled runs. A skipped listing may close before the next morning.

## Documentation to update
Update the changelog, manual, architecture, requirements, ADR and README test count.

## After the review
No blocking findings. The reviewer confirmed the first channel stays recorded if noon passes between sends. If GitHub rejects the release of an unsent claim, the normal recovery process applies. The manual now explains how to recognize that case.
