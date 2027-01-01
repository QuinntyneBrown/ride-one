# Show heart rate

## Overview

The rider connects a smart band from Class Ride and sees their heart rate in the bike panel
(`L2-196`, [ADR 0056](../../../adr/0056-heart-rate-from-a-smart-band.md)). The ride does not
depend on it.

Local terms:

- **band**: the owner's Brookstone smart band, which speaks FitPro
- **measurement**: one heart rate the band sends, in answer to one request

Neighbouring features own the adjacent concerns: the bike's own link belongs to
[connect a bike](../../bike/connect-a-bike/README.md), and the rest of the bike panel to
[ride the class](../ride-the-class/README.md) (`L2-089`).

## Description

- **`HeartRateBand`** (`api`, `band/heart-rate-band.ts`, token `HEART_RATE_BAND`): the signals
  `state` (`off`, `connecting`, `connected`, `reconnecting`, `failed`) and `bpm` (`null` when
  unknown), with `connect()` and `disconnect()`.
- **`FitProProtocol`** (`domain`, `protocol/fitpro-protocol.ts`): the identifiers, the frames the
  app may write, `allows(frame)`, and `heartRate(frame)`, which reads a measurement of 30 to 230 bpm.
- **`FitProAssembler`** (`domain`, `protocol/fitpro-assembler.ts`): joins notifications into whole
  frames by their length, holding at most 512 bytes.
- **`WebBluetoothHeartRateBand`** (`domain`, `bluetooth/`): the link to the real band.
- **`SimulatedHeartRateBand`** (`domain`, `bluetooth/`): bound with the simulated bike under
  `?simulate`.
- **`ClassHeart`** (`components`, `class-ride/class-heart`, block `class-heart`): the tile. It
  takes `state` and `bpm` and emits `connect` and `disconnect`.

`ClassRidePage` binds the tile to `HEART_RATE_BAND`. The token is provided by the lazy parent
route in `ride.routes.ts`, beside the bike connection.

### Connecting

`connect()` runs from the rider's press and opens the chooser for devices that offer the FitPro
service, are named `BROOKSTONE`, or carry maker id `0xAA01`. An attempt has 15 seconds. New ones
start a second apart until 45 seconds have passed, because the band can be found only part of the
time. Then the state is `failed`.

Each connect or disconnect starts a new session. An answer that belongs to an old session is
ignored and its link let go.

### Keeping it measuring

Once subscribed, the app writes the heart rate switch. The band answers with one measurement, so
each one is followed by the next request. A measurement with no pulse in it is asked for again on
the next second. After 30 seconds with no measurement the app sends the start-up requests once per
connection and the switch again, and `bpm` is `null`. Activity frames are acknowledged.

### Losing it

When a link that has given data drops, it is opened again at once and the state stays
`connected`. If that fails, the state is `reconnecting`, `bpm` is `null`, and attempts follow after
1, 2, 4 and 8 seconds and then every 15. `disconnect()` writes the switch off and lets the band go.

### Releasing

The ticker's subscription, the one waiting timer and the listeners live as long as the link and go
with `disconnect()`, which also runs when the injector is destroyed.
