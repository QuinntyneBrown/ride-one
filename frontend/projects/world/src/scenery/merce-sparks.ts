import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
} from 'three/webgpu';

/** Curved three-segment spark trails in one draw. Every endpoint follows the race clock. */
export class MerceSparks {
  private readonly count = 584;
  private readonly geometry = new BufferGeometry();
  private readonly positions = new Float32BufferAttribute(new Float32Array(this.count * 18), 3);
  private readonly paint = new LineBasicMaterial({
    vertexColors: true,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  readonly mesh = new LineSegments(this.geometry, this.paint);

  // Keep azimuth independent of speed. Using the same sequence in both
  // directions puts the correfoc on one rising spiral.
  private readonly directions = new Float32Array(this.count * 3);
  constructor(private readonly aerial: boolean) {
    const colours: number[] = [];
    for (let i = 0; i < this.count; i++) {
      const group = i % 5;
      const tint = aerial
        ? [
            [1, 0.094, 0.23],
            [0.19, 0.66, 1],
            [1, 0.706, 0.196],
            [0.06, 1, 0.473],
            [1, 0.22, 0.681],
          ][group]!
        : [1, 0.45 + 0.077 * (i % 7), 0.09 + 0.094 * (i % 5)];
      const az = i * 2.3999632;
      const y = 2 * (((i * 89) % 593) / 593) - 1;
      const h = Math.sqrt(1 - y * y);
      this.directions.set([h * Math.cos(az), y, h * Math.sin(az)], 3 * i);
      for (const q of [1.32, 0.84, 0.84, 0.42, 0.42, 0.044]) {
        colours.push(q * tint[0]!, q * tint[1]!, q * tint[2]!);
      }
    }
    this.geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.geometry.setAttribute('position', this.positions);
    this.mesh.frustumCulled = false;
  }

  at(time: number) {
    let visibleRadius = 0;
    for (let i = 0; i < this.count; i++) {
      const x = this.directions[i * 3]!,
        y = this.directions[i * 3 + 1]!,
        z = this.directions[i * 3 + 2]!;
      const group = i % 5;
      const clock = this.aerial
        ? time * 0.302 + 0.337 + group * 0.371
        : time * (0.79 + 0.104 * y) + ((i * 47) % 587) / 587;
      const age = clock % 1;
      const radius = this.aerial ? (group === 2 ? 26 : 17.78) * (1 + 0.062 * x * y) : 4.19;
      const cx = this.aerial ? (group - 2) * 21.16 : 0,
        cy = this.aerial ? 53 + (group % 2) * 8.75 : 0;
      let px = 0,
        py = 0,
        pz = 0;
      for (let j = 0; j <= 3; j++) {
        const t = Math.max(0, age - j * (this.aerial ? 0.064 : 0.021));
        const d = radius * (this.aerial ? Math.sin(1.58 * t) : t);
        const dx = cx + x * d,
          dy = cy + (this.aerial ? y * d - 8 * t * t : t * (7.65 + 3.46 * y - 7.67 * t)),
          dz = this.aerial ? z * d - 95 : z * d + 3.68 * t;
        if (i === 0 && j === 0) visibleRadius = this.aerial ? d : t;
        if (j > 0) {
          const start = i * 6 + (j - 1) * 2;
          this.positions.setXYZ(start, px, py, pz);
          this.positions.setXYZ(start + 1, dx, dy, dz);
        }
        px = dx;
        py = dy;
        pz = dz;
      }
    }
    this.positions.needsUpdate = true;
    return visibleRadius;
  }
  dispose() {
    this.geometry.dispose();
    this.paint.dispose();
  }
}
