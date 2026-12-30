import { Group, Mesh, TorusGeometry, type MeshLambertMaterial } from 'three/webgpu';
import { MedinaParts } from './jemaa-square-model';

const brass = 0xeab457,
  metal = 0xd6dbde,
  skin = 0xb46745,
  coat = 0xfff1cf;

/** A working counter seen from the aisle. Y is up and the customer stands on positive Z. */
export function medinaCounter(paint: MeshLambertMaterial, tea: boolean) {
  const root = new Group(),
    counter = new MedinaParts(),
    arm = new MedinaParts();
  const apr = tea ? 0x156e62 : 0x992936,
    wood = 0x613736;
  for (const x of [-1.33, 1.33]) {
    for (const z of [-0.45, 0.84]) counter.bar(x, 0, z, x, 2.55, z, 0.047, wood);
    counter.bar(x, 1.9, 0.84, x, 2.61, 0.24, 0.043, brass);
  }
  counter.box(0, 0.4, 0.54, 2.6, 0.8, 0.68, apr);
  counter.box(0, 0.83, 0.54, 2.86, 0.08, 0.9, metal);
  counter.box(0, 0.4, 0.9, 2.45, 0.52, 0.06, wood);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.33;
    for (const edge of [-1, 1]) {
      counter.bar(x, 0.55, 0.945, x + edge * 0.145, 0.4, 0.945, 0.025, brass);
      counter.bar(x, 0.25, 0.945, x + edge * 0.145, 0.4, 0.945, 0.025, brass);
    }
    counter.oval(x, 0.4, 0.945, 0.065, 0.065, 0.026, apr);
  }
  for (let j = -7; j <= 7; j++) {
    const x = j * 0.2,
      colour = j % 2 === 0 ? apr : coat;
    counter.box(x, 2.46, 0.18, 0.205, 0.1, 1.89, colour);
    counter.box(x, 2.32, 1.1, 0.2, 0.18, 0.06, colour);
    counter.oval(x, 2.24, 1.1, 0.1, 0.096, 0.036, colour);
  }
  // Cuffed tunic, sash, cloth hat and profile.
  counter.tube(0, 0.81, 0, 0.235, 0.18, 0.53, coat);
  counter.oval(0, 1.35, 0, 0.259, 0.172, 0.151, coat);
  counter.box(0, 0.995, 0.194, 0.365, 0.564, 0.04, apr);
  counter.bar(-0.15, 1.38, 0.119, 0.15, 1.38, 0.119, 0.028, apr);
  counter.tube(0, 1.504, 0, 0.08, 0.073, 0.125, skin);
  counter.oval(0, 1.678, 0.032, 0.126, 0.165, 0.125, skin);
  counter.oval(0, 1.71, -0.014, 0.133, 0.135, 0.116, 0x362029);
  counter.oval(0, 1.655, 0.151, 0.026, 0.032, 0.027, skin);
  for (const s of [-1, 1]) {
    counter.oval(0.13 * s, 1.65, 0.012, 0.026, 0.033, 0.031, skin);
    counter.oval(0.05 * s, 1.691, 0.153, 0.012, 0.01, 0.012, 0x30212a);
    counter.bar(0.026 * s, 1.72, 0.152, 0.085 * s, 1.717, 0.136, 0.008, 0x30212a);
  }
  counter.tube(0, 1.819, 0.013, 0.144, 0.126, 0.105, tea ? 0x9e313d : coat);
  counter.tube(0, 1.772, 0.013, 0.15, 0.15, 0.035, tea ? brass : metal);
  counter.bar(0.174, 1.381, 0, 0.338, 1.17, 0.083, 0.088, coat);
  counter.bar(0.338, 1.17, 0.083, 0.16, 1.07, 0.417, 0.059, coat);
  counter.oval(0.16, 1.07, 0.417, 0.062, 0.081, 0.085, skin);
  const elbowX = tea ? -0.37 : -0.33,
    elbowY = tea ? 1.445 : 1.217;
  counter.bar(-0.17, 1.374, 0, elbowX, elbowY, 0.14, 0.093, coat);
  counter.oval(elbowX, elbowY, 0.14, 0.092, 0.092, 0.092, coat);
  arm.bar(0, 0, 0, -0.11, 0, 0.246, 0.078, coat);
  arm.bar(-0.11, 0, 0.246, -0.15, 0, 0.34, 0.046, skin);
  arm.oval(-0.15, 0, 0.34, 0.064, 0.058, 0.066, skin);
  if (tea) {
    // The curved pouring spout stays over the centre of the tray as the elbow lifts.
    arm.add(new TorusGeometry(0.084, 0.012, 6, 12), -0.146, 0.04, 0.36, metal);
    arm.oval(-0.025, 0.017, 0.381, 0.108, 0.107, 0.099, metal);
    arm.tube(-0.025, 0.115, 0.381, 0.095, 0.042, 0.061, metal);
    arm.oval(-0.025, 0.16, 0.381, 0.026, 0.035, 0.026, brass);
    arm.bar(0.06, 0.01, 0.38, 0.144, 0.077, 0.382, 0.021, metal);
    arm.bar(0.144, 0.077, 0.382, 0.205, 0.08, 0.382, 0.017, metal);
    for (const x of [-0.88, -0.27, 0.83]) {
      counter.tube(x, 0.905, 0.575, 0.255, 0.282, 0.054, brass, 16);
      for (const offset of [-0.12, 0, 0.12]) {
        counter.tube(x + offset, 1.012, 0.57, 0.034, 0.051, 0.155, 0xffb23b);
        counter.tube(x + offset, 1.089, 0.57, 0.052, 0.052, 0.015, metal);
      }
    }
    counter.bar(0.16, 1.07, 0.417, 0.56, 1.121, 0.56, 0.012, brass);
  } else {
    // Woven hand fan with contrasting bamboo ribs.
    arm.bar(-0.15, 0, 0.34, -0.195, 0, 0.73, 0.022, wood);
    arm.oval(-0.188, 0, 0.63, 0.147, 0.023, 0.201, 0xf5af4b);
    for (let j = -2; j <= 2; j++)
      arm.bar(
        -0.167,
        0.022,
        0.45,
        -0.185 + 0.053 * j,
        0.021,
        0.793 - 0.028 * Math.abs(j),
        0.008,
        wood,
      );
    counter.box(-0.49, 0.904, 0.615, 1.25, 0.095, 0.633, 0x302327);
    counter.box(-0.49, 0.96, 0.615, 1.19, 0.04, 0.606, 0xff5924);
    for (let i = 0; i < 9; i++) {
      const x = -0.99 + 0.123 * i;
      counter.bar(x, 1.02, 0.237, x, 1.042, 1.069, 0.018, wood);
      for (let j = 0; j < 4; j++)
        counter.box(
          x,
          1.043,
          0.39 + j * 0.128,
          0.108,
          0.079,
          0.102,
          [0xac4823, 0xe39349, 0x9a2733, 0x885631][(i + j) % 4]!,
        );
    }
    for (const x of [0.483, 0.986]) {
      counter.tube(x, 0.916, 0.6, 0.183, 0.239, 0.1, metal);
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++)
          counter.oval(
            x + j * 0.103,
            0.975,
            0.6 + i * 0.097,
            0.061,
            0.068,
            0.06,
            x > 0.6 ? 0xfab54a : 0xd63424,
          );
    }
    counter.bar(0.16, 1.07, 0.417, -0.04, 1.061, 0.679, 0.012, metal);
  }
  const base = new Mesh(counter.finish(), paint),
    hand = new Mesh(arm.finish(), paint);
  hand.position.set(elbowX, elbowY, 0.14);
  root.add(base, hand);
  return { root, hand, base };
}
