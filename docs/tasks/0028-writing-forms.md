# 0028 — Write R&D posts and projects with category forms

Approved follow-up to task 0027. Requirements R-02, R-03 and R-15. ADRs 0005 and 0006.

## Goal and scope

Use GitHub's native r-d and projects Discussion forms. R&D has an optional R&D summary followed by a required Article. Projects has an optional Project URL, optional Project description and required Write-up. Let GitHub render the writing as before. Keep legacy freeform posts, first-line project links, comments, skill and sharing labels and their existing behaviors.

## Acceptance criteria

Verify optional fields, default summaries, safe HTTPS buttons and Markdown and photos. Compare legacy and form submissions in generated listings, articles, About skills and mock sharing manifests. No form prompts in downstream content. Run three build suites and independent review. No deployment or public test Discussion.

## After the review

Regression checks protect pre-form headings, summary fields rendered by GitHub as lists, literal HTML entity notation, and prompts quoted inside summary text. Discussion numbers through #60 predate both forms. Their freeform headings remain untouched.

## Delivery

Ready for owner review in PR #61. The website has no new browser code. GitHub enables these forms after merge to the default branch.
