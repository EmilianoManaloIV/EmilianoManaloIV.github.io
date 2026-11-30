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
