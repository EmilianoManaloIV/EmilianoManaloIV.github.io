# Task 0042 — Express the publisher’s generative AI opt-out

Status: approved for the static-site implementation. Decision: ADR 0025. The owner wants training requests directed to their published email while keeping ordinary search available.

## Goal

The owner extended the reservation to data brokers. The footer, visible terms and HTML rights statement must direct brokers to obtain prior written permission for collecting information for profiling, enrichment, resale, licensing or onward supply. Ordinary indexing and search snippets remain available.

Express rights reservations for the owner's original material on the GitHub Pages site while allowing ordinary search, direct reading, link previews, feeds, Markdown downloads and the existing announcement workflows.

## Implementation and acceptance

1. **IPTC 1–4, reader notice and HTML.** Provide a visible shared rights notice and permanent rights section with the existing contact route. Explain that training, AI indexing and use as generative input require prior permission from the applicable rights holder. Preserve separately licensed works, quoted material, visitor contributions and uses permitted by law. Add matching DCMI rights metadata, robots preferences and TDM reservation metadata to applicable generated pages, including R&D and Projects. Preserve special directives on redirects and errors. Use noarchive, noai and noimageai; retain conventional search snippets.
2. **IPTC 5–9, machine-readable files.** Extend the generated robots.txt with a documented list of named crawlers, Content Signals, the RSL license URL and the existing sitemap. Keep ordinary search and social preview crawlers available. Publish valid TDMRep JSON at /.well-known/tdmrep.json, RSL XML at /license.xml and a trust.txt data-training declaration. Align resource scopes with known licensing exceptions, particularly the OFL font directory. Verify RSL syntax against the normative schema and TDMRep against its matching rules; check the robots group boundaries with representative user agents.
3. **Pages packaging.** The currently referenced upload-pages-artifact@v4 excludes dot-prefixed paths during archiving. Produce a Pages-compatible artifact from the public build, explicitly including the well-known reservation file. Inspect the final archive for that member and unexpected hidden files before uploading. Retain the existing Pages deployment gate and permissions.
4. **IPTC 10, network enforcement.** Document the limits of static hosting and the separate deployment decision required for an owner-controlled domain and edge firewall. An application-level browser script cannot enforce crawler access. If a firewall is later authorized, keep robots.txt readable and test search and social previews before enabling blocking.
5. **IPTC 11–13, downloadable assets.** Document how to apply PLUS Data Mining and copyright metadata to owner-cleared image/video masters, add CAWG assertions during an authorized C2PA signing workflow, and embed TDMRep XMP in owner-controlled PDFs or EPUBs. Inventory the two tracked CV PDF paths and preserve working links. Confirm ownership, available masters, existing metadata/signatures and owner authorization before rewriting any media or CV. Do not issue signatures on behalf of the owner. A site policy or sidecar is not evidence of embedded or signed metadata. Keep a record of assets checked, tagged, inapplicable or deferred.
6. **Verification.** Cover static pages, generated pages, aliases, redirects, robots directives, policy files, third-party exceptions and archive contents. Run offline, fixture and live-read tests. Check existing article URLs, feeds, QR destination, generated previews and announcement manifest against baseline. Use local previews for publishing tests. Document the public endpoint checks to run after the owner merges and deploys. Report each IPTC recommendation separately as implemented, partial, deferred or inapplicable.

## Delivery

| IPTC item | Repository implementation or operational limit |
|---|---|
| 1. Visible notice | Shared footer and About rights section with email contact. |
| 2. Rights metadata | DCMI rights statement in the built page head. |
| 3. Archive and AI preferences | Content pages declare noarchive, noai and noimageai. Ordinary index and snippet access stays enabled. |
| 4. Per-page TDMRep | Content pages declare a reservation of 1. |
| 5. Named robots | Training crawler group and a separate general search group. |
| 6. Content Signals | General group allows search and declines AI training and AI input. |
| 7. TDMRep JSON | Public policy at the well-known path, packaged into the Pages tar. |
| 8. RSL | XML licensing terms discovered through robots and the HTML head. |
| 9. Trust.txt | Public training opt-out declaration. |
| 10. Firewall | Deferred. GitHub Pages serves the current github.io origin. A custom domain or an owner-controlled network edge would require a separate infrastructure decision. |
| 11. Embedded media metadata | Author guide only. The two tracked JPEGs are portrait.jpg and rd-social.jpg. Neither contained the literal DataMining marker during inventory. The build also accepts externally sourced attachments. |
| 12. Signed media | Author guide only. No signing workflow or credential was authorized. No C2PA marker was found in the two tracked JPEGs; a byte scan is not a provenance validation. |
| 13. Embedded document metadata | Author guide only. The two CV filenames contain identical PDF bytes and pdfinfo found no metadata stream. No tracked EPUB was present. Both PDF downloads stay available. |

## After the review

Use prohibitions for the three AI activities and exact resource scopes to preserve ordinary feed readers, previews and visitor-owned attachments. Independent tests exercise both legacy and current R&D output, guestbook photos, fonts and archived policy files. The emitted RSL profile validated against its used grammar productions. Full Appendix A validation remains unconfirmed because the local validator rejected the published grammar itself. The three build counts and browser results are recorded in round 60. Production URLs can be checked after owner merge.

Status: independently reviewed and ready for owner review in PR #77.
