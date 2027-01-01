# 0056. Heart rate from a smart band

- **Status:** Accepted
- **Date:** 2027-01-01
- **Amends:** [0003](0003-estimated-power-and-no-heart-rate.md) and [0040](0040-four-screens-and-no-menus.md), which left heart rate out

## Context

The bike reports no heart rate. The owner wears a Brookstone band that speaks FitPro, already
connected by Quinntyne Run, and asked for Telo Ride 1 to connect it in the same way and show
their heart rate.

## Decision

- **Optional, and in one place.** The band is connected from a **Heart rate** tile in Class
  Ride's bike panel. There is no new screen or step, and a ride needs no band.
- **One link, beside the bike's.** `HEART_RATE_BAND` is bound with the bike connection, so a band
  connected in one ride is still there in the next. Neither link touches the other.
- **Quinntyne Run's protocol.** The chooser's filters, the FitPro frames and the list of allowed
  writes are ported from it. Only the heart rate switch, the documented start-up requests and
  acknowledgements are ever written; steps are not asked for.
- **The band's habit is hidden.** It hangs up every few seconds. A link that has given data is
  taken up again at once, and only a failure shows. A lost band is then looked for until the
  rider disconnects it or closes the app, because a ride may be under way.
- **Shown, never kept.** Heart rate is health data. It is not stored, sent, logged or recorded by
  the diagnostic recording. A screen capture taken with that recording shows the screen as it is.

## Consequences

- The browser's chooser opens each time the app is loaded; the band is not remembered.
- The ride does not use heart rate: intensity, targets and the result are unchanged.
- Other bands and heart rate straps do not connect. Each would need its own protocol.
- Only a person can check the real band; the specs use a fake one.
