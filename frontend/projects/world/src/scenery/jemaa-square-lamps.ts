import { Mesh, TorusGeometry, type MeshBasicMaterial } from 'three/webgpu';
import { MedinaParts } from './jemaa-square-model';

/** A drop cluster on one suspension ring. Tiny panes interrupt the curved ribs. */
export function medinaLamps(light: MeshBasicMaterial) {
  const parts = new MedinaParts();
  const edge = 0x632e1e,
    metal = 0xc08036;
  parts.add(new TorusGeometry(0.082, 0.022, 6, 12), 0, -0.06, 0, edge);
  parts.bar(-0.576, -0.428, 0, 0.576, -0.428, 0, 0.031, edge);
  for (const i of [-1, 0, 1]) {
    const x = i * 0.547,
      y = -1.385 + 0.239 * Math.abs(i) + 0.102 * i;
    const colour = i === 0 ? 0xffb84d : i < 0 ? 0xff6527 : 0xffcd76;
    parts.bar(0, -0.122, 0, x, -0.438, 0, 0.018, edge);
    parts.bar(x, -0.434, 0, x, y + 0.411, 0, 0.018, edge);
    const profile = [
      [0.035, 0.495],
      [0.099, 0.378],
      [0.151, 0.33],
      [0.224, 0.016],
      [0.19, -0.175],
      [0.103, -0.263],
      [0.053, -0.348],
      [0.014, -0.426],
    ] as const;
    for (let j = 1; j < profile.length; j++) {
      const [ru, zu] = profile[j - 1]!,
        [rl, zl] = profile[j]!;
      parts.tube(x, y + (zu + zl) / 2, 0, rl, ru, zu - zl, j === 3 || j === 4 ? colour : metal, 16);
      if (j === 1 || j === 2 || j === 5)
        parts.tube(x, y + zl, 0, rl + 0.015, rl + 0.015, 0.041, edge, 16);
      for (let u = 0; u < 12; u++) {
        const a = (u * Math.PI) / 6,
          dx = Math.cos(a),
          dz = Math.sin(a);
        parts.bar(x + ru * dx, y + zu, ru * dz, x + rl * dx, y + zl, rl * dz, 0.014, edge);
        if (j === 3) {
          const theta = a + Math.PI / 12;
          const cx = x + 0.194 * Math.cos(theta),
            cz = 0.194 * Math.sin(theta);
          parts.oval(cx, y + 0.166, cz, 0.023, 0.051, 0.023, 0xfff9ce);
        }
      }
    }
  }
  return new Mesh(parts.finish(), light);
}
