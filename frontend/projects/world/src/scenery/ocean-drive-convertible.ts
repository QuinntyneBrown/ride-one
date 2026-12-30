import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Shape,
  ExtrudeGeometry,
  TorusGeometry,
  AdditiveBlending,
  DoubleSide,
} from 'three/webgpu';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { OceanParts } from './ocean-drive-model';

const rubber = 0x21192e,
  white = 0xffe8bd,
  chrome = 0xb6c8d9,
  coral = 0xff6658;
const radius = 0.4;
function coachwork() {
  const b = new OceanParts();
  // The deck is lower between the fins. Leave room for the driver and
  // a pleated rear bench well behind the raked windscreen.
  const profile = new Shape();
  profile.moveTo(-2.52, 0.46);
  profile.lineTo(-2.4, 0.98);
  profile.lineTo(-0.8, 1.06);
  profile.lineTo(0.4, 0.97);
  profile.lineTo(1.2, 1.03);
  profile.lineTo(2.38, 0.88);
  profile.lineTo(2.54, 0.78);
  profile.lineTo(2.54, 0.46);
  profile.closePath();
  const deck = new ExtrudeGeometry(profile, {
    depth: 1.79,
    bevelEnabled: true,
    bevelSize: 0.103,
    bevelThickness: 0.078,
    bevelSegments: 3,
  }).rotateY(-Math.PI / 2);
  b.add(mergeVertices(deck), 0.895, 0, 0, coral);
  deck.dispose();
  const leather = 0x8e2348;
  b.box(0, 1.106, -0.13, 1.59, 0.07, 1.87, leather);
  for (const z of [-0.95, -0.22]) {
    b.box(0, 1.25, z, 1.49, 0.32, 0.14, leather);
    for (let j = -6; j <= 6; j++) b.oval(j * 0.11, 1.266, z, 0.071, 0.194, 0.079, white);
    b.bar(-0.72, 1.42, z, 0.72, 1.42, z, 0.038, coral);
  }
  const skin = 0xd38b6e;
  b.oval(0.4, 1.35, 0.021, 0.257, 0.284, 0.16, 0x164969);
  b.oval(0.4, 1.75, 0.021, 0.139, 0.166, 0.136, skin);
  b.oval(0.4, 1.84, -0.015, 0.155, 0.126, 0.161, rubber);
  b.bar(0.4, 1.5, 0, 0.4, 1.66, 0, 0.085, skin);
  b.add(new TorusGeometry(0.187, 0.018, 6, 20).rotateX(-0.5), 0.4, 1.412, 0.5, rubber);
  for (const side of [-1, 1]) {
    b.bar(0.4 + 0.202 * side, 1.486, 0, 0.4 + 0.264 * side, 1.22, 0.159, 0.056, skin);
    b.bar(0.4 + 0.264 * side, 1.22, 0.159, 0.4 + 0.182 * side, 1.423, 0.5, 0.045, skin);
    b.oval(0.4 + 0.182 * side, 1.423, 0.5, 0.053, 0.065, 0.059, skin);
    const x = 0.817 * side;
    b.bar(x, 1.56, 0.65, x, 1.085, 0.93, 0.034, chrome);
    b.oval(x, 1.009, -1.974, 0.153, 0.214, 0.64, coral);
    b.bar(x, 1.176, -2.56, x, 1.117, -1.18, 0.042, chrome);
    b.oval(x, 1.021, -2.581, 0.124, 0.133, 0.1, chrome);
    b.oval(x, 1.021, -2.611, 0.109, 0.101, 0.124, 0xff0140);
    b.oval(x, 0.798, 2.368, 0.125, 0.136, 0.152, 0xffebb2);
    b.bar(x, 1.047, 0.6, side * 1.03, 1.213, 0.66, 0.022, chrome);
    b.oval(1.037 * side, 1.233, 0.66, 0.085, 0.086, 0.047, chrome);
    b.bar(0.972 * side, 0.859, 2.206, 0.972 * side, 0.797, -2.34, 0.027, chrome);
    b.bar(0.974 * side, 0.736, -0.175, 0.974 * side, 0.938, -2.312, 0.043, white);
    b.bar(0.974 * side, 0.696, -0.18, 0.974 * side, 0.898, -2.32, 0.022, chrome);
    b.bar(x * 0.84, 0.455, -2.676, x * 0.84, 0.712, -2.629, 0.065, chrome);
    b.bar(0.59 * side, 0.836, -2.568, 0, 0.704, -2.61, 0.025, white);
  }
  b.bar(-0.822, 1.56, 0.65, 0.822, 1.56, 0.65, 0.037, white);
  b.add(new BoxGeometry(1.623, 0.52, 0.036).rotateX(-0.51), 0, 1.33, 0.79, 0x5e89ac);
  b.box(0, 0.5, 2.56, 1.941, 0.155, 0.18, chrome);
  b.box(0, 0.48, -2.6, 1.997, 0.13, 0.12, chrome);
  b.box(0, 0.59, -2.671, 0.399, 0.175, 0.024, 0xf9d289);
  for (let i = 0; i < 6; i++)
    b.box((i - 2.5) * 0.049, 0.584, -2.685, 0.024, 0.068, 0.009, 0x27495f);
  b.bar(-0.87, 0.436, -2.666, 0.87, 0.436, -2.666, 0.036, 0x6b708c);
  return b.finish();
}

