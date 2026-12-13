# Measure Class Ride in Ibiza on a tablet

This optional Chrome DevTools snippet runs outside Telo Ride 1. It leaves automatic detail and the display limit in place. It does not change the ride, store rider data or make any network requests. A person runs hardware checks.

1. Open the production build on the tablet in landscape. Connect Chrome DevTools to that tab. Record the tablet model, display refresh rate, browser version and power mode. Leave CPU throttling off on the tablet.
2. Save [measure.js](measure.js) as a DevTools snippet. Append the two lines below and run it on Class Ride just after **Go!** with the course visible. The example records 60 seconds. Use 1200 for the full class when starting immediately after **Go!**. If the roll-out ends before sampling completes, take a shorter sample and record its duration. Keep the tab visible, the device in the same orientation and the ride running.
3. Save the returned values along with the device details. A pause, a lost bike or a change of screen makes the sample unsuitable for comparison. For actual presentation, capture the browser's **Performance** trace on the device and inspect **Frames** for dropped or partially presented frames, particularly at the effort gates and finish.

```js
const course = document.querySelector('canvas.course-scene[aria-label="Ibiza Sunset Strip"]');
measureIbiza(course, 60).then(result => console.log(result));
```

The snippet temporarily observes the active canvas context's WebGPU texture acquisition or WebGL 2 switch to the display framebuffer. It counts at most one sample per animation timestamp with graphics work. The hook, listener and timeout are removed on completion or failure. The sample buffer is bounded by the requested duration.

- `drawingWidths` gives the distinct drawing buffer widths in pixels as the renderer adjusts detail.
- `intervals` and `durationMs` give the observed interval count and elapsed time. `fps` is their ratio in frames per second, without rounding.
- `slowestMinute` gives the lowest average over complete one-minute windows and its minute number, counting from one.
- `p95Ms`, `longestMs` and `over20` give the 95th percentile and longest interval, and the number of intervals over 20 ms. A high average can hide missed frames.

These measurements show how often the browser starts graphics work. The device trace is needed to check how many frames actually reach the display. Keep the snippet out of the app build.
