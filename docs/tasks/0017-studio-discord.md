# 0017: Connect Studio Discord to the website

- **Status:** done for PR review
- **Requirements:** R-06, R-11, R-12, R-15, R-16, Q-01, Q-04, Q-10, Q-11
- **Decisions:** ADR 0021
- **Model:** main session
- **PR:** [#50](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pull/50)

## Goal

Visitors can join Studio from a Discord icon on the website. Studio has public
discussion and hangout channels, a private area for the owner's files, and a
channel for website announcements.

## Context

Studio already has #website-updates, #projects, #r-and-d, #guestbook, #general,
and a voice channel. The website already has editable social links and a
post-deploy announcement workflow that reads tagged GitHub Discussions.

## Scope

- Add an optional Discord invite under Links in site-text.md and a matching
  icon in the shared social rows. Use the existing keyboard and focus styles.
- Announce owner-authored R&D articles and Projects tagged share: discord
  after their Pages deploy. Preview the branded card with its title, short
  excerpt, optional image, and canonical write-up link.
- The Discord owner sets up private file storage and confirms
  regular members cannot view it before putting the public join link online.
  Enable Community with the required safety settings, rules channel and moderator updates.
  Keep the publishing integration scoped to #website-updates.
- Interactive commands, Discord-to-website publishing, and file syncing are
  outside this initial announcement integration.

## Dependencies

Owner approval of task 0017 and ADR 0021. A verified public join URL is needed
to show the icon in production. A channel webhook saved as an Actions secret
and explicit live enablement are needed to deliver announcements.

## Deliverables

A feature branch and PR for the icon, announcement preview and delivery,
tests, and instructions for managing the link and publishing from Discussions.

## Likely files

site-text.md, the shared social rows in source pages and templates,
tools/build.mjs, tools/social.mjs, the Actions workflows, and site and social
tests. Update the owner manual and ADRs 0010 and 0020 as appropriate.

## Acceptance criteria

1. An owner-supplied Discord invite displays an accessible icon consistently
   in the shared social rows. A blank invite hides it.
2. Discord selection and delivery work independently of Buffer. The workflow
   rechecks owner, category, label, and deployed revision before sending.
3. Rebuilds and reruns preserve confirmed deliveries. Ambiguous outcomes
   require review. The preview and failure reports omit the webhook secret.
4. Regular members cannot find or open Studio Files. The announcement
   integration receives access only to its destination.
5. The three build suites and site budgets pass. Check icon wrapping,
   keyboard focus, and both themes at supported viewport widths.

## Tests and checks to run

Test the link in configured, blank, and invalid states. Mock the Discord
request and verify labels, stale revisions, accepted sends, retries, and
preview behavior. Use offline, fixture, and live-read builds and independent
review. A live Discord test requires separate approval.

## Risks and edge cases

A revoked invite can be replaced or removed in site-text.md. Verify channel
permissions in Discord before distributing the link. Use Discord attachments
for reference and small files with originals stored separately.

## Documentation to update

Update the CHANGELOG, README, architecture, usability notes, and owner manual.

## After the review

Moved the webhook check immediately before submission. Recorded the channel
and message IDs for unexpected Discord confirmations. Added per-step timeouts,
selected manifest entries before validation, and rejected malformed message
IDs. Regression tests cover each finding.

The no-role Onboarding preview showed public channels and the voice lounge
and hid both #file-storage and #moderator-only. The owner supplied a verified public invite and saved the webhook secret.
The member preview confirms the announcement channel is readable and disallows
posting. The live enablement switch remains off.
