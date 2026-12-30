# 004 — Courses and Ibiza Sunset Strip

**Status:** Completed · **Type:** Slice · **Journey:** J44 · **Effort:** 3 days

## Goal

Browse and filter a virtual gallery. Ride Ibiza Sunset Strip for 20:00 or keep crossing the line for unlimited laps.

## Requirements

- [L2-195](../specs/L2.md#l2-195-courses)

## Design

- [Courses](../detailed-designs/courses/README.md)

## Definition of done

Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Screen states drawn in docs/mocks/ (UI)
- [x] 4. Requirements and relevant ADRs match the mocks (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing
- [x] 8. Requirement statuses, journeys and this issue's status updated
- [x] 9. Checks recorded and changes pushed

## Notes

Ride ca26fefd8, `ibiza`. Preserve 8.4 km and 159 m of climbing. Publish independently under [003](003-all-courses.md).

Verified with E2E_METAL=1 node tools/verify/verify.mjs. Formatting, lint, production build, 965 unit tests and 518 browser tests passed. Startup remained 271.79 kB.
