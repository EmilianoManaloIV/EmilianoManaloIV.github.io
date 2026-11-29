# 0014: Publish R&D photo galleries

- **Status:** done
- **Requirements:** Q-01, Q-04
- **Decisions:** ADR 0020, as amended
- **Model:** main session
- **PR:** [R&D social photo galleries](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0014-social-photo-galleries)

## Goal
Photos from an R&D article can appear together in one social post. The owner
can opt into a LinkedIn photo post with `share: linkedin-gallery` alongside
`share: social`.

## Scope and acceptance criteria
Publish up to four X photos and up to 20 Instagram JPEGs per post, in article
order. LinkedIn keeps its default card and can publish up to 20 photos when
the gallery label is present. Skip duplicates, unsupported images, and
unavailable files. Preserve alt text, existing platform links, and the
per-channel anti-duplicate state.

Preview channel format and attachments. Test media limits, fallbacks, legacy
manifest input, live label changes, and repeat runs with mocked Buffer
submissions. Run all three build suites and deliver a pull request and sample
previews. Public testing requires separate approval.

## After the review
Build pagination now finds the gallery label even if it comes after the
social label. LinkedIn gallery drift leaves its claim reusable, and the
other channels can proceed. Tests check a mocked live build and both
directions of gallery label changes, including replay.
