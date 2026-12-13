// Chrome DevTools snippet for a running Class Ride in Telo Ride 1. See README.md.
// Count distinct animation timestamps with graphics work on this course canvas.
// This measures the browser's render loop. Presentation requires a device trace.
async function measureIbiza(canvas, seconds = 60) {
  if (!canvas?.isConnected || document.hidden || !(seconds > 0 && seconds <= 1200)) {
    throw new Error('Use a visible course canvas and a duration up to 1200 seconds.');
  }
  const gpu = canvas.getContext('webgpu');
  const context = gpu ?? canvas.getContext('webgl2');
  const method = gpu ? 'getCurrentTexture' : 'bindFramebuffer';
  if (!context || Object.hasOwn(context, method)) {
    throw new Error('Start one measurement at a time on the active course.');
  }
  const original = context[method];
  const intervals = new Float64Array(Math.ceil(300 * seconds) + 1);
  let count = 0;
  let start;
  let last;
  let over20 = 0;
  const widths = new Set();
  let timeout;
  let hidden;
  try {
    await new Promise((resolve, reject) => {
      hidden = () => reject(new Error('The tab was hidden during the measurement.'));
      document.addEventListener('visibilitychange', hidden);
      timeout = setTimeout(() => reject(new Error('Course stopped drawing.')), seconds * 1000 + 5000);
      context[method] = function (...args) {
        const result = original.apply(this, args);
        // WebGL switches back from the shadow or bloom targets to the display.
        if (!gpu && (args[1] !== null || args[0] === context.READ_FRAMEBUFFER)) return result;
        const now = document.timeline.currentTime;
        if (now === null || now === last) return result;
        if (widths.size < 16) widths.add(canvas.width);
        if (last === undefined) start = now;
        else {
          if (count === intervals.length) {
            reject(new Error('More than 300 frames per second.'));
            return result;
          }
          const ms = now - last;
          intervals[count++] = ms;
          if (ms > 20) over20++;
        }
        last = now;
        if (last - start >= seconds * 1000) resolve();
        return result;
      };
    });
  } finally {
    delete context[method];
    clearTimeout(timeout);
    document.removeEventListener('visibilitychange', hidden);
  }
  // Compute the slowest minute after releasing the hook. Include a long frame in
  // the minute in which it started, and ignore a short final partial minute.
  let slowestMinute = null;
  let elapsed = 0;
  let first = 0;
  let minuteStart = 0;
  let minute = 1;
  for (let i = 0; i < count; i++) {
    elapsed += intervals[i];
    if (elapsed < minute * 60000) continue;
    const fps = (i + 1 - first) * 1000 / (elapsed - minuteStart);
    if (!slowestMinute || fps < slowestMinute.fps) slowestMinute = { minute, fps };
    minute++;
    first = i + 1;
    minuteStart = elapsed;
  }
  const sorted = intervals.subarray(0, count).sort();
  return {
    backend: gpu ? 'WebGPU' : 'WebGL 2',
    pixelRatio: devicePixelRatio,
    drawingWidths: [...widths],
    intervals: count,
    durationMs: last - start,
    fps: count * 1000 / (last - start),
    p95Ms: sorted[Math.ceil(count * 0.95) - 1],
    longestMs: sorted[count - 1],
    over20,
    slowestMinute,
  };
}
