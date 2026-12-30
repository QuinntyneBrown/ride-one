import { Group } from 'three/webgpu';
import {
  black,
  cream,
  Paint,
  PI,
  sin,
  cos,
  turn,
  type Point,
  type Workshop,
} from './north-shore-kit';

export function bentPalm(shop: Workshop) {
  const palm = new Group(),
    bark = new Paint(),
    canopy = new Paint();
  const centre = (t: number): Point => [
    -0.49 * sin(t * PI),
    6.09 * t + 0.72 * t * t,
    -4.45 * t + 1.22 * t * t,
  ];
  for (let i = 0; i < 42; i++) {
    const c = i % 3 === 0 ? 0x704d2e : 0x96724c;
    const r = 0.261 - (0.143 * i) / 42;
    bark.rod(c, centre(i / 42), centre((i + 1) / 42), r, r - 0.02, 8, 0x6c4527);
  }
  shop.add(palm, bark);
  for (let j = 0; j < 14; j++) {
    const a = (j * turn) / 14;
    const x = cos(a),
      z = sin(a);
    const dry = j % 3 === 0;
    const tip = j % 2 === 0 ? 4.49 : 3.16;
    const crown = j % 2 === 0 ? 1.31 : 1.82;
    const droop = dry ? 2.45 : 0.863;
    const spine = (u: number, side = 0): Point => [
      u * x * tip - z * side,
      crown * sin(u * 2.476) - droop * u * u - 0.718 * Math.abs(side),
      u * z * tip + x * side - u * u * 0.571,
    ];
    for (let n = 0; n < 18; n++) {
      const u = n / 18,
        v = (n + 1) / 18;
      const mid = spine(u),
        end = spine(v);
      canopy.rod(0x96b139, mid, end, 0.056 - 0.038 * u, 0.056 - 0.038 * v, 4);
      const reach = 0.15 + 0.486 * sin(u * PI);
      for (const side of [-1, 1]) {
        const color = dry ? 0x728832 : side === 1 ? 0x438534 : 0x336829;
        canopy.face(
          [color, color, 0x8aad38, color],
          mid,
          end,
          spine(v + 0.059, side * reach),
          spine(u + 0.074, side * reach),
        );
      }
    }
  }
  const top = centre(1);
  for (let i = 0; i < 7; i++)
    canopy.bead(
      0.21 * cos(i),
      -0.313 + 0.16 * sin(i),
      0.154 * sin(2 * i),
      0.14,
      0.188,
      0.151,
      0xb8ad27,
      0x7a782b,
    );
  const head = shop.add(palm, canopy, ...top);
  return { palm, head };
}

export function turbines(shop: Workshop) {
  const root = new Group();
  const mast = new Paint();
  mast.rod(0xedebe3, [0, -31, 0], [0, 46, 0], 1.33, 0.71, 9, 0xb0bacc);
  mast.rod(cream, [0, 46, -2], [0, 46, 3], 1.25, 0.87, 9, 0xa4b0c0);
  const hub = new Paint();
  hub.bead(0, 0, 0, 1.02, 1.02, 1.29, cream, 0xc8d7e5);
  for (let i = 0; i < 3; i++) {
    const a = (i * turn) / 3;
    const p = (r: number, w: number, z: number): Point => [
      r * sin(a) + w * cos(a),
      r * cos(a) - w * sin(a),
      z,
    ];
    hub.rod(cream, p(0.5, 0, 0), p(3, 0, 0), 0.464, 0.532);
    hub.face(
      [0xffebd6, 0xffffff, 0xfcf5e9, 0xabc8dd],
      p(2, -0.48, 0),
      p(2, 0.48, 0),
      p(6, 0.87, 0.45),
      p(6, -0.73, -0.415),
    );
    hub.face(
      [0xfbffff, 0xfdfdfc, 0xcddeec],
      p(6, 0.87, 0.45),
      p(23, -0.4, 0.34),
      p(6, -0.73, -0.415),
    );
  }
  const blades = [];
  for (const [x, z] of [
    [71, 122],
    [123, 104],
    [178, 111],
    [214, 139],
  ] as const) {
    const column = new Group();
    root.add(column);
    column.position.set(x, 0, z);
    column.rotation.y = 0.722;
    shop.add(column, mast);
    blades.push(shop.add(column, hub, 0, 46, -2.68));
  }
  return { root, blades };
}

// Each spectator has a grounded foot, a bent knee and a pair of hands shielding the eyes.
export function spectators(shop: Workshop) {
  const root = new Group();
  for (let i = 0; i < 8; i++) {
    const p = new Paint();
    const tan = i % 2 === 0 ? 0xc78352 : 0x754431;
    const deck = [0x328b93, 0xec6544, 0xfae23c, 0xd4cab1][i % 4]!;
    for (const s of [-1, 1]) {
      p.rod(tan, [0.136 * s, 0.04, 0], [0.131 * s, 0.54, -0.048], 0.052, 0.074);
      p.rod(black, [0.131 * s, 0.49, -0.048], [0.091 * s, 0.893, 0], 0.092, 0.122);
      p.rod(tan, [0.164 * s, 1.35, 0], [0.251 * s, 1.318, -0.24], 0.061);
      p.rod(tan, [0.251 * s, 1.318, -0.24], [0.139 * s, 1.592, -0.145], 0.053);
    }
    p.rod(deck, [0, 0.811, 0], [0, 1.412, 0], 0.159, 0.196);
    p.bead(0, 1.563, 0, 0.131, 0.169, 0.124, tan);
    p.bead(0, 1.672, 0, 0.156, 0.102, 0.158, black);
    const at = i < 3 ? 1.36 * i : 13.536 + 0.873 * i;
    const fan = shop.add(root, p, at, -0.046, -0.28 * cos(i));
    fan.scale.setScalar(0.934 + 0.067 * sin(i));
  }
  return root;
}
