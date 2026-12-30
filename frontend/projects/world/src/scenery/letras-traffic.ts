import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  type Texture,
} from 'three/webgpu';

function timberPanels() {
  const position: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const face = (corners: number[][], u: number, base = 0.504, top = 0.996) => {
    const start = position.length / 3;
    for (const corner of corners) position.push(...corner);
    uv.push(u + 0.004, base, u + 0.496, base, u + 0.496, top, u + 0.004, top);
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };
  for (const side of [-1, 1]) {
    const x = side * 1.15;
    // Only carry the painted kickboard and pelmet across the sides. Between them
    // passengers board directly from the road and the benches are open to the air.
    for (const [low, high, base, top] of [
      [0.77, 1.26, 0.506, 0.644],
      [2.34, 2.57, 0.95, 0.995],
    ] as const)
      face(
        [
          [x, low, -1.4],
          [x, low, 3.05],
          [x, high, 3.05],
          [x, high, -1.4],
        ],
        0,
        base,
        top,
      );
  }
  face(
    [
      [-1.15, 0.77, 3.06],
      [1.15, 0.77, 3.06],
      [1.15, 2.57, 3.06],
      [-1.15, 2.57, 3.06],
    ],
    0.5,
  );
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** The chiva's painted timber body and a tarpaulin-covered local delivery lorry share their running gear. */
export class LetrasTraffic {
  readonly body = new Group();
  private readonly cube = new BoxGeometry(1, 1, 1);
  private readonly tire = new CylinderGeometry(0.48, 0.48, 0.3, 12);
  private readonly panels = timberPanels();
  private readonly paint: MeshBasicMaterial;
  private readonly solid = new MeshLambertMaterial();
  private readonly pose = new Object3D();
  private readonly spokes: InstancedMesh;
  private readonly shadow: InstancedMesh;
  private readonly pieces: InstancedMesh;
  private readonly wheels: InstancedMesh;
  constructor(atlas: Texture, chiva: boolean) {
    this.paint = new MeshBasicMaterial({ map: atlas, side: DoubleSide });
    const elements: [number, number, number, number, number, number, number][] = [];
    const box = (x: number, y: number, z: number, w: number, h: number, l: number, c: number) =>
      elements.push([x, y, z, w, h, l, c]);
    box(0, 0.65, 0, 2.1, 0.34, 6.1, 0x4d5150);
    box(0, 1.15, -2.7, 2.1, 0.72, 1.63, chiva ? 0xba4438 : 0x50758a);
    box(0, 1.83, -1.89, 2.08, 1.18, 1.05, chiva ? 0xe2b744 : 0x68818b);
    box(0, 1.97, -2.44, 1.81, 0.58, 0.04, 0x54737b);
    box(0, 1.2, -3.55, 1.12, 0.36, 0.04, 0x515a5c);
    box(0, 0.76, -3.59, 2.21, 0.15, 0.18, 0xafafa6);
    for (const side of [-1, 1]) {
      box(side * 0.83, 1.26, -3.56, 0.27, 0.19, 0.05, 0xffe9bb);
      box(side * 1.05, 1.29, -2.97, 0.34, 0.16, 1.03, chiva ? 0xd5a23a : 0x414f58);
      box(side * 1.22, 2.05, -2.1, 0.14, 0.24, 0.12, 0x404549);
    }
    if (chiva) {
      this.body.add(new Mesh(this.panels, this.paint));
      for (let i = 0; i <= 5; i++) {
        const z = -1.39 + i * 0.88;
        for (const side of [-1, 1]) {
          box(side * 1.1, 1.81, z, 0.095, 1.21, 0.085, 0xffcf4d);
          box(side * 1.1, 2.19, z, 0.115, 0.09, 0.115, 0xc53730);
          box(side * 1.1, 1.46, z, 0.115, 0.07, 0.115, 0x2f8999);
        }
        if (i > 0) {
          box(0, 1.11, z - 0.24, 2.1, 0.09, 0.47, 0x804529);
          box(0, 1.33, z - 0.07, 2.1, 0.5, 0.08, 0x953d25);
          box(0, 1.6, z - 0.07, 2.1, 0.06, 0.095, 0xe9ab4a);
        }
      }
      for (const x of [-0.99, -0.57]) box(x, 1.87, 3.18, 0.047, 2.36, 0.05, 0xc3d1cc);
      for (let i = 0; i < 8; i++) box(-0.78, 0.83 + i * 0.29, 3.18, 0.46, 0.038, 0.045, 0xcef0dd);
      box(0, 2.57, 0.45, 2.41, 0.06, 5.4, 0xb62a15);
      box(0, 2.68, 0.45, 2.42, 0.046, 5.46, 0xffcf4d);
      box(0, 2.62, 0.42, 2.36, 0.13, 5.36, 0xc8a343);
      box(0, 2.74, 0.45, 2.02, 0.1, 4.92, 0x66855c);
      for (let i = 0; i < 4; i++)
        box(
          -0.57 + i * 0.35,
          2.97,
          -0.43 + i * 0.56,
          0.68,
          0.43,
          0.98,
          [0x75644f, 0x8c7464, 0x5b746e, 0x8c6955][i]!,
        );
      for (const side of [-1, 1]) {
        box(side * 1.07, 2.97, 0.45, 0.048, 0.05, 5.08, 0xcb5746);
        for (let i = 0; i < 6; i++)
          box(side * 1.07, 2.84, -1.9 + i * 0.9, 0.044, 0.32, 0.044, 0xd3bc82);
      }
    } else {
      box(0, 1.3, 0.71, 2.22, 1.05, 4.85, 0x986a43);
      box(0, 2.1, 0.71, 2.17, 0.77, 4.77, 0x697c65);
      box(0, 2.6, 0.71, 1.74, 0.29, 4.66, 0x758968);
      for (let i = 0; i < 5; i++) {
        const z = -1.19 + i * 1.01;
        box(0, 2.46, z, 2.23, 0.07, 0.07, 0x4c5546);
        box(0, 1.76, z, 2.25, 1.99, 0.062, 0x534936);
        box(0, 2.76, z, 1.81, 0.05, 0.062, 0xc6ab73);
        box(0, 0.98 + i * 0.19, 3.15, 2.2, 0.16, 0.07, i % 2 ? 0xc6935b : 0xb08250);
      }
      for (const x of [-1.05, -0.47, 0.47, 1.05]) {
        box(x, 1.35, 3.206, 0.073, 1.06, 0.055, 0x47494a);
        box(x, 1.67, 3.249, 0.079, 0.09, 0.039, 0xdbd9ac);
      }
      for (const x of [-0.87, 0.87]) box(x, 1.93, 3.131, 0.07, 1.68, 0.087, 0xd1b075);
    }
    box(0, 0.59, 3.19, 2.28, 0.16, 0.21, 0x606471);
    box(0, 0.681, 3.32, 0.44, 0.18, 0.04, 0xfac633);
    for (const side of [-1, 1]) {
      box(side * 0.84, 0.69, 3.32, 0.37, 0.17, 0.04, 0x8d2419);
      box(side * 0.89, 0.69, 3.35, 0.12, 0.11, 0.035, 0xf54b20);
      box(side * 0.73, 0.69, 3.35, 0.087, 0.11, 0.035, 0xffcc58);
      box(side * 1.12, 0.63, 0.39, 0.18, 0.095, 3.56, 0x494039);
    }
    this.pieces = new InstancedMesh(this.cube, this.solid, elements.length);
    const pose = this.pose;
    for (const [i, [x, y, z, w, h, l, c]] of elements.entries()) {
      pose.position.set(x, y, z);
      pose.scale.set(w, h, l);
      pose.updateMatrix();
      this.pieces.setMatrixAt(i, pose.matrix);
      this.pieces.setColorAt(i, new Color(c));
    }
    this.wheels = new InstancedMesh(this.tire, this.solid, 4);
    this.spokes = new InstancedMesh(this.cube, this.solid, 8);
    this.shadow = new InstancedMesh(this.cube, this.solid, 1);
    pose.position.set(0, 0.016, 0);
    pose.scale.set(2.11, 0.014, 6.03);
    pose.updateMatrix();
    this.shadow.setMatrixAt(0, pose.matrix);
    this.shadow.setColorAt(0, new Color(0x484449));
    for (let i = 0; i < 4; i++) {
      this.wheels.setColorAt(i, new Color(0x232526));
      this.spokes.setColorAt(2 * i, new Color(0xb3b5aa));
      this.spokes.setColorAt(2 * i + 1, new Color(chiva ? 0xf4ad34 : 0x858988));
    }
    this.roll(0);
    this.body.add(this.pieces, this.wheels, this.spokes, this.shadow);
  }
  /** Four wheels share the travelled distance. The crossed hubs make rotation
   * visible even at Low, without another material or another atlas. */
  roll(travel: number) {
    const angle = -travel / 0.48;
    const pose = this.pose;
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1,
        z = i % 2 === 0 ? -2.51 : 2.21;
      pose.position.set(side * 1.02, 0.48, z);
      pose.rotation.set(angle, 0, Math.PI / 2);
      pose.scale.set(1, 1, 1);
      pose.updateMatrix();
      this.wheels.setMatrixAt(i, pose.matrix);
      for (let j = 0; j < 2; j++) {
        pose.position.x = side * 1.184;
        pose.rotation.set(angle + (j * Math.PI) / 2, 0, 0);
        pose.scale.set(0.041, 0.48, 0.075);
        pose.updateMatrix();
        this.spokes.setMatrixAt(2 * i + j, pose.matrix);
      }
    }
    this.wheels.instanceMatrix.needsUpdate = true;
    this.spokes.instanceMatrix.needsUpdate = true;
    return angle;
  }
  dispose() {
    this.body.clear();
    for (const item of [
      this.cube,
      this.tire,
      this.panels,
      this.paint,
      this.solid,
      this.pieces,
      this.wheels,
      this.shadow,
      this.spokes,
    ])
      item.dispose();
  }
}
