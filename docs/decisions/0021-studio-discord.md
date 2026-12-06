# ADR 0021: Connect Studio Discord through a public join link and channel webhook

- **Status:** accepted (2026-11-29, task 0017)
- **Deciders:** the owner
- **Related:** ADR 0010, ADR 0020, task 0017

## Context

Studio will serve both public discussion and private file sharing. The site
serves static pages and already builds a manifest from discussions after which
GitHub Actions may announce deployed articles.

## Alternatives

- **A hosted Discord app** supports slash commands and interactive responses.
  It adds a runtime, installation permissions, and an additional credential.
- **A Discord widget** embeds server activity on the site and makes an
  external request during the visit.
- **A public join link and channel webhook** use Discord's existing join
  flow and place site announcements directly in the selected text channel.

## Decision

Use an owner-editable public join link in the website's existing social list.
Start with a branded incoming webhook for #website-updates. Use share: discord
for explicit opt-in, with separate Discord enablement and delivery tracking.
Follow the existing post-deploy eligibility checks. Confirm sends by requesting
the created message and storing its ID. Keep ambiguous sends for review.

Use Discord Community mode for verification, reporting, and rules. Use a role-exclusive category or channel for Studio Files. Verify its visibility from an
ordinary member's perspective before distributing the join link. The Discord
integration has no role or channel access to that category.

## Rationale

A public join link lets website visitors join without needing the server to
qualify for Discovery. A channel webhook can send rich cards and return an
acknowledged message without a continuously hosted process. This fits a
one-way announcement workflow. Revisit a full app when the server needs
interactive commands. [Discord server setup](https://support.discord.com/hc/en-us/articles/33023827550359-Discord-Server-Setup-Guide)
[Discord channel permissions](https://support.discord.com/hc/en-us/articles/214836687-Discord-Roles-and-Permissions)
[Discord webhook API](https://docs.discord.com/developers/resources/webhook#execute-webhook)

## Consequences

- Studio can control Discord announcements independently of Buffer.
- The link can be rotated through site-text.md. An absent link hides the icon.
- The workflow needs a secret for the one Discord channel and defaults to
  preview. The website runs without Discord scripts or a bot token.

## Amendment (2026-11-29, task 0018)

Use `share: social` as the shared opt-in for all enabled destinations. Keep
`share: discord` available as a Discord-only opt-in. Retain the independently
controlled publish switches, and keep delivery state keyed by Discussion number
and channel so a label change cannot repeat a confirmed announcement.

## Amendment (2026-11-29, task 0019)

Studio members can opt into R&D Updates, Project Updates, or both. An Amodeus
bot uses Discord REST to mention the one role for the article category when
`share: social` is present. Both roles have zero permissions and remain
non-mentionable. Give the bot permission to mention roles only in
`#website-updates`. The payload allowlists one role and the publisher confirms
Discord returned it. Discord-only announcements and unconfigured deployments
keep using the incoming webhook. Both senders share the same delivery state.
[Discord permissions](https://docs.discord.com/developers/topics/permissions)
[Discord allowed mentions](https://docs.discord.com/developers/resources/message#allowed-mentions-object)

## Amendment (2026-12-05, task 0033)

Garden entries use the installed Amodeus bot for both quiet and role-tagged announcements. For a socially shared entry, the role is R&D Updates. A Garden preview does not require bot credentials. See ADR 0023.
