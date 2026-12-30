# 197 — Load selected scenery from Azure Blob Storage

**Status:** Completed · **Type:** Task · **Journey:** J44 · **Effort:** 1 day

## Goal

Keep every released course available without downloading other courses or exceeding the static site quota.

## Requirements

- [L2-195](../specs/L2.md) — AC4 and AC6

## Design

- [Detailed design](../detailed-designs/courses/README.md)

## Definition of done

Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. N/A (same journey and screen states) · Journeys updated at start
- [x] 3. N/A (same journey and screen states) · Screen states drawn in docs/mocks/ (UI)
- [x] 4. Requirements and relevant ADRs match the mocks (UI)
- [x] 5. N/A (same journey and screen states) · Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing
- [x] 8. Requirement statuses, journeys and this issue's status updated
- [x] 9. Checks recorded and changes pushed

## Notes

Infrastructure for epic 003. Reuse the existing loaded and unavailable states. No visual changes or additional journey effort.

Both delivery and outage cases failed before wiring the published path and passed afterwards. Full verifier passed (965 unit and 523 browser tests). A disposable deployment build kept local previews and all 26 uploaded files matched the originals.
