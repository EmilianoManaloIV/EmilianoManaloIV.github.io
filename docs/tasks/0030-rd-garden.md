# 0030 — Use R&D as the Garden

Status: approved for implementation. Requirements R-02, R-15 and R-18. Amends ADRs 0005 and 0023.

## Goal

Open New discussion → R&D, write a Garden entry, and publish it to the website by starting the Discussion. R&D becomes the reader entrance to the Garden.

## Scope and design decision

Use the Garden writing fields and automatic website publication label on the native R&D form. Keep the three published R&D articles (#36, #54 and #57) at their existing article URLs, with their comments, previews and delivery history. Distinguish new Garden-form submissions from legacy R&D articles independently of the mutable publication label, so withdrawing a Garden entry cannot republish it as an article. Keep support for published Markdown and the existing Garden category and URLs for compatibility. No GitHub category deletion or move.

Expose Garden browsing from /rd/ alongside existing articles, with one top-level R&D navigation entry. Preserve Garden entry URLs, Markdown downloads, search and feed addresses. New Garden entries follow the existing Garden announcement controls; no historical reposts or new automatic social sends.

## Acceptance criteria

A fixture verifies new R&D Garden-form publication, subsequent withdrawal, website and index membership, and one canonical entry per submission. Existing R&D articles and Projects keep working. Verify opt-in delivery classification and deduplication for Discord and Buffer, rerun all three build suites, check navigation on mobile and desktop, and document the author workflow. The owner reviews and merges.

## After the review

The research index orders entries by their recorded revision date. Form entries default to their creation date. The former R&D form's opening fields remain recognized for submissions made during rollout. Regression coverage checks old and new forms, including headings quoted inside the writing.

Implementation and verification are recorded in round 50. PR #63 is for owner review and merge.
