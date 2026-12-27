# 0051. When the bike will not connect, Connect Bike walks the rider through fixing it

- **Status:** Accepted
- **Date:** 2026-12-27
- **Amends:** [0040](0040-four-screens-and-no-menus.md) (Connect Bike gains a second part, Fix Connection; there is still no menu)
- **Narrows:** L2-012 AC1 (one more chooser, unfiltered, on one step), L2-012 AC3 (a chooser closed without a pick offers help, though still no error)

## Context

The product owner's Echelon, which had connected many times, stopped appearing in the browser's
list of bikes: "No compatible devices found". Connect Bike had nothing to say about it. It names
Bluetooth off, a blocked browser and a chooser that failed to open, but a search that finds
nothing was left to the browser's own chooser, and the rider was returned to the same button.

What is known about the fault:

- **A bike in use disappears.** A Bluetooth LE device normally stops advertising while something is
  connected to it. It is then in no other device's list. That is the likeliest cause when a bike
  that is awake cannot be found. The usual holders are the Echelon app on a phone, another riding
  app, and Telo Ride 1 itself: an open tab retries the bike it had every 3 seconds (L2-017 AC1),
  so one left open on a laptop can take the bike back.
- **A web page cannot see it.** Web Bluetooth does not say what is in the chooser's list, whether
  it was empty, or that a device is connected elsewhere. A closed chooser is all the page learns.
- **What a page can know:** whether Bluetooth is on, whether the page and the browser allow it,
  when this device last connected to the bike, and, through the browser's own messaging between
  tabs of one origin, whether another tab holds it. Where `getDevices()` and
  `watchAdvertisements()` both exist, it can also hear a bike it already has permission for.
- **Restarting the bike ends whatever holds it**, but the same holder can take the bike again
  unless its Bluetooth is off.
- **Echelon's updates.** In July 2025 Echelon was widely reported to have shipped firmware that makes
  its machines sign in to its servers and shuts out other apps. The reports do not say
  whether such a bike still advertises. No step in the app can undo it.

Reading the code for this decision turned up two faults that look like the same thing to a rider:

- A bike that is picked and connects but never sends a notification leaves "Pairing…" on the
  screen for ever: `open()` waits for the first frame with no time limit.
- A connection that fails part way is closed in the app but not in the browser: `connect()` never
  calls `gatt.disconnect()`. The page itself may then hold the bike it says it could not connect.
  The screen also reads "The bike list didn't open", which is not what happened.

## Decision

- **Fix Connection is the second part of Connect Bike**, at `/connect/fix`. It is reached only
  from Connect Bike, and leads back to it or on to The Class. It serves the first of the two
  things Telo Ride 1 does, so it is worth its place.
- **It is a sequence, one step at a time**, in the order that finds the fault soonest: check the
  light, free the bike, restart the bike, check this device. What the light does picks the step
  that follows. Every step offers the search again, so a rider leaves as soon as it works.
- **It says "most likely" where it infers and speaks plainly where it knows.** That another
  device has the bike is always an inference, shown with its reasons. That another tab has it is
  a fact, and the app can then release the bike itself.
- **One step opens the chooser without filters.** It separates a bike that is not advertising
  from one our filters miss. It is the only unfiltered chooser, opened only by the rider, and
  the bike picked there is connected by the rules of L2-013 and L2-014.
- **A bike that does not answer in 15 seconds has failed.** Any failed attempt disconnects in the
  browser as well, so the app never holds a bike it is not using.
- **A report can be copied**, as text the rider reads first, and goes nowhere by itself (L1-021).
  It is not the diagnostic recording, which stays behind `?diagnose` (ADR 0048).

## Consequences

- Connect Bike's requirement grows by L2-187 to L2-192. Nothing of it is built yet.
- The advice depends on the bike's light, which the app cannot see and which may differ by model.
  "Can't tell" is always an answer.
- The tabs' messaging reaches one browser on one device. A tab on another device stays an
  inference.

## Alternatives considered

- **A static help page.** Rejected: it cannot use what the app knows, nor search from each step.
- **A "disconnect the other device" button.** Not possible: only the device that holds a
  Bluetooth LE connection, or the bike, can end it.
- **Making the unfiltered chooser the only one.** Rejected: it lists every Bluetooth device in the building,
  most of them nameless, to every new rider.
