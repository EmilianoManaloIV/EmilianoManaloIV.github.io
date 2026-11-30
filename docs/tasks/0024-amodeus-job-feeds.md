# 0024: Send Studio job digests as Amodeus

- **Status:** implementation ready for review
- **Requirements:** R-17
- **Decisions:** ADR 0022
- **Model:** main session
- **PR:** [#56](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/56)

## Goal
Both Studio job channels show the installed Amodeus bot as the sender. Replace the two existing current-openings messages once the owner has deleted them and the new sender is live.

## Context
The job workflow uses one incoming webhook per channel. The article announcer already uses the Amodeus bot token stored as `DISCORD_BOT_TOKEN` for opt-in pings. The first current-openings run confirmed one message in each job channel and saved the receipts.

## Scope
- Use the existing bot token for the live job workflow. Grant Amodeus a member-specific View Channel and Send Messages override in each of the two job channels.
- Verify the bot account by its Discord ID and verify the fixed Studio guild and channel before posting. Confirm the returned author and destination. Send without mentions.
- Preserve the schedule, role and location filters, cap, ledger compatibility and claims. Keep preview credential-free.
- After merge and confirmed deletion by the owner, reissue the current-openings edition once via a controlled operation scoped to the two original receipts. Retain their audit history and honor the daily cap. Existing article delivery and other Discord permissions are outside scope.

## Dependencies
Owner approval of the implementation and the two channel permission changes, access to the confirmed Amodeus ID, and the existing Discord bot installation and Actions secret. The owner confirmed deletion of both current digests. Replacement still requires the PR to be merged.

## Deliverables
Publisher and workflow changes, tests, updated owner instructions, and a PR. After merge, verify both replacement receipts and their sender.

## Likely files
`tools/studio-jobs.mjs`, `.github/workflows/studio-jobs.yml`, `test/studio-jobs.test.mjs` and job feed documentation.

## Acceptance criteria
1. New job digests use the installed Amodeus account in the two pinned channels, with mentions disabled.
2. Wrong identities, channels or permissions prevent a send. Ambiguous delivery stays pending. Existing receipts, daily limits and edition deduplication work across the sender change.
3. Read-only preview and all three site builds pass. The replacement runs only after deletion is confirmed and does not resend a surviving message.

## Tests and checks to run
Use mocked Discord and ledger requests to verify sender, preflight, receipts, caps and replay handling. Run all three site builds and their test suites. Verify permissions before a live send.

## Risks and edge cases
An existing receipt survives message deletion. Reissuing requires a deliberate ledger operation, scoped to the deleted messages. If either deletion or a delivery outcome is uncertain, leave that channel blocked from replay.

## Documentation to update
Update the changelog, README, architecture, requirements, usability, manual, and ADR.

## After the review
The reviewer reproduced a repeated replacement with a later withdrawn receipt. Withdrawal is now limited to the original webhook messages `1577023743870636167` and `1577023756990152848`, and the test verifies that a later receipt cannot reopen delivery. The manual now covers pending webhook sends as well as Amodeus sends.
