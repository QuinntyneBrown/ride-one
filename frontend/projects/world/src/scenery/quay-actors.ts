import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three/webgpu';
import type { BufferGeometry } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from './world-kit';

const ink = 0x16222f,
  red = 0xd70117,
  silver = 0xa6b6c5,
  white = 0xfffefb,
  glass = 0x38546a;

/** Static pieces of a moving part share a draw and have a little baked directional shade. */
class Assembly {
  private readonly pieces: BufferGeometry[] = [];
  add(g: BufferGeometry, tint: number) {
    const n = g.getAttribute('normal'),
      c = new Color(tint);
    const rgb = new Float32BufferAttribute(new Float32Array(n.count * 3), 3);
    for (let i = 0; i < n.count; i++) {
      const light = 0.77 + 0.21 * n.getY(i) + 0.12 * n.getX(i) + 0.06 * n.getZ(i);
      rgb.setXYZ(i, c.r * light, c.g * light, c.b * light);
    }
    g.setAttribute('color', rgb);
    this.pieces.push(g);
  }
  block(x: number, y: number, z: number, w: number, h: number, l: number, tint: number, angle = 0) {
    this.add(new BoxGeometry(w, h, l).rotateX(angle).translate(x, y, z), tint);
  }
  oval(x: number, y: number, z: number, w: number, h: number, l: number, tint: number) {
    this.add(new SphereGeometry(1, 10, 7).scale(w, h, l).translate(x, y, z), tint);
  }
  mount(parent: Group | Mesh, paint: MeshBasicMaterial) {
    const mesh = new Mesh(mergeGeometries(this.pieces), paint);
    for (const piece of this.pieces) piece.dispose();
    this.pieces.length = 0;
    parent.add(mesh);
    return mesh;
  }
}

export function lettering(label: string, w: number, h: number, bg: string, fg: string) {
  const map = canvasTexture(512, 96, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = fg;
    g.font = 'bold 70px Arial';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(label, 256, 51, 474);
  });
  return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }));
}

/** Five sections on three bogies, four curbside doors and a single-arm pantograph. */
export function streetcar() {
  const root = new Group();
  const car = new Assembly();
  for (let i = -2; i <= 2; i++) {
    const z = i * 5.92;
    car.block(0, 1.65, z, 2.44, 2.82, 5.6, red);
    car.block(0, 0.211, z, 2.35, 0.097, 5.61, ink);
    car.block(0, 2.814, z, 2.48, 0.085, 5.62, red);
    car.block(0, 1.97, z, 2.47, 1.64, 5.62, white);
    car.block(0, 2.02, z, 2.5, 1.35, 5.63, ink);
    car.block(0, 3.2, z, 2.06, 0.29, 4.85, silver);
    for (const s of [-1, 1]) {
      for (let pane = -2; pane <= 2; pane++) {
        car.block(1.255 * s, 2.04, z + pane * 1.08, 0.025, 1.13, 0.98, glass);
        car.block(1.272 * s, 2.39, z + pane * 1.08, 0.02, 0.38, 0.98, 0x698598);
      }
    }
    if (i !== 0) {
      const door = z - Math.sign(i) * 1.6;
      car.block(1.28, 1.38, door, 0.032, 2.46, 1.51, ink);
      for (const s of [-1, 1]) {
        car.block(1.302, 1.39, door + s * 0.35, 0.03, 2.28, 0.64, red);
        car.block(1.324, 1.57, door + s * 0.35, 0.025, 1.81, 0.53, ink);
        car.block(1.342, 1.69, door + s * 0.35, 0.021, 1.5, 0.46, glass);
      }
      car.block(1.313, 0.19, door, 0.04, 0.084, 1.44, 0xffb611);
    }
    if (i !== 2) {
      car.block(0, 1.59, z + 2.96, 2.26, 2.82, 0.52, ink);
      for (const dz of [-0.092, 0, 0.092])
        car.block(0, 1.61, z + 2.96 + dz, 2.35, 2.76, 0.043, 0x707681);
    }
    if (i % 2 === 0) {
      car.block(0, 0.26, z, 2.18, 0.36, 3.24, ink);
      for (const side of [-1, 1])
        for (const axle of [-1, 1]) {
          car.add(
            new CylinderGeometry(0.35, 0.35, 0.14, 14)
              .rotateZ(Math.PI / 2)
              .translate(0.72 * side, 0.35, z + axle),
            ink,
          );
        }
    }
  }
  for (const s of [-1, 1]) {
    car.block(0, 1.48, s * 14.84, 2.14, 2.54, 0.48, red);
    car.block(0, 1.1, s * 15.094, 2.04, 0.23, 0.052, white);
    car.block(0, 2.04, s * 15, 2.13, 1.71, 0.38, ink, -0.19 * s);
    car.block(0, 2.02, s * 15.199, 1.93, 1.26, 0.035, glass, -0.19 * s);
    for (const side of [-1, 1]) {
      car.block(0.83 * side, 0.77, s * 15.097, 0.25, 0.12, 0.06, s === 1 ? 0xff5238 : white);
      car.block(0.87 * side, 0.56, s * 15.097, 0.18, 0.08, 0.065, 0xffb42e);
    }
  }
  car.block(-0.08, 4.11, -4.37, 0.106, 0.1, 2.83, ink, 0.6);
  for (const side of [-1, 1]) car.block(side * 0.18, 5.51, -4.3, 0.066, 0.073, 2.75, ink, -0.48);
  car.block(0, 6.09, -3.06, 1.56, 0.1, 0.11, ink);
  car.block(0.23, -0.068, 0, 3.13, 0.018, 30.26, 0x453f41);
  car.mount(root, new MeshBasicMaterial({ vertexColors: true }));
  const destination = lettering('509  HARBOURFRONT', 2.02, 0.36, '#151b24', '#ffbe36');
  destination.position.set(1.32, 2.42, 12.57);
  destination.rotation.y = Math.PI / 2;
  root.add(destination);
  const rear = lettering('509', 1.37, 0.43, '#151b24', '#ffbd32');
  rear.position.set(0, 2.36, 15.21);
  root.add(rear);
  return root;
}

