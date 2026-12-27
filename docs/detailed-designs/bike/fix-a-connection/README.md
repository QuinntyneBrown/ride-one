# Fix a connection

## Overview

Telo Ride 1 sets a smart bike's resistance through the class, so a bike that will not connect ends the rider's day. Fix Connection is the second part of Connect Bike, at `/connect/fix` (ADR 0051). It walks the rider through finding out why and putting it right, one step at a time: the bike's light, freeing it from another device, restarting it, and checking this device. Every step can search again, so a rider leaves as soon as it works. It is built for a tablet on the bike and a laptop beside it.

A web page cannot see what the browser's chooser listed, or that a bike is connected to another device. The app states as fact only what it can check, and says "most likely" where it infers. The feature covers the ways in from Connect Bike, the steps, the minute the bike spends without power, another tab that has the bike, the one unfiltered chooser, and the two ends.

The following terms are used in this design:

- **chooser**: browser dialog, opened by `navigator.bluetooth.requestDevice`, in which the rider picks one nearby device
- **held bike**: bike that something else is connected to, which then advertises to no one
- **search**: opening the chooser from a step, and connecting to what is picked
- **step**: one of the four numbered parts of Fix Connection
- **view**: what the screen shows; a step can have more than one
- **outcome**: what the last search from the current view came to, when it did not connect
- **tab messaging**: `BroadcastChannel`, which carries messages between tabs of one origin in one browser

Neighbouring features own the adjacent concerns. The chooser with filters, the connection, its 15 seconds and letting go of a bike that did not answer belong to [Connect a bike](../connect-a-bike/README.md). The remembered bike and the retries of a dropped one belong to [Keep the bike connected](../keep-the-bike-connected/README.md). The alerts for a blocked browser and Bluetooth off belong to [Check bike and browser support](../check-bike-and-browser-support/README.md). Pausing a ride whose bike is gone belongs to [Wait for a lost bike](../../class-ride/wait-for-a-lost-bike/README.md).

## Description

**Contracts in the `api` library**

- **`BikeConnection.requestBike(options?)`** gains `everyDevice`, which opens the chooser with `acceptAllDevices` and the same optional services (`L2-191` AC3). `connect()` rejects with code `not-a-bike` when the device offers neither service.
- **`BikeConnection.release()`** lets go of the bike for another tab: it stops the retries and disconnects, and `ble` reads `disconnected`, so a ride pauses with its lost-bike alert. `reconnectNow()` starts the retries again. **`holds()`** says whether this tab has the bike or is after it.
- **`RememberedBikeRecord`** gains `lastConnected`, a time in milliseconds, absent in a record written before it (`L2-015` AC4).
- **`BikeTabs`** and the token `BIKE_TABS`: `holder()` resolves the bike another tab has, its name and whether it is connected, or `null` after one second of silence; `takeOver()` asks that tab to let go and resolves once it has, or after one second.

**Tab messaging in the `domain` library**

- **`BroadcastBikeTabs`** (`bluetooth/broadcast-bike-tabs.ts`) opens the channel `telo-ride.bike`. It answers `who` with the bike's name while `ble` is `connected`, `connecting` or `disconnected`, and not after it released the bike, until it has one again. A tab that only waits for its bike to advertise does not answer, and stops waiting when asked to release. It answers `release` by calling `BikeConnection.release()`. It is created with the lazy parent route, so every open tab answers. A browser without `BroadcastChannel` has no other tab. A message is untrusted: a name is cut to 64 characters and rendered as text.

**State in the `ride` application** (`ride/src/app/connect/fix/`)

- **`fix-walk.ts`** holds the walk as pure functions over one immutable `FixWalk`: the view, the light, the steps tried, whether the rider came back from the end, and the outcome. `answer()`, `show()`, `next()`, `past()`, `searched()`, `reopen()` and `heldBy()` are its moves. **`fix-words.ts`** holds each view's words, the steps' marks and the foot's buttons. The table of views and their successors is there and nowhere else.
- **`FixConnectionStore`** is provided by the page, so everything goes when the rider leaves (`L2-192` AC7). It keeps the walk and the walks before it, which **Back** restores one at a time. `look()` runs only from a click. It asks the browser whether Bluetooth is on, which takes an instant, and then opens the chooser, well inside the seconds for which the press counts. A bike that connects by itself, because it was remembered and began to advertise, ends the walk the same way. It asks `BikeTabs` once, as the screen opens; the answer opens the view `tab` only while the rider has not begun. **Use it here** gives the bike 15 seconds to come over, opens the chooser if the press still counts, and otherwise goes to step 2.
- **`BikeRest`** counts the minute without power from `MONOTONIC_TIME`. It wakes on each whole second and when a hidden tab shows again, and reads the time rather than counting wake-ups. It announces 30 and 10 seconds through `ANNOUNCER`; the view after it is announced by its heading taking the focus.
- **`fix-report.ts`** makes the lines of "What we checked" and their text. A bike whose name is not a model's reads "An Echelon bike" or "Another smart bike", because an advertised name can hold a serial number (`L2-192` AC5).
- **`fixConnectionGuard`** reads `BLUETOOTH_SUPPORT` once when the address opens and sends a blocked browser or one with Bluetooth off to Connect Bike (`L2-188` AC14). It does not watch afterwards, because step 4 asks the rider to switch Bluetooth off and on. A search with Bluetooth off says so in the foot.
- **`FixConnectionPage`** (`/connect/fix`, block `fix`) draws the header, the steps, the view and the actions, and moves the focus to the `h1` when the view changes.

