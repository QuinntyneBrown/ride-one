import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
} from 'three/webgpu';
import type { Course } from './course';

/** Build a compact silhouette around the breast, with a heavy bill and a wedge-shaped tail.
 * The shoulders rotate the wing. The long outer primaries lag behind that stroke. */
function raven() {
  const points: number[] = [];
  const tint: number[] = [];
  const colour = new Color();
  type Point = readonly [number, number, number];
  function triangle(a: Point, b: Point, c: Point, tone: number) {
    points.push(...a, ...b, ...c);
    colour.setHex(tone);
    for (let i = 0; i < 3; i++) tint.push(colour.r, colour.g, colour.b);
  }
  // Eight sided rings on the axis of the bird, from the tip of the bill to the tail coverts.
  let previous: Point[] = [];
  for (const [z, y, r, h] of [
    [-0.324, 0.047, 0.002, 0.004],
    [-0.27, 0.066, 0.022, 0.019],
    [-0.231, 0.068, 0.027, 0.025],
    [-0.18, 0.074, 0.053, 0.056],
    [-0.118, 0.046, 0.048, 0.054],
    [-0.056, 0.011, 0.079, 0.074],
    [0.038, 0, 0.077, 0.067],
    [0.145, 0.003, 0.038, 0.024],
  ] as const) {
    const ring: Point[] = [];
    for (let j = 0; j < 8; j++) {
      const a = j * 0.25 * Math.PI;
      ring.push([r * Math.cos(a), y + h * Math.sin(a), z]);
    }
    if (previous.length) {
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8;
        const tone = j < 4 ? 0x212a3e : 0x0c101b;
        triangle(previous[j]!, previous[k]!, ring[k]!, tone);
        triangle(previous[j]!, ring[k]!, ring[j]!, tone);
      }
    }
    previous = ring;
  }
  for (let n = -4; n <= 4; n++) {
    const x = n * 0.018,
      reach = 0.309 - Math.abs(n) * 0.013;
    triangle([-0.032, 0.01, 0.093], [0.032, 0.01, 0.093], [x, -0.019, reach], 0x0b1422);
    triangle(
      [0, 0.01, 0.099],
      [x - 0.014, -0.017, reach - 0.008],
      [x + 0.014, -0.016, reach],
      n % 2 ? 0x151e2a : 0x0e1320,
    );
  }
  let primary = 0;
  for (const side of [-1, 1]) {
    const elbow: Point = [side * 0.272, 0.026, -0.017];
    const wrist: Point = [side * 0.426, 0.015, -0.098];
    const leading: Point = [side * 0.064, 0.026, -0.093];
    const trailing: Point = [side * 0.044, 0.009, 0.107];
    const back: Point = [side * 0.338, 0.005, 0.125];
    triangle(leading, wrist, elbow, 0x242e46);
    triangle(leading, trailing, elbow, 0x161d2d);
    triangle(elbow, trailing, back, 0x0e1626);
    triangle(wrist, elbow, back, 0x1e2942);
    for (let i = 0; i < 8; i++) {
      const x = side * (0.077 + 0.035 * i);
      triangle(
        [x, 0.012, -0.01],
        [x, 0.006, 0.123],
        [x + side * 0.077, 0.003, 0.121],
        i % 2 ? 0x111728 : 0x182333,
      );
    }
    for (let i = 0; i < 7; i++) {
      const z = i * 0.041 - 0.112;
      const reach = side * (0.625 - 0.013 * (i - 2) ** 2);
      const a: Point = [reach, 0.009, z];
      const b: Point = [reach - side * 0.012, 0.004, z + 0.022];
      if (i === 2) primary = points.length / 3 + 1;
      triangle(elbow, a, b, 0x0b0e1d);
      triangle(elbow, a, [side * 0.41, 0.014, z + 0.021], i % 2 ? 0x151d2c : 0x0b101a);
    }
  }
  const geometry = new BufferGeometry();
  const wing = new Float32BufferAttribute(points, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', wing);
  geometry.setAttribute('color', new Float32BufferAttribute(tint, 3));
  const bird = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
  return {
    bird,
    flap(seconds: number) {
      const beat = seconds * 16.8;
      const strength = Math.max(0, Math.sin(seconds * 1.56)) ** 2;
      const shoulder = 0.17 + 0.05 * Math.sin(seconds * 2) + strength * 0.74 * Math.sin(beat);
      const hand = shoulder * 0.85 + strength * 0.39 * Math.sin(beat - 0.89);
      for (let i = 0; i < wing.count; i++) {
        const x = points[i * 3]!;
        const length = Math.abs(x) - 0.066;
        if (length <= 0 || points[i * 3 + 2]! > 0.17) continue;
        const inner = Math.min(0.263, length);
        const outer = length - inner;
        wing.setXY(
          i,
          Math.sign(x) * (0.066 + inner * Math.cos(shoulder) + outer * Math.cos(hand)),
          points[i * 3 + 1]! + inner * Math.sin(shoulder) + outer * Math.sin(hand),
        );
      }
      wing.needsUpdate = true;
      return wing.getY(primary);
    },
  };
}

