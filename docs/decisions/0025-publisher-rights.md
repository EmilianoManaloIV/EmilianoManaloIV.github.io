# ADR 0025 — Static declarations of publisher rights

Status: accepted for implementation. Task 0042. The owner requested that works stay searchable and that anyone seeking to train on them request permission by email.

## Context and decision

The site publishes original work alongside comments and independently licensed assets. Apply a consistent rights notice and machine-readable declarations for original content at build time. Permit ordinary search and reserve generative input, indexing and training subject to permission and applicable rights. Keep separate licenses and third-party ownership explicit. Maintain the feed, social cards and ordinary search accessibility. The publisher can express a preference on this origin; external copies and crawler compliance are separate questions.

## Alternatives and consequences

A blanket disallow or noindex would impair discovery. Named crawler rules alone cannot express usage preferences to unknown agents. Multiple declarations require consistency tests. Origin-level blocking requires control of the network edge and a separate deployment decision. Embedded file declarations require ownership verification, format-specific tools, and signing credentials where applicable.

## Scope

The scope of the RSL and TDMRep files follows the published resources. Visitor-only attachments and OFL fonts retain their own rights. The RSL usage restrictions enumerate AI uses. A positive list containing only search would also restrict ordinary feed readers and social previews. The policy links to the existing contact address and the browser shows the same route to request permission.

The owner's data-broker reservation is expressed in the visible terms and DCMI rights statement. The RSL terms URL identifies the same policy. Training-specific tokens do not describe all commercial brokerage.

## References

[IPTC v2 announcement](https://iptc.org/news/iptc-publishes-v2-0-of-ai-opt-out-guidlines/), [TDMRep](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/), [RSL](https://rslstandard.org/rsl), [Content Signals](https://contentsignals.org/), [GitHub Pages artifact packaging](https://github.com/actions/upload-pages-artifact/blob/v4/action.yml).
