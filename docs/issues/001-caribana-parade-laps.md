# 001 — Caribana Parade laps

**Status:** Completed · **Type:** Slice · **Journey:** J42 · **Effort:** 3 days

## Goal

Ride any number of 15-minute laps on Toronto’s Lake Shore Boulevard. Keep the Ride One cyclist and compare complete laps separately from the class.

## Requirements

- [L2-193](../specs/L2.md#l2-193-caribana-parade-laps)

## Design

- [Caribana Parade](../detailed-designs/class-ride/caribana/README.md)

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

Port the production street and course data from Ride ca26fefd8. Keep the existing sound choices.

The home selector, repeated ride and session finish each began with a failing Playwright criterion. Verified with `E2E_METAL=1 node tools/verify/verify.mjs` from `frontend/` on 2026-12-30. Formatting, lint, production build, 962 unit tests and 513 Chromium behaviour tests passed. The connection test uses an explicit UTC clock and checks the existing other-tab fact. Compared all 19 intervals, 264 elevation samples and both GLBs with Ride. Hardware checks remain manual.
