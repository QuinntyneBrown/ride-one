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

The seated and standing checks each follow the crank at 16 points around a turn. At 60 rpm the top pedal travels forward, the pedal centre follows a 172.5 mm radius and both ankles stay within 8 mm of the shoe targets. A zero reading holds the pedals. See the [stroke check](../../frontend/e2e/class-ride-ibiza-stroke.spec.ts).

The final model is 2,033,122 bytes gzipped. A fresh Blender 5.3 build reproduced the shipped model and route data byte for byte. With the simulated bike on the highest step, 1,190 samples across the course peaked at 93,388 triangles and 98 draw calls. The limits are 120,000 and 140.

### Display-limited check on the final approach

These are local Chromium measurements on an Apple M5 Pro, with fourfold CPU throttling, a 1194 × 834 viewport and the lowest graphics step. The production build started at 8,260 m on the course. After 2.5 seconds of warm-up, the page counted callbacks with a new course frame for 22 seconds while the simulated bike sent 80 rpm. The browser kept its normal frame limit.

| Renderer | New frames per second | 95th percentile interval | Longest interval | Intervals over 20 ms |
|---|---:|---:|---:|---:|
| WebGPU | 59.98 | 17.6 ms | 25.0 ms | 1 |
| WebGL 2 | 59.97 | 17.7 ms | 30.9 ms | 2 |

Both samples fell just below a strict 60.00 FPS cutoff. They measure the browser submitting new course frames on a desktop GPU. Sustained display performance over a full class on a low-power tablet remains unverified.

## Each change against its predecessor

| Pass | Before | After |
|---|---|---|
| Drive-side view and forward stroke | [0:12](00-12.jpg) | [0:12](01-12.jpg) · [climb](01-366.jpg) |
| Sunset over the headland | [500 s](01-500.jpg) | [500 s](02-500.jpg) · [875 s](02-875.jpg) |
| Sky and sun reflected in damp asphalt | [1196 s](02-1196.jpg) | [1196 s](03-1196.jpg) · [12 s](03-12.jpg) |
| Feathered palms along the promenade | [500 s](03-500.jpg) | [500 s](04-500.jpg) · [875 s](04-875.jpg) |
| Open the bay to the anchored fleet | [145 s](04-145.jpg) | [145 s](05-145.jpg) · [158 s](05-158.jpg) |
| Clothe the headlands in limestone and stone pines | [145 s](05-145.jpg) | [145 s](06-145.jpg) · [500 s](06-500.jpg) |
| Open flowering arcades along the sunset strip | [20 s](06-20.jpg) | [20 s](07-20.jpg) · [1158 s](07-1158.jpg) |
| Cast palm shade across a tiled promenade | [72 s](07-72.jpg) | [72 s](08-72.jpg) · [875 s](08-875.jpg) |
| Mark all 17 efforts with illuminated music gates | [147 s](08-147.jpg) | [147 s](09-147.jpg) · [148 s](09-148.jpg) |
| Ride through a sunburst on the final straight | [1195 s](09-1195.jpg) | [1195 s](10-1195.jpg) · [1196 s](10-1196.jpg) |