export class TrailRunner {
  readonly root = new Group();
  private readonly limbs: { side: number; arm: Mesh; thigh: Mesh; shin: Mesh; shoe: Mesh }[] = [];
  constructor() {
    const body = new Assembly(),
      paint = new MeshBasicMaterial({ vertexColors: true });
    const skin = 0x965a3d,
      jersey = 0xfd662a,
      kit = 0x273048;
    // Hip at local origin. Chest and cap lean into the stride.
    body.add(
      new CylinderGeometry(0.199, 0.158, 0.464, 10)
        .scale(1, 1, 0.68)
        .rotateX(-0.13)
        .translate(0, 0.283, -0.041),
      jersey,
    );
    body.oval(0, 0.029, 0, 0.183, 0.149, 0.121, kit);
    body.oval(0, 0.48, -0.067, 0.224, 0.1, 0.122, jersey);
    body.oval(0, 0.565, -0.088, 0.063, 0.084, 0.062, skin);
    body.oval(0, 0.707, -0.115, 0.102, 0.135, 0.114, skin);
    body.oval(0, 0.768, -0.107, 0.115, 0.094, 0.123, white);
    body.oval(0, 0.749, -0.227, 0.102, 0.016, 0.094, white);
    body.oval(0, 0.694, -0.025, 0.081, 0.071, 0.055, ink);
    body.block(0, 0.388, 0.083, 0.216, 0.038, 0.022, white);
    body.mount(this.root, paint);
    for (const side of [-1, 1]) {
      body.oval(0, -0.11, 0, 0.067, 0.153, 0.073, jersey);
      body.oval(0, -0.228, 0, 0.05, 0.12, 0.05, skin);
      body.block(0, -0.273, -0.119, 0.077, 0.077, 0.254, skin, 0.25);
      body.oval(0, -0.233, -0.257, 0.052, 0.061, 0.061, skin);
      const arm = body.mount(this.root, paint);
      arm.position.set(0.214 * side, 0.471, -0.064);
      body.add(new CylinderGeometry(0.103, 0.083, 0.25, 9).translate(0, -0.098, 0), kit);
      body.add(new CylinderGeometry(0.082, 0.062, 0.259, 9).translate(0, -0.306, 0), skin);
      body.oval(0, -0.42, 0, 0.065, 0.066, 0.071, skin);
      const thigh = body.mount(this.root, paint);
      thigh.position.x = 0.099 * side;
      body.add(new CylinderGeometry(0.064, 0.033, 0.413, 9).translate(0, -0.196, 0), skin);
      body.add(new CylinderGeometry(0.046, 0.043, 0.097, 8).translate(0, -0.358, 0), white);
      const shin = body.mount(thigh, paint);
      shin.position.y = -0.42;
      body.oval(0, -0.024, -0.051, 0.054, 0.067, 0.136, 0xcaff2e);
      body.block(0, -0.075, -0.052, 0.11, 0.033, 0.245, white);
      const shoe = body.mount(shin, paint);
      shoe.position.y = -0.391;
      this.limbs.push({ side, arm, thigh, shin, shoe });
    }
  }
  update(phase: number) {
    let extension = 0;
    for (const { side, arm, thigh, shin, shoe } of this.limbs) {
      const swing = side * Math.sin(phase),
        lift = side * Math.cos(phase);
      arm.rotation.x = -0.33 - 0.65 * swing;
      thigh.rotation.x = 0.24 + 0.72 * swing;
      shin.rotation.x =
        -0.36 + 0.043 * swing - 0.95 * Math.max(0, lift) - 0.28 * Math.max(0, -swing);
      const calf = thigh.rotation.x + shin.rotation.x;
      shoe.rotation.x = -calf + 0.74 * Math.max(0, lift);
      extension = Math.max(
        extension,
        0.42 * Math.cos(thigh.rotation.x) + 0.391 * Math.cos(calf) + 0.092,
      );
    }
    this.root.position.y = Math.max(extension, 0.872 + 0.086 * Math.sin(phase) ** 2);
    return this.limbs[0]!.shin.rotation.x;
  }
}