**Presentation in the `components` library** (`fix-connection/`)

`FixSteps` (the four steps), `FixStep` (title, lead, content), `FixCards` (answers, a checklist or numbered steps), `FixLight`, `FixPanel`, `FixWait`, `FixKnown`, `FixEnd` with its report, `FixFound` and `FixActions` (the pinned foot). Each takes inputs and emits outputs, and each has its block of `docs/design-system/assets/components.css`. The route and all of them load with the screen; the initial bundle holds none of it.

**The walk**

| View | Step | Main button | Quiet button |
|------|------|-------------|--------------|
| `light` | 1 | four answers: Blinking to `device`, Steady and Can't tell to `free`, Off to `no-power` | |
| `no-power` | 1 | The light is on: `light` | It is still off: `still-off` |
| `tab` | 2 | Use it here: `found`, or `free` | |
| `free` | 2 | Look for my bike | Skip: `restart` |
| `restart` | 3 | It is unplugged: `waiting` | Skip: `device` |
| `waiting` | 3 | none; `ready` after 60 seconds | |
| `ready` | 3 | Look for my bike | Skip: `device` |
| `device` | 4 | Look for my bike | Skip: `show-all` |
| `show-all` | 4 | Show every device | Skip: `still-missing` |
| `found` | | Go to the class | |
| `still-missing`, `still-off` | | Start over | |

After a search without a bike, the main button is the next step ("It was not there" in `show-all`) and the quiet one looks again. A step behind the rider reads "Not tried" until they have searched from it, or unplugged the bike. Skipping the search in `ready` leaves step 3 tried, because the bike was restarted. A step opened from the end returns to the end.

**Acceptance tests**

`frontend/e2e/fix-connection.spec.ts` proves the ways in, the light, freeing the bike and finding it; `fix-connection-restart.spec.ts` the minute, on Playwright's clock; `fix-connection-this-device.spec.ts` step 4 and the unfiltered chooser; `fix-connection-ends.spec.ts` the ends and the report; `fix-connection-tabs.spec.ts` two tabs of one browser context; and `fix-connection-fits.spec.ts` the layout at each size (`L2-188` AC9 to AC12). The walk, the report, the minute and the tabs have unit tests beside them.

## Requirements

The feature realizes the following level-2 (L2) requirements, written out in [`docs/specs/L2.md`](../../../specs/L2.md).

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-187` | `L1-003` | Connect Bike offers help when the bike is not in the list or was not picked. (Its 15-second limit is designed in [Connect a bike](../connect-a-bike/README.md).) |
| `L2-188` | `L1-003` | Fix Connection's steps, their order, a search from each, and the layout. |
| `L2-189` | `L1-003` | A held bike: what is inferred, what to close, and another tab that has it. |
| `L2-190` | `L1-003` | Restarting the bike, with the minute counted from the clock. |
| `L2-191` | `L1-003` | This device: what to check, what the app knows, and the unfiltered chooser. |
| `L2-192` | `L1-003`, `L1-021` | The bike found, the bike still missing, no power, and the report. |

## Diagrams

### System context

The rider fixes the link between Telo Ride 1 and the bike. Another device may hold the bike, which Telo Ride 1 cannot see.

![C4 system context for fixing a connection](diagrams/c4-context.png)

### Containers

Two tabs of the app in one browser find each other by tab messaging. The time of the last connection is kept in browser storage.

![C4 container view for fixing a connection](diagrams/c4-container.png)

### Components

The page renders the store's walk. The store calls the bike connection, the other tabs, the support check, the remembered bike and the clipboard through their tokens.

![C4 component view for fixing a connection](diagrams/c4-component.png)

### Class structure

`FixConnectionStore` holds one `FixWalk` and a `BikeRest`. `BroadcastBikeTabs` realizes `BikeTabs` over a `BikeConnection`.

![Class diagram for fixing a connection](diagrams/class-structure.png)

### Behaviour: search from a step

The press opens the chooser. A picked bike connects within 15 seconds or is let go of; an empty search makes the next step the main button.

![Sequence diagram for searching from a step](diagrams/sequence-search-from-a-step.png)

### Behaviour: take the bike from another tab

Fix Connection asks the other tabs as it opens. When one has the bike, **Use it here** has it let go, and this tab connects.

![Sequence diagram for taking the bike from another tab](diagrams/sequence-take-the-bike-from-another-tab.png)

## Open questions

1. The light's meanings, the 60 seconds and Echelon's updates are open questions 50, 51 and 53 of `docs/specs/L2.md`. They need a real bike.
2. A tab left open on another device still retries a dropped bike every 3 seconds (open question 52).
