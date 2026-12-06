# 0033 — Notify R&D Updates for shared Garden entries

A Garden entry shared with share: social should use the existing Studio R&D Updates role. Keep share: discord quiet, preserve independent Garden rollout, installed Amodeus ID, exact role and channel checks, live recheck and per-entry deduplication. Verify previews, permitted and blocked sends with mocks. Do not resend #66, alter Discord permissions, or deploy. Depends on task 0032.

## After the review

Fixed a mixed-batch case where a Garden preview required bot credentials for a live webhook-only Project. Regression tests and the offline, fixture and live-content suites pass. Ready for owner review in the task 0033 pull request.
