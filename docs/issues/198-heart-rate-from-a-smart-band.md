# 198 — Heart rate from a smart band

**Status:** Completed · **Type:** Slice · **Journey:** J45 · **Effort:** 2 days

## Goal

The rider connects their own smart band on Class Ride and sees their heart rate beside power and cadence.

## Requirements

- [L2-196](../specs/L2.md) — Heart rate from a smart band
- [L2-089](../specs/L2.md) — AC5, the bike panel is one row of five

## Design

- [Detailed design](../detailed-designs/class-ride/show-heart-rate/README.md)
- [ADR 0056](../adr/0056-heart-rate-from-a-smart-band.md)

## Definition of done

Mark steps that don't apply as N/A, with the reason.

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start
- [x] 3. Screen states drawn in docs/mocks/ (UI)
- [x] 4. Requirements and relevant ADRs match the mocks (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing. The first failed for want of the tile; the whole set was then written before the code
- [x] 8. Requirement statuses, journeys and this issue's status updated
- [x] 9. Checks recorded and changes pushed

## Notes

- The owner asked for it: "ride one shall connect the Smart band just like quinntyne-run and display heart rate".
- The band is the owner's Brookstone, which speaks FitPro. The protocol and the way it is kept connected come from Quinntyne Run's `src/band/`.
- Left out: steps, speed, calories and the band's battery, which a ride does not need; heart rate straps; and heart rate on Class Done.
- **Not yet tried on the real band.** Only the owner can do that. The specs use a fake one.
- Magic Patterns was not changed: the mocks are the source of truth and add the tile.
- Checks: 977 unit tests passed. Of 529 browser tests, 517 passed in the full run, during which the computer kept going into standby. The other 12 timed out there and passed when run again, 5 as configured and 7 that draw a course on the GPU instead of in software.
