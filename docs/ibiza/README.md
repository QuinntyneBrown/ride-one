# Ibiza Sunset Strip · Telo Ride 1

These are frames from Class Ride in Chromium with the simulated Bluetooth fixture. Each pair uses the same clock, tablet viewport (1194 × 834), camera mode and graphics step. The rider reports 80 rpm. No offline lighting or compositing is applied.

## From the original ride to the tenth pass

The left column shows the original ride at commit `7e0c035b`. The right column shows the same ride on the final branch. Click a frame to inspect it at full size.

| Before | After |
|---|---|
| ![Original waterfront](00-12.jpg) | ![Waterfront with the drive side in view](10-12.jpg) |
| ![Original first effort](00-147.jpg) | ![The first effort, with the anchorage behind it](10-147.jpg) |
| ![Original finish](00-1195.jpg) | ![Sunburst at the finish](10-1195.jpg) |

## Pedalling and performance

The [stroke checks](../../frontend/e2e/class-ride-ibiza-stroke.spec.ts) follow the crank through 33 samples seated and 33 standing at 60 rpm. The upper pedal travels forward and a zero reading holds the stroke. On the climb the checks sample another 128 poses at 90 rpm, including the change of stance. The pedal centre follows a 172.5 mm radius. Both ankle bones must stay within 4 mm of the corresponding shoe targets.

### Pedalling on the shipped course

In a separate WebGL 2 check on the production build, the simulated bike sent 90 rpm. Each row covers 128 poses on Low and another 128 on High, sampled 32 ms apart on the controlled clock. The gap is the largest three-dimensional distance between either ankle bone and its moving shoe target. Each of the eight runs measured 90 rpm from the change of pedal angle.

| Position | Starting offset | Worst gap on Low | Worst gap on High |
|---|---:|---:|---:|
| Seated | 0 m | 1.36 mm | 1.36 mm |
| Rising through the 5–7% gradient | 2,428 m | 2.30 mm | 2.30 mm |
| Riding near a 6% gradient | 1,578 m | 2.51 mm | 2.51 mm |
| Standing | 2,460 m | 1.29 mm | 1.29 mm |

### Course budgets

The final model is 2,033,122 bytes gzipped. A fresh Blender 5.3 build reproduced the shipped model and route data byte for byte. With the simulated bike on the highest step, 1,190 samples across the course peaked at 93,388 triangles and 98 draw calls. The limits are 120,000 and 140.

### Display-limited check on the final approach

These are local Chromium measurements on an Apple M5 Pro, with fourfold CPU throttling, a 1194 × 834 viewport and the lowest graphics step. The production build started at 8,260 m on the course. After 2.5 seconds of warm-up, the page counted callbacks with a new course frame for 22 seconds while the simulated bike sent 80 rpm. The browser kept its normal frame limit.

| Renderer | New frames per second | 95th percentile interval | Longest interval | Intervals over 20 ms |
|---|---:|---:|---:|---:|
| WebGPU | 59.98 | 17.6 ms | 25.0 ms | 1 |
| WebGL 2 | 59.97 | 17.7 ms | 30.9 ms | 2 |

Both samples fell just below a strict 60.00 FPS cutoff. They measure the browser submitting new course frames on a desktop GPU. Sustained display performance over a full class on a low-power tablet remains unverified.

### Automatic detail during Class Ride

The renderer now counts distinct running animation ticks. On a 60 Hz display, a window of 90 running intervals can raise detail when all refreshes arrive, holds with one missed refresh and lowers detail with two. A pause adds no time to the window or the pedal stroke. In the WebGL 2 acceptance check, the first transition to bloom linked eight new graphics programs before the change and zero afterward.

The [tablet measurement](../../tools/ibiza-frames/README.md) observes animation timestamps with course graphics work. The production build ran in Chromium on the same M5 Pro with the simulated bike at 80 rpm, 4× CPU throttling, a 1194 × 834 touch viewport and a device pixel ratio of 2. The browser kept its frame limit and the renderer chose its own resolution. These intervals use the browser's animation timeline. The earlier final-approach check used wall time at callbacks, so the two measurements describe different parts of drawing a frame.

