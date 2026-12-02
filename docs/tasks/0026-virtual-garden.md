# 0026 — Virtual Garden

- **Status:** implemented, pending owner merge
- **Requirements:** R-18, Q-01–Q-03
- **Decisions:** ADR 0023
- **Model:** main session
- **PR:** [#59](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/59)

## Goal

Publish interconnected Garden entries through public Markdown or GitHub Discussions and announce selected entries through the existing publishing workflow.

## Context

The audit found no Garden source or public route. The static Node build, site chrome, social ledger and Amodeus destination are the reusable foundation.

## Scope and dependencies

Build the Garden model, editorial components and navigation first. Add discovery, feeds and optional social announcements using the same deployment handoff. Defer optional graphs and stacked reading. Live Discord permission changes and a live test require the rollout checkpoint.

## Acceptance criteria

Published entries resolve at stable paths. Unpublished entries never enter output. Relations and citations are inspectable and keyboard accessible. Authors can preview announcements without sending them, and enabling Garden delivery retains the existing one-delivery policy. Validate offline, fixture and live builds.

## Documentation

Record the authoring and maintenance workflow in the manual, and the implementation and validation in the architecture and changelog.

## After the review

Independent review found unsupported metadata in Markdown exports, unguarded links to withdrawn entries, same-name bot impersonation, replay risk during category migration, and rewritten literal code. The implementation projects documented metadata only, validates links against the public set, pins the Amodeus ID, imports legacy delivery claims, and preserves literal code. Regression tests cover these corrections.
