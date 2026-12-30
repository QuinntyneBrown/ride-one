import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  SphereGeometry,
  type BufferGeometry,
  type MeshBasicMaterial,
  type MeshLambertMaterial,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const gold = 0xfeb13f,
  cream = 0xffefb1,
  dark = 0x20132e;

/** A papier-mâché relief rides on a double-ended wagon. The two runs of rails,
 * petal clusters and swags share one mesh. Only the cut paper uses alpha. */
export function kreweFloat(
  bird: boolean,
  paint: MeshLambertMaterial,
  paper: MeshBasicMaterial,
  tiles: BufferGeometry[],
) {
  const g = new Group();
  const pieces: BufferGeometry[] = [];
  const enamel = bird ? 0x077b75 : 0x602493;
  const trim = bird ? 0xf89936 : 0xe04b85;
  const base = bird ? 0x042e46 : 0x341455;
  const paintPart = (geometry: BufferGeometry, x: number, y: number, z: number, tint: number) => {
    geometry.translate(x, y, z);
    const rgb = new Float32Array(geometry.getAttribute('position').count * 3);
    const c = new Color(tint);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    geometry.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    pieces.push(geometry);
  };
  const box = (x: number, y: number, z: number, w: number, h: number, l: number, tint: number) =>
    paintPart(new BoxGeometry(w, h, l), x, y, z, tint);
  function petal(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    tint: number,
    angle = 0,
  ) {
    const shape = new SphereGeometry(1, 8, 6);
    shape.scale(w, h, l);
    shape.rotateX(angle);
    paintPart(shape, x, y, z, tint);
  }
  function banner(
    tile: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotation: number,
  ) {
    const plane = new Mesh(tiles[tile]!, paper);
    plane.position.set(x, y, z);
    plane.rotation.y = rotation;
    plane.scale.set(w, h, 1);
    g.add(plane);
  }
  box(0, 0.57, 0, 2.74, 0.61, 7.88, base);
  box(0, 1.01, 0, 2.98, 0.36, 8.01, enamel);
  for (const side of [-1, 1]) {
    for (const z of [-2.68, 2.62]) {
      for (const [radius, l, tint] of [
        [0.426, 0.51, dark],
        [0.23, 0.546, gold],
        [0.111, 0.568, trim],
      ] as const) {
        paintPart(
          new CylinderGeometry(radius, radius, l, 24).rotateZ(Math.PI / 2),
          side * 1.11,
          0.426,
          z,
          tint,
        );
      }
    }
    // Three arcs of fringe along each side.
    box(side * 1.469, 1.483, 0, 0.122, 0.64, 7.9, base);
    for (const y of [0.491, 1.81]) box(side * 1.54, y, 0, 0.151, 0.092, 8, gold);
    for (let j = -1; j <= 1; j++) {
      const mid = 2.61 * j;
      banner(2, side * 1.538, -0.084, mid, 2.68, 2.68, (side * Math.PI) / 2);
      for (let n = 0; n < 15; n++) {
        const a = (n * Math.PI) / 15;
        petal(
          side * 1.62,
          0.596 - 0.293 * Math.sin(a),
          mid + 1.305 * Math.cos(a),
          0.057,
          0.111,
          0.066,
          n % 2 ? gold : cream,
        );
      }
    }
    for (const z of [-3.97, -1.3, 1.3, 3.97]) {
      box(side * 1.426, 1.455, z, 0.195, 1.96, 0.128, gold);
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * Math.PI) / 9;
        petal(
          side * 1.696,
          1.791 + 0.311 * Math.cos(a),
          z + 0.311 * Math.sin(a),
          0.096,
          0.308,
          0.129,
          j % 2 ? cream : trim,
          a,
        );
      }
      petal(side * 1.745, 1.791, z, 0.152, 0.213, 0.213, gold);
    }
    box(0, 1.115, side * 3.959, 2.93, 1.17, 0.145, enamel);
    banner(2, 0, -0.071, side * 4.04, 3.02, 2.47, 0);
    box(0, 0.49, side * 4, 3.05, 0.113, 0.138, gold);
    for (let j = -6; j <= 6; j++) petal(0.227 * j, 0.529, side * 4.1, 0.073, 0.072, 0.064, cream);
    // The feathered crown projects well beyond the core. Keep the widest
    // part inside the parade corridor, including the folds at the corners.
    for (let n = 0; n < 5; n++) {
      const a = 0.28 + n * 0.18;
      const feather = new SphereGeometry(1, 10, 7);
      feather.scale(0.219, 1.058, 0.288);
      feather.rotateZ(-side * a);
      paintPart(
        feather,
        side * (0.26 + 0.891 * Math.sin(a)),
        2.62 + Math.cos(a),
        2.55 - 0.109 * n,
        n % 2 ? trim : gold,
      );
    }
    banner(3, side * 1.06, 1.16, -1.97, 3.17, 2.36, (side * Math.PI) / 2);
    // At the side the layers of petals climb the hull behind the prow.
    // Each flower opens towards the pavement and frames the single
    // figurehead at the front.
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      petal(
        side * 1.262,
        2.934 + 0.68 * Math.cos(a),
        2.21 + 0.68 * Math.sin(a),
        0.205,
        0.716,
        0.209,
        j % 2 ? enamel : trim,
        a,
      );
      petal(
        side * 1.463,
        2.934 + 0.49 * Math.cos(a),
        2.21 + 0.49 * Math.sin(a),
        0.136,
        0.437,
        0.16,
        j % 2 ? cream : gold,
        a,
      );
      petal(
        side * 1.506,
        2.934 + 0.34 * Math.cos(a),
        2.21 + 0.34 * Math.sin(a),
        0.118,
        0.071,
        0.072,
        trim,
      );
    }
    petal(side * 1.58, 2.934, 2.21, 0.211, 0.246, 0.246, cream);
  }
  petal(0, 2.389, 2.23, 1.271, 1.381, 1.36, enamel);
  petal(0, 3.84, 2.19, 1.093, 1.08, 1.24, trim);
  banner(bird ? 1 : 0, 0.235, 1.53, 3.65, 3.52, 4.15, 0.215);
  banner(3, 0, 1.16, -3.36, 2.81, 2.46, Math.PI);
  const geometry = mergeGeometries(pieces);
  for (const part of pieces) part.dispose();
  g.add(new Mesh(geometry, paint));
  return { group: g, geometry };
}