/** Double-ended island ferry. Open upper deck, paired wheelhouses and a dark
 * flared hull with rubbing strips. Local -Z points towards the landing. */
export function islandFerry() {
  const root = new Group(),
    ship = new Assembly(),
    spray = new Assembly();
  const navy = 0x123659,
    blue = 0x1762ad,
    ring = 0xff5d0b;
  for (const [y, w, h, l, hue] of [
    [0.24, 8.08, 1.64, 34, 0x122c31],
    [0.84, 8.56, 0.24, 35.7, ink],
    [1.18, 8.41, 0.61, 34.2, white],
    [2.48, 7.16, 2.44, 30.2, white],
    [3.63, 8.4, 0.28, 33.88, white],
    [3.91, 8.51, 0.17, 33.76, blue],
    [5.93, 6.85, 0.19, 23.77, white],
  ] as const)
    ship.block(0, y, 0, w, h, l, hue);
  for (const s of [-1, 1]) {
    for (const [y, r, h, tint] of [
      [0.22, 4.04, 1.63, 0x122c31],
      [0.77, 4.26, 0.19, ink],
      [1.18, 4.2, 0.57, white],
    ] as const) {
      ship.add(
        new CylinderGeometry(r, 0.88 * r, h, 16).scale(1, 1, 0.81).translate(0, y, 16 * s),
        tint,
      );
    }
    ship.block(s * 4.14, 4.14, 0, 0.116, 0.44, 33.06, white);
    ship.block(s * 3.61, 3.36, 0, 0.21, 0.42, 30.18, white);
    for (let k = 0; k < 22; k++) {
      const z = -13.86 + k * 1.32;
      ship.block(s * 3.604, 2.56, z, 0.105, 1.16, 1.067, glass);
      ship.block(s * 3.66, 2.96, z, 0.055, 0.27, 1.067, navy);
      ship.block(s * 4.15, 4.38, z, 0.086, 1.12, 0.078, blue);
    }
    for (const y of [4.19, 4.52, 4.83]) ship.block(s * 4.14, y, 0, 0.087, 0.092, 33.03, blue);
    for (let k = -6; k <= 6; k++) {
      ship.block(3.28 * s, 4.89, 1.94 * k, 0.095, 2.14, 0.081, white);
      if (k % 4 === 0) continue;
      const z = k * 1.91 + 0.37 * s;
      ship.oval(
        3.02 * s,
        4.69,
        z,
        0.19,
        0.432,
        0.238,
        [0xeb6126, 0x106582, 0xeeba62, 0xc13451][Math.abs(k) % 4]!,
      );
      ship.oval(3.02 * s, 5.23, z, 0.133, 0.175, 0.138, 0x935734);
    }
    for (const z of [-12, -6, 5, 12])
      ship.add(
        new TorusGeometry(0.37, 0.089, 5, 16).rotateY(Math.PI / 2).translate(4.27 * s, 4.45, z),
        ring,
      );
    ship.block(0, 4.56, s * 13.68, 4.88, 1.57, 5.42, white);
    ship.block(0, 5.76, s * 13.68, 4.56, 1.31, 5.18, glass);
    ship.block(0, 6.46, s * 13.68, 5.24, 0.249, 5.92, white);
    for (let i = -2; i <= 2; i++) {
      ship.block(0, 5.72, s * 13.68 + 1.26 * i, 4.74, 1.37, 0.113, white);
      ship.block(1.08 * i, 5.72, s * 13.68, 0.112, 1.37, 5.24, white);
    }
    ship.block(0, 6.26, s * 16.55, 0.091, 6.21, 0.091, navy);
    ship.block(0, 8.79, s * 16.55 + 0.92, 0.048, 1.18, 1.88, s > 0 ? red : blue);
    ship.block(0, 8.79, s * 16.55 + 0.92, 0.051, 1.18, 0.61, white);
    ship.block(0.46 * s, 7.86, 0, 0.38, 1.32, 0.41, ink);
    for (let i = 0; i < 32; i++) {
      const z = i * 0.36;
      spray.block(
        s * (3.15 + i * 0.111),
        0.043 + 0.021 * Math.sin(i * 1.31),
        z,
        0.24 + 0.24 * Math.sin(i * 4.36),
        0.084,
        1.04,
        i % 4 ? 0x76a5b6 : white,
      );
    }
  }
  ship.add(new CylinderGeometry(0.93, 1.13, 2.53, 16).translate(0, 6.93, 0), white);
  ship.add(new CylinderGeometry(1.03, 1.02, 0.62, 16).translate(0, 8.02, 0), navy);
  const paint = new MeshBasicMaterial({ vertexColors: true });
  ship.mount(root, paint);
  const wake = spray.mount(root, paint);
  return { root, wake };
}