/** One clump of curved blades. Its tips bend more than its roots. */
function tussocks(course: Course, shoreline = false) {
  const points: number[] = [];
  const tones: number[] = [];
  const colour = new Color();
  for (let j = 0; j < 17; j++) {
    const phase = j * 2.39996;
    const x = 0.18 * Math.cos(phase);
    const z = 0.16 * Math.sin(phase);
    const h = 0.41 + 0.18 * Math.sin(phase * 3.16);
    points.push(
      x - 0.025,
      0,
      z,
      x + 0.025,
      0,
      z,
      x * 1.4 + 0.012,
      h * 0.67,
      z * 1.44,
      x * 1.4 - 0.012,
      h * 0.67,
      z * 1.44,
      x - 0.025,
      0,
      z,
      x * 1.4 + 0.012,
      h * 0.67,
      z * 1.44,
      x * 1.4 - 0.012,
      h * 0.67,
      z * 1.44,
      x * 1.4 + 0.012,
      h * 0.67,
      z * 1.44,
      x * 1.9,
      h,
      z * 1.88,
    );
    for (const tone of [
      0x6f5625, 0x695020, 0xad7629, 0x9e7936, 0x5c451d, 0xbe9234, 0xc4943b, 0xae8434, 0xe6c477,
    ]) {
      colour.setHex(tone);
      tones.push(colour.r, colour.g, colour.b);
    }
  }
  const geometry = new BufferGeometry();
  const blade = new Float32BufferAttribute(points, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', blade);
  geometry.setAttribute('color', new Float32BufferAttribute(tones, 3));
  const grass = new InstancedMesh(
    geometry,
    new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    shoreline ? 108 : 204,
  );
  const at = new Object3D();
  for (let i = 0; i < grass.count; i++) {
    const site = shoreline
      ? course.place(
          15142 + 0.47 * i + 0.23 * Math.sin(i),
          i % 5 === 1 ? -4.61 : 5.17 + 0.48 * Math.sin(i * 2.38),
        )
      : course.place(
          8680 + 0.78 * i + 0.12 * Math.sin(i),
          (i % 3 === 1 ? -1 : 1) * (4.46 + 0.28 * Math.sin(i * 1.6)),
        );
    at.position.set(site.x, site.y - 0.153, site.z);
    at.rotation.y = 0.51 * Math.sin(i * 1.715);
    at.scale.setScalar(1.06 + 0.39 * Math.cos(i * 0.88));
    at.updateMatrix();
    grass.setMatrixAt(i, at.matrix);
  }
  return {
    grass,
    bend(seconds: number) {
      const gust = 0.132 * Math.sin(3.4 * seconds) + 0.036 * Math.sin(6.3 * seconds);
      for (let i = 0; i < blade.count; i++) {
        const h = blade.getY(i);
        blade.setX(
          i,
          points[i * 3]! + h * h * (0.29 + gust * 3 + 0.082 * Math.sin(seconds * 4.9 + i * 0.032)),
        );
      }
      blade.needsUpdate = true;
      return blade.getX(8);
    },
  };
}

export function ridgeMotion(course: Course, root: Group) {
  const { bird, flap } = raven();
  const { grass, bend } = tussocks(course);
  const shore = tussocks(course, true);
  const site = course.place(0);
  let ravenWing: number | null = null;
  let bentGrass: number | null = null;
  let tarnReed: number | null = null;
  root.add(bird, grass, shore.grass);
  return {
    update(seconds: number, metres: number) {
      bird.visible = metres > 4960 && metres < 5250;
      shore.grass.visible = metres > 14870;
      tarnReed = shore.grass.visible ? shore.bend(seconds * 0.77) : null;
      grass.visible = metres > 8410 && metres < 8860;
      if (bird.visible) {
        const angle = (seconds * Math.PI) / 3.75;
        const turn = angle + 0.41;
        const p = course.place(5220 + 5.3 * Math.sin(turn), 5.46 - 6.7 * Math.cos(turn), site);
        bird.position.set(p.x, p.y + 4.82 + 0.49 * Math.sin(angle + 0.4), p.z);
        bird.rotation.set(
          0.056 * Math.sin(angle),
          p.heading - turn,
          -0.26 - 0.13 * Math.cos(angle),
          'YXZ',
        );
        ravenWing = flap(seconds);
      } else ravenWing = null;
      bentGrass = grass.visible ? bend(seconds) : null;
    },
    report() {
      return { ravenWing, bentGrass, tarnReed };
    },
    dispose() {
      for (const item of [bird, grass, shore.grass]) {
        item.geometry.dispose();
        item.material.dispose();
      }
      grass.dispose();
      shore.grass.dispose();
    },
  };
}
