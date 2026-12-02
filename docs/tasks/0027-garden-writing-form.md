# 0027 — Garden writing form

**Requirement** R-18 · **Decision** ADR 0023 · **Dependency** task 0026

## Goal

Give the author a writing-first Garden Discussion form with optional topics and sources. GitHub supplies the title, creation date and stable Discussion number.

## Scope

The native Garden category form and build parser share the existing validated entry model. Authors can still use front matter for advanced metadata. Website publication and external delivery use the existing owner and label checks.

## Acceptance criteria

1. The form offers every supported type and growth stage and defaults to Research note and Seed.
2. Missing optional answers produce empty lists. A renamed Discussion keeps its address. Headings inside Writing remain part of the entry.
3. Keyed sources resolve from prose to references. Downloaded Markdown round-trips through the existing parser.
4. A fixture demonstrates rendering, indexing, export and share eligibility. Removing the publication label stops delivery. The offline, fixture and live suites pass.

## Delivery

Implementation and verification are recorded in round 47 of the CHANGELOG.

## After the review

The independent reviewer found that mixed-case HTTPS schemes could fail validation. The parser now normalizes the link scheme and keeps the original citation text. The fixture covers both.
Status: implemented and verified for owner review. PR #60.
