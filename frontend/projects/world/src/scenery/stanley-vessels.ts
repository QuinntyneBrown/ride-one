import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
} from 'three/webgpu';

type Point = [number, number, number];
const ivory = 0xfff4d9;
const navy = 0x18354b;
const glass = 0x284f61;
const amber = 0xf59f36;

// One vertex-coloured mesh per independently moving part. Local sea level is Y=0, bow towards −Z.
class Vessel {
  private readonly xyz: number[] = [];
  private readonly rgb: number[] = [];
  private readonly colour = new Color();

  private vertex(point: Point, tint: number) {
    this.xyz.push(...point);
    const c = this.colour.setHex(tint);
    this.rgb.push(c.r, c.g, c.b);
  }

  panel(tint: number, a: Point, b: Point, c: Point, d: Point) {
    for (const p of [a, b, c, a, c, d]) this.vertex(p, tint);
  }

  shape(tint: number, geometry: BufferGeometry, x: number, y: number, z: number) {
    const p = geometry.translate(x, y, z).getAttribute('position');
    const index = geometry.index!;
    for (let i = 0; i < index.count; i++) {
      const j = index.getX(i);
      this.vertex([p.getX(j), p.getY(j), p.getZ(j)], tint);
    }
    geometry.dispose();
  }

  box(tint: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.shape(tint, new BoxGeometry(w, h, d), x, y, z);
  }

  hull(length: number, width: number, height: number, base: number, side: number) {
    // Longitudinal sections taper into a raised bow and a flat transom.
    const stations = [
      [-1, 0.012, 1.21],
      [-0.91, 0.4, 1.12],
      [-0.76, 0.81, 1.02],
      [-0.6, 0.98, 1],
      [-0.34, 1, 1],
      [0.68, 1, 1],
      [0.88, 0.94, 1],
      [1, 0.78, 1],
    ] as const;
    function point(i: number, sign: number, level: number): Point {
      const [z, beam, rise] = stations[i]!;
      return [
        sign * beam * width * (0.4 + 0.1 * level),
        height * level * rise,
        z * length * (0.47 + 0.03 * level),
      ];
    }
    for (let i = 1; i < stations.length; i++) {
      for (const sign of [-1, 1]) {
        const at = (j: number, level: number) => point(j, sign, level);
        for (const [a, b, tint] of [
          [-0.4, 0.19, base],
          [0.19, 0.85, side],
          [0.85, 0.93, ivory],
          [0.93, 1, navy],
        ] as const)
          this.panel(tint, at(i - 1, a), at(i, a), at(i, b), at(i - 1, b));
      }
      this.panel(
        0xb69873,
        point(i - 1, -1, 1),
        point(i, -1, 1),
        point(i, 1, 1),
        point(i - 1, 1, 1),
      );
    }
    for (const i of [0, stations.length - 1])
      this.panel(side, point(i, -1, -0.4), point(i, 1, -0.4), point(i, 1, 1), point(i, -1, 1));
  }

  finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.xyz, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.rgb, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
}

// The sail narrows towards the masthead. Keep the edges taut with a curved belly between them.
function sail(
  part: Vessel,
  foot: number,
  tack: number,
  width: number,
  height: number,
  jib: boolean,
) {
  function cloth(i: number, j: number): Point {
    const u = i / 8,
      v = j / 12,
      span = width * (1 - 0.99 * v);
    return [
      Math.sin(u * Math.PI) * span * 0.16,
      foot + v * height,
      tack + span * (jib ? u - 1 : u),
    ];
  }
  for (let j = 0; j < 12; j++) {
    const stripe = j === 8 || j === 10;
    const colour = stripe ? (jib ? ivory : amber) : jib ? 0xf0823e : ivory;
    for (let i = 0; i < 8; i++)
      part.panel(colour, cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1));
  }
}

