# 0019: Send opt-in Studio article notifications

- **Status:** done
- **Requirements:** R-16
- **Decisions:** ADR 0021
- **PR:** [#52](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/52)

## Goal

Amodeus pings the opt-in R&D Updates or Project Updates role the first time an
owner-authored write-up tagged `share: social` is announced in Studio.

## Scope and acceptance

- Select exactly one configured role ID by the live eligible discussion's category.
- Use Discord's REST bot sender for shared articles when role pings are enabled.
  Allow the selected role explicitly and disable general mention parsing. Keep
  both subscription roles non-mentionable by ordinary members. Scope the
  bot's mention permission to #website-updates.
- Keep Discord-only announcements and deployments with role pings disabled on
  the existing webhook. Keep the shared destination claim stable across sender
  changes. Removing the shared label makes the role ping ineligible.
- Dry run and tests show the role routing, destination and author gates, and
  zero duplicate messages and pings on replay. Live setup needs the owner's
  Amodeus Discord app token and role IDs.

## Verification

Mock Discord, test the full three-build chain, and independently review role
allowlisting and persisted delivery deduplication before a PR.

## After the review

The reviewer reproduced label removal during Discord preflight. The live check
now runs again after preflight and before the POST. The setup guide now covers
inherited permissions, and the workflow reports bot and webhook failures separately.
