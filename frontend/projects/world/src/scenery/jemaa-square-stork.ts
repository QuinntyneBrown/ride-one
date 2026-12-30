import { Group, Mesh, SphereGeometry, type MeshLambertMaterial } from 'three/webgpu';
import { MedinaParts } from './jemaa-square-model';

/** Resting white stork. The arms open out over the ledge, revealing black primary feathers. */
export function whiteStork(paint: MeshLambertMaterial) {
  const root = new Group(),
    body = new MedinaParts();
  const white = 0xfff6ed,
    bill = 0xf75a27,
    black = 0x211e2c;
  for (const s of [-1, 1]) {
    body.bar(0.082 * s, 0.033, 0.071 * s, 0.081 * s, 0.244, -0.064, 0.013, bill);
    body.bar(0.081 * s, 0.244, -0.064, 0.081 * s, 0.479, 0, 0.016, bill);
    for (let i = -1; i <= 1; i++)
      body.bar(
        0.082 * s,
        0.033,
        0.071 * s,
        0.082 * s + i * 0.061,
        0.015,
        0.071 * s + 0.14,
        0.01,
        bill,
      );
  }
  body.oval(0, 0.486, -0.066, 0.183, 0.159, 0.391, white);
  body.oval(0, 0.478, -0.37, 0.15, 0.051, 0.243, black);
  body.oval(0, 0.508, -0.39, 0.134, 0.038, 0.186, white);
  body.bar(0, 0.481, 0.118, 0, 0.694, 0.323, 0.079, white);
  body.bar(0, 0.694, 0.323, 0, 0.951, 0.239, 0.05, white);
  body.bar(0, 0.951, 0.239, 0, 1.068, 0.29, 0.046, white);
  body.oval(0, 1.057, 0.328, 0.075, 0.084, 0.112, white);
  for (const side of [-1, 1]) {
    body.oval(0.066 * side, 1.066, 0.354, 0.012, 0.018, 0.044, black);
    body.oval(0.076 * side, 1.069, 0.362, 0.004, 0.004, 0.005, white);
  }
  body.bar(0, 1.055, 0.379, 0, 1.036, 0.545, 0.029, bill);
  body.bar(0, 1.036, 0.545, 0, 1.017, 0.683, 0.014, bill);
  const base = new Mesh(body.finish(), paint);
  const shoulders: Mesh[] = [],
    wrists: Mesh[] = [];
  root.add(base);
  for (const side of [-1, 1]) {
    const inner = new MedinaParts(),
      outer = new MedinaParts();
    inner.oval(0.204 * side, 0, -0.022, 0.262, 0.067, 0.127, white);
    outer.oval(0.173 * side, 0, 0.016, 0.209, 0.043, 0.12, white);
    for (let i = 0; i < 7; i++) {
      inner.oval(
        side * (0.031 + i * 0.061),
        -0.017,
        -0.149,
        0.057,
        0.037,
        0.151 + 0.009 * i,
        i < 2 ? white : black,
      );
      inner.oval(side * (0.033 + i * 0.065), 0.021, -0.072, 0.062, 0.042, 0.135, white);
      const shape = new SphereGeometry(1, 9, 6).scale(0.051, 0.023, 0.197 + 0.004 * i);
      shape.rotateY(-side * (0.17 + i * 0.146));
      outer.add(shape, side * (0.068 + 0.073 * i), -0.02 - i * 0.001, -0.163 + 0.024 * i, black);
      outer.oval(side * (0.041 + 0.046 * i), 0.014, -0.042, 0.081, 0.029, 0.109, white);
    }
    const shoulder = new Mesh(inner.finish(), paint),
      wrist = new Mesh(outer.finish(), paint);
    shoulder.position.set(side * 0.113, 0.583, 0.079);
    wrist.position.set(side * 0.43, 0, 0.026);
    shoulder.add(wrist);
    shoulders.push(shoulder);
    wrists.push(wrist);
    root.add(shoulder);
  }
  function stretch(time: number) {
    const lift = 0.5 + 0.5 * Math.sin(1.71 * time);
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1;
      shoulders[i]!.rotation.set(
        0,
        sign * (1.283 - 0.924 * lift),
        sign * (0.219 + 0.648 * lift),
        'YXZ',
      );
      wrists[i]!.rotation.z = sign * (-0.633 + 0.245 * Math.sin(time * 1.71 - 0.608));
    }
    return shoulders[0]!.rotation.z;
  }
  return { root, base, shoulders, wrists, stretch };
}