| Renderer | Duration | Average FPS | Slowest minute | 95th percentile | Longest interval | Intervals over 20 ms |
|---|---:|---:|---:|---:|---:|---:|
| WebGL 2 | 1 min | 60.002 | 60.002 | 16.8 ms | 16.8 ms | 0 |
| WebGPU | 20 min | 60.002 | 60.002 (minute 20) | 16.7 ms | 16.8 ms | 0 |

The [unrounded results and setup](automatic-detail.json) include 72,003 WebGPU intervals over 1,200,002.1 ms and 3,601 WebGL 2 intervals over 60,014.2 ms. Both runs reached a drawing width of 2,324 pixels. A desktop can start work at this rate even if a separate device would drop frames. A low-power tablet still needs a presentation trace.

## Each change against its predecessor

Each pair shows the same moment before and after that pull request. Open a picture to inspect it at full size.

### [1. Drive-side view and forward stroke](https://github.com/QuinntyneBrown/ride-one/pull/67)

| Before at 0:12 | After at 0:12 |
|---|---|
| ![Before pass 1](00-12.jpg) | ![Drive-side view and forward stroke](01-12.jpg) |

[Another view at 6:06](01-366.jpg)

### [2. Sunset over the headland](https://github.com/QuinntyneBrown/ride-one/pull/68)

| Before at 8:20 | After at 8:20 |
|---|---|
| ![Before pass 2](01-500.jpg) | ![Sunset over the headland](02-500.jpg) |

[Another view at 14:35](02-875.jpg)

### [3. Sky and sun reflected in damp asphalt](https://github.com/QuinntyneBrown/ride-one/pull/69)

| Before at 19:56 | After at 19:56 |
|---|---|
| ![Before pass 3](02-1196.jpg) | ![Sky and sun reflected in damp asphalt](03-1196.jpg) |

[Another view at 0:12](03-12.jpg)

### [4. Feathered palms along the promenade](https://github.com/QuinntyneBrown/ride-one/pull/70)

| Before at 8:20 | After at 8:20 |
|---|---|
| ![Before pass 4](03-500.jpg) | ![Feathered palms along the promenade](04-500.jpg) |

[Another view at 14:35](04-875.jpg)

### [5. Open the bay to the anchored fleet](https://github.com/QuinntyneBrown/ride-one/pull/71)

| Before at 2:25 | After at 2:25 |
|---|---|
| ![Before pass 5](04-145.jpg) | ![Open the bay to the anchored fleet](05-145.jpg) |

[Another view at 2:38](05-158.jpg)

### [6. Clothe the headlands in limestone and stone pines](https://github.com/QuinntyneBrown/ride-one/pull/72)

| Before at 2:25 | After at 2:25 |
|---|---|
| ![Before pass 6](05-145.jpg) | ![Clothe the headlands in limestone and stone pines](06-145.jpg) |

[Another view at 8:20](06-500.jpg)

### [7. Open flowering arcades along the sunset strip](https://github.com/QuinntyneBrown/ride-one/pull/73)

| Before at 0:20 | After at 0:20 |
|---|---|
| ![Before pass 7](06-20.jpg) | ![Open flowering arcades along the sunset strip](07-20.jpg) |

[Another view at 19:18](07-1158.jpg)

### [8. Cast palm shade across a tiled promenade](https://github.com/QuinntyneBrown/ride-one/pull/74)

| Before at 1:12 | After at 1:12 |
|---|---|
| ![Before pass 8](07-72.jpg) | ![Cast palm shade across a tiled promenade](08-72.jpg) |

[Another view at 14:35](08-875.jpg)

### [9. Mark all 17 efforts with illuminated music gates](https://github.com/QuinntyneBrown/ride-one/pull/75)

| Before at 2:27 | After at 2:27 |
|---|---|
| ![Before pass 9](08-147.jpg) | ![Mark all 17 efforts with illuminated music gates](09-147.jpg) |

[Another view at 2:28](09-148.jpg)

### [10. Ride through a sunburst on the final straight](https://github.com/QuinntyneBrown/ride-one/pull/76)

| Before at 19:55 | After at 19:55 |
|---|---|
| ![Before pass 10](09-1195.jpg) | ![Ride through a sunburst on the final straight](10-1195.jpg) |

[Another view at 19:56](10-1196.jpg)
