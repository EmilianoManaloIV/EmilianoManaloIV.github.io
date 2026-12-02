# 0029 — Publish from the Garden form on submission

Requirement R-18 and ADR 0023. The owner asked to publish Garden entries automatically through GitHub Discussions. Submitting the Garden form will apply the existing website publication label. Verify the default labels, owner-only build, withdrawal and separate announcement opt-in. Older Discussions and entries submitted outside the form keep their existing label behavior.

Deliver the template, regression check, author instructions and PR. Verify offline, fixture and live builds. No public test post or deployment.

## After the review

No blocking findings. The fixture reads the actual template label and verifies publication and separate sharing. Ready for owner review in PR #62.
