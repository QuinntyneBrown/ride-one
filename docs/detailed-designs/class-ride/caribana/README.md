# Caribana Parade laps in Telo Ride 1

[L2-193](../../../specs/L2.md#l2-193-caribana-parade-laps) · [ADR 0053](../../../adr/0053-caribana-parade-laps.md) · [Home](../../../mocks/pages/the-class/laps.html) · [Crossing](../../../mocks/pages/class-ride/lap-complete.html) · [Result](../../../mocks/pages/class-done/laps.html)

The home store remembers the mode separately from the class presentation. The ride store selects the static plan before countdown. WorkoutEngine reads active milliseconds modulo 900000. The header and profile use lap time. The renderer uses continuous travel, the source street’s 360 m recycling and a separate finish stripe every 6555 m. The bike and sound stay connected across boundaries.

```mermaid
sequenceDiagram
  RideClock->>WorkoutEngine: active time
  WorkoutEngine->>Bike: current scaled target
  RideClock->>CourseScene: continuous elapsed time
  RideClock->>RideRecorder: integrate skipped seconds across boundaries
  RideRecorder->>LapRecord: completed count and best kJ
  RideRecorder->>ClassDone: Finish with session totals
```

Accumulate power in constant space. Split delayed samples at each crossed line. Hold the clock on pause or lost connection. Stop the ticker before easing off. A storage failure leaves results visible. Dispose the scene and player on exit. Class routes, Bluetooth protocol and existing stored records remain compatible.

## Port from Ride

The source is `QuinntyneBrown/ride` at `ca26fefd8`. Copy the two GLBs in `frontend/projects/ride/public/worlds/caribana` unchanged. Use the `caribana-parade` entry of `backend/src/Telo.Ride.Infrastructure/Catalogue/maps.json` for the plan and elevation samples. No backend is needed at runtime.

The street uses the source tablet renderer, moving mas bands, road bend shader and Toronto backdrop. The course covers 6,555 m evenly in 900 active seconds. Elevation is interpolated between samples and carried forward across laps. The checkered stripe follows the same 24 m asphalt section as the tyres. The chase camera follows the bend. The home and loading image comes from the resulting Ride One scene.

## Records

`telo-ride.mode` selects Class or Laps. Class retains its previous presentation. At each crossing, `telo-ride.caribana` saves the completed count and best and last whole-kJ lap outputs. Only the summary of the current session travels to Class Done. The class record remains at `telo-ride.record`.

## Journey 44.2

Use [course details](../../../mocks/pages/courses/caribana-details.html) for Class or Laps on the same street. Class ends at 900 seconds. Share Ibiza’s 66° lens, raised horizon and eased approach. Add 1.45 m to the chase distance for the street’s bent geometry and use 14 m look-ahead. Keep the street deck, rider scale and cadence unchanged.
