# 0011: Simplify the ERC strip

- **Status:** done
- **Requirements:** Q-04, Q-05, Q-09
- **Decisions:** ADR 0016 and 0017, as amended
- **Model:** main session
- **PR:** [Simplify the ERC strip](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/pulls?q=is%3Apr+head%3Atask%2F0011-responsive-erc-strip)

## Goal
Make the Values section easy to scan on small screens while retaining the
Figma detail where it has room.

## Scope
Hide the decorative ERC strip below 1280 px without a blank grid row. Keep the
original four desktop cells visible and static at 1280 px and above, hidden
from assistive technology. Preserve the Values content, colors and reveals,
the hero's decode effect, and the site's existing motion controls.

## Deliverables and acceptance criteria
The strip works as specified without JavaScript and in either theme, stays
hidden in print, and fits at desktop sizes. Check mobile and desktop
side by side, the breakpoint on both sides, and the existing test chain.
Deliver a pull request and a side-by-side preview.

## After the review
Expanded the regression to catch scoped CSS overrides and check the sibling
order that preserves Values styling and reveals. Removed the stale scheduler
comment about the strip's old decode.
