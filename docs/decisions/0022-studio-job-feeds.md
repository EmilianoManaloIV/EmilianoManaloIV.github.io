# ADR 0022: Run curated Studio job digests in Actions

- **Status:** accepted (2026-11-29, task 0020)
- **Deciders:** the owner
- **Related:** task 0020, ADR 0021

## Context

Studio needs relevant openings for software and technical art careers.
The site is static and already uses GitHub Actions and channel-scoped webhooks.

## Alternatives

- Third-party bots offer wider search and create a separate permission and service dependency.
- A hosted custom bot can respond to queries and needs a runtime.
- One scheduled publisher can read curated employer boards and post two digests.

## Decision

Use one scheduled Actions publisher in preview mode by default. Read public
Greenhouse board data and link to each official application page. Route software
and technical art jobs to separate Studio channels with channel-scoped webhooks.
Track Greenhouse internal job IDs and persisted claims across runs. Enforce one
digest per channel per UTC day. Preview uses read-only repository permissions. Seed existing jobs before
live delivery so the first run avoids a backlog.

## Rationale

Official boards provide public listings and links without app-level Discord
permissions or paid search. Curated coverage is intentionally bounded to selected
employers. [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html)
[Discord webhook API](https://docs.discord.com/developers/resources/webhook#execute-webhook)

## Consequences

Add or remove boards in source control. An owner can preview before enabling
delivery. An uncertain delivery remains pending for manual reconciliation.

## Amendment (2026-11-30, task 0023)

Add the official [Scopely](https://job-boards.greenhouse.io/scopely),
[Crystal Dynamics](https://job-boards.greenhouse.io/crystaldynamics/) and
[Absurd Ventures](https://job-boards.greenhouse.io/absurdventures) boards.
Include technical game design, VFX, pipeline engineering and data science
roles within LA/OC and explicitly U.S. remote listings.

Add a manual current-openings edition to give each channel a sample of jobs
already open. Its claims share the existing ledger, per-channel daily cap
and duplicate protection. A completed edition cannot repeat for that
channel. An ambiguous submission uses the existing pending-claim recovery.
Require every board to respond before a live current-openings dispatch can
claim an edition. Scheduled runs still baseline newly added boards and
deliver newly listed positions.

## Amendment (task 0024)

Use the installed Amodeus bot to send both job digests over the Discord
message API. Reuse the existing Actions bot secret and grant View Channel
and Send Messages to the bot in the two job channels. Preview stays
credential-free. Confirm the bot identity, guild and destination before
posting and the returned author and channel before recording delivery.

The existing ledger, caps and scheduling rules apply across the cutover.
A one-time replacement after the owner deletes the two webhook messages
requires an explicit repair of only those receipts and retains their
audit history. [Discord message API](https://docs.discord.com/developers/resources/message#create-message)
[Discord channel permissions](https://docs.discord.com/developers/topics/permissions#permission-overwrites)

## Amendment (2026-12-01, task 0025)

Schedule job digests at 5:00 a.m. America/Los_Angeles. GitHub Actions uses
an IANA time zone and can delay scheduled runs. The publisher limits
scheduled sends to 5:00 a.m. through 11:59 a.m. Pacific, so a late run
does not post that evening. Manual dispatch and the per-UTC-day
delivery cap keep their current behavior. [GitHub Actions schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