function axle() {
  const b = new OceanParts();
  for (const sign of [-1, 1]) {
    for (const [r, w, x, c] of [
      [radius, 0.225, 0.916, rubber],
      [0.32, 0.027, 1.026, white],
      [0.229, 0.025, 1.038, rubber],
      [0.205, 0.024, 1.051, chrome],
    ] as const)
      b.add(new CylinderGeometry(r, r, w, 32).rotateZ(Math.PI / 2), sign * x, 0, 0, c);
    b.oval(sign * 1.066, 0, 0, 0.071, 0.129, 0.129, 0xf7ede5);
    for (let j = 0; j < 8; j++) {
      const a = (Math.PI * j) / 4;
      b.bar(
        sign * 1.069,
        0.107 * Math.cos(a),
        0.107 * Math.sin(a),
        sign * 1.069,
        0.18 * Math.cos(a),
        0.18 * Math.sin(a),
        0.017,
        0x465874,
      );
    }
  }
  return b.finish();
}

/** +Z points down the street. One draw for the body and one per axle. */
export class OceanDriveConvertible {
  readonly root = new Group();
  private readonly paint = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 32,
    specular: 0x727f9f,
    emissive: 0x1a1529,
  });
  private readonly body = coachwork();
  private readonly axle = axle();
  private readonly front = new Mesh(this.axle, this.paint);
  private readonly back = new Mesh(this.axle, this.paint);
  private readonly glow = new MeshBasicMaterial({
    vertexColors: true,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    opacity: 0.872,
  });

  private readonly reflection;
  private readonly shadow = new PlaneGeometry(1.92, 4.91).rotateX(-Math.PI / 2);
  private readonly shade = new MeshBasicMaterial({
    color: 0x0f091c,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  constructor() {
    this.front.position.set(0, radius, 1.449);
    this.back.position.set(0, radius, -1.525);
    const dark = new Mesh(this.shadow, this.shade);
    dark.position.y = 0.026;
    const trail = new OceanParts();
    for (const side of [-1, 1]) {
      trail.oval(side * 0.817, 1.021, -2.645, 0.104, 0.103, 0.124, 0xff1342);
      trail.oval(side * 0.817, 1.021, -2.678, 0.077, 0.073, 0.111, 0xff9d75);
      trail.oval(side * 0.817, 0.799, 2.421, 0.111, 0.121, 0.165, 0xffebb9);
    }
    for (let i = 0; i < 35; i++) {
      for (const side of [-1, 1]) {
        const spread = 0.13 * Math.cos(i * 4.41);
        trail.add(
          new PlaneGeometry(0.029 + Math.abs(spread), 0.033 + 0.123 * Math.cos(i) ** 2).rotateX(
            -Math.PI / 2,
          ),
          side * 0.8 + spread,
          0.032,
          -2.62 - i * 0.107,
          i < 9 ? 0xff1837 : i < 17 ? 0xc91929 : 0x761a37,
        );
      }
    }
    this.reflection = trail.finish();
    this.root.add(
      new Mesh(this.body, this.paint),
      this.front,
      this.back,
      dark,
      new Mesh(this.reflection, this.glow),
    );
  }
  roll(metres: number) {
    const angle = metres / radius;
    this.front.rotation.x = this.back.rotation.x = angle;
    return this.back.rotation.x;
  }
  dispose() {
    this.root.clear();
    for (const item of [
      this.body,
      this.paint,
      this.axle,
      this.glow,
      this.reflection,
      this.shadow,
      this.shade,
    ])
      item.dispose();
  }
}
