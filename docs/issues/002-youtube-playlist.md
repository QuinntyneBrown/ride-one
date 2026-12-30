# 002 — Manage a YouTube playlist during a ride

**Status:** Completed · **Type:** Slice · **Journey:** J43 · **Effort:** 3 days

## Goal

Pick a YouTube video from Sound while riding, repeat it when it ends and edit the playlist on this device.

## Requirements

- [L2-194](../specs/L2.md#l2-194-youtube-playlist)

## Design

- [Choose the sound](../detailed-designs/class-ride/choose-the-sound/README.md)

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

The second entry uses the supplied video ID uxzgYztkaB4. The radio mix parameter is not part of the saved video.

Verified on 2026-12-30 with `E2E_METAL=1 node tools/verify/verify.mjs` from `frontend/`. Formatting, lint, production build, 964 unit tests and 516 Chromium behaviour tests passed. The initial bundle remained 271.79 kB. The player fixture tested selection, repeat, pause, resume and editing without contacting YouTube. The mock checker reported zero errors.