function yacht(main: Vessel) {
  const hull = new Vessel();
  hull.hull(7.4, 2.16, 0.81, 0xcc5a39, 0x1e5070);
  hull.box(ivory, 0, 0.94, -0.25, 1.34, 0.27, 2.56);
  hull.box(glass, 0, 1.18, -0.22, 1.22, 0.22, 2.22);
  hull.box(ivory, 0, 1.33, -0.22, 1.37, 0.11, 2.36);
  for (const end of [-1, 1]) hull.box(ivory, 0, 1.2, end * 0.65 - 0.22, 1.24, 0.26, 0.08);

  hull.box(0xccc7b5, 0, 4.66, -0.55, 0.092, 7.82, 0.092);
  hull.box(navy, 0, 5.73, -0.55, 1.73, 0.045, 0.07);
  for (const side of [-1, 1]) {
    const stay = new BoxGeometry(0.023, Math.hypot(4.92, 0.86), 0.023);
    hull.shape(navy, stay.rotateZ(side * Math.atan(0.86 / 4.92)), side * 0.43, 3.27, -0.55);
  }
  sail(hull, 1.04, -0.68, 2.94, 6.98, true);
  main.box(navy, 0, 0, 1.78, 0.092, 0.105, 3.56);
  sail(main, 0.06, 0, 3.49, 6.49, false);
  // A seated skipper at the tiller, aft of the cabin.
  hull.shape(amber, new SphereGeometry(1, 8, 5).scale(0.23, 0.38, 0.17), -0.52, 1.19, 2.33);
  hull.shape(0xb5794f, new SphereGeometry(0.145, 8, 5), -0.52, 1.65, 2.27);
  hull.box(navy, -0.52, 1.77, 2.21, 0.3, 0.091, 0.36);
  return hull;
}

function freighter() {
  const ship = new Vessel();
  ship.hull(44, 8.4, 3.42, 0xba4f36, navy);
  const colours = [0xd84e30, 0xf9ad43, 0x268e90, 0xb8cacf, 0x376590, 0x994430];
  for (let row = 0; row < 5; row++) {
    const z = row * 5.12 - 12.58;
    for (let tier = 0; tier < (row === 0 || row === 3 ? 1 : 2); tier++) {
      for (let col = 0; col < 3; col++) {
        const tint = colours[(row * 5 + col * 2 + tier * 3) % colours.length]!;
        ship.box(tint, (col - 1) * 2.27, 4.49 + tier * 2.05, z, 2.19, 1.98, 5);
      }
    }
  }

  // A projecting wheelhouse, wraparound bridge windows, radar mast and funnel.
  ship.box(ivory, 0, 5.87, 13, 5.65, 4.92, 4.9);
  for (const side of [-1, 1])
    for (const level of [5.12, 6.61])
      for (const z of [11.36, 12.52, 13.68, 14.84])
        ship.box(glass, side * 2.84, level, z, 0.06, 0.46, 0.68);
  ship.box(ivory, 0, 8.21, 12.1, 7.9, 0.54, 4.84);
  ship.box(glass, 0, 8.93, 12.1, 7.54, 0.92, 4.36);
  ship.box(ivory, 0, 9.48, 12.1, 7.94, 0.24, 4.86);
  ship.box(ivory, 0, 10.91, 12.2, 0.18, 2.88, 0.18);
  ship.box(ivory, 0, 11.45, 12.2, 2.7, 0.14, 0.24);
  ship.box(0xdb5531, 0, 6.1, 17.14, 2.61, 5.4, 2.15);
  ship.box(navy, 0, 9.13, 17.14, 2.65, 0.7, 2.18);
  ship.box(ivory, 0, 5.38, -17.44, 0.12, 3.6, 0.12);
  return ship;
}

export function makeVessels(boat: Group, boom: Group, ship: Group) {
  const main = new Vessel();
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const hull = yacht(main);
  boom.position.set(0, 1.89, -0.55);
  boat.add(boom);
  const attach = (parent: Group, part: Vessel) => {
    const mesh = new Mesh(part.finish(), material);
    parent.add(mesh);
    return mesh;
  };
  const meshes = [attach(boat, hull), attach(boom, main), attach(ship, freighter())];
  return {
    dispose() {
      boom.removeFromParent();
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}
