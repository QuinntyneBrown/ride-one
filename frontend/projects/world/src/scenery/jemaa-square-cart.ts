import { CircleGeometry, Group, Mesh, TorusGeometry, type MeshLambertMaterial } from 'three/webgpu';
import { MedinaParts } from './jemaa-square-model';

const coat = 0x947367,
  boot = 0x382d34,
  flax = 0xecdabe,
  grass = 0x117158,
  saffron = 0xf9b84b;
const wheelRadius = 0.425,
  stride = 1.16,
  bone = 0.458;
export const cartSpeed = 1.12;

/** The axle and shafts are measured from the animal's withers. Forward is +Z. */
export function buildCart() {
  const body = new MedinaParts(),
    head = new MedinaParts(),
    wheel = new MedinaParts();
  for (const z of [0, -2.19]) {
    const shadow = new CircleGeometry(1, 16)
      .rotateX(-Math.PI / 2)
      .scale(z ? 0.721 : 0.346, 1, 0.967);
    body.add(shadow, 0, 0.017, z, 0x63392f);
  }
  body.oval(0, 0.991, -0.025, 0.293, 0.304, 0.707, coat);
  body.oval(0, 0.868, -0.05, 0.247, 0.208, 0.555, flax);
  body.oval(0, 1.051, -0.443, 0.289, 0.31, 0.346, coat);
  body.oval(0, 1.04, 0.329, 0.249, 0.285, 0.312, coat);
  body.bar(0, 1.19, -0.666, 0.025, 0.742, -0.854, 0.036, coat);
  body.oval(0.019, 0.651, -0.866, 0.044, 0.162, 0.07, boot);
  body.oval(0, 1.177, -0.125, 0.338, 0.193, 0.391, 0x992039);
  body.bar(0, 1.292, -0.15, 0, 1.51, -0.15, 0.084, grass);
  head.bar(0, -0.078, -0.084, 0, 0.308, 0.155, 0.173, coat);
  head.bar(0, 0.096, -0.076, 0, 0.448, 0.115, 0.063, boot);
  head.oval(0, 0.409, 0.222, 0.147, 0.19, 0.179, coat);
  head.bar(0, 0.411, 0.246, 0, 0.255, 0.516, 0.126, coat);
  head.oval(0, 0.241, 0.5, 0.14, 0.122, 0.128, flax);
  head.bar(0, 0.317, 0.384, 0, 0.302, 0.428, 0.14, 0x9c2726);
  head.oval(0, 0.539, 0.185, 0.109, 0.099, 0.104, boot);
  for (const s of [-1, 1]) {
    head.bar(s * 0.064, 0.48, 0.195, s * 0.139, 0.794, 0.127, 0.049, coat);
    head.bar(s * 0.077, 0.576, 0.215, s * 0.142, 0.78, 0.159, 0.028, boot);
    head.oval(s * 0.134, 0.411, 0.299, 0.027, 0.033, 0.032, 0x1b1320);
    head.oval(s * 0.063, 0.268, 0.604, 0.024, 0.016, 0.024, 0x654239);
    head.bar(s * 0.109, 0.536, 0.14, s * 0.133, 0.303, 0.417, 0.022, 0xa32822);
    head.oval(s * 0.144, 0.305, 0.415, 0.031, 0.031, 0.031, saffron);
    head.bar(s * 0.134, 0.319, 0.398, s * 0.294, -0.127, -0.19, 0.012, boot);
    body.box(s * 0.291, 1.042, -0.142, 0.058, 0.386, 0.593, 0x9e2633);
    for (let i = -2; i <= 2; i++) {
      body.box(s * 0.323, 0.962, -0.134 + i * 0.115, 0.016, 0.202, 0.042, i % 2 ? saffron : grass);
    }
    body.bar(s * 0.314, 0.973, 0.411, s * 0.54, 0.653, -2.192, 0.035, 0x985331);
    body.bar(s * 0.291, 1.188, 0.132, s * 0.317, 0.832, 0.169, 0.042, boot);
    body.bar(s * 0.29, 1.108, 0.303, s * 0.165, 0.946, 0.537, 0.047, 0x9b2b26);
    body.bar(s * 0.165, 0.946, 0.537, 0, 0.935, 0.579, 0.047, 0x9b2b26);
  }
  // Open slats reveal the sacks and bundles. Wheel, rim and spokes form a single mesh.
  body.box(0, 0.534, -2.176, 1.14, 0.143, 1.715, grass);
  body.bar(-0.788, 0.425, -2.19, 0.788, 0.425, -2.19, 0.065, boot);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      body.box(s * 0.554, 0.674 + i * 0.165, -2.184, 0.075, 0.113, 1.748, grass);
      body.box(
        0,
        0.674 + i * 0.165,
        -2.184 + s * 0.813,
        1.09,
        0.113,
        0.064,
        i === 2 ? saffron : grass,
      );
      body.box(s * 0.542, 0.819, -2.184 + 0.751 * (i - 1), 0.085, 0.654, 0.092, grass);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * 0.233,
        z = -1.668 - i * 0.534,
        y = 0.972 + (i % 2) * 0.064;
      body.oval(x, y, z, 0.272, 0.419, 0.289, i % 2 ? 0xdb873b : flax);
      body.tube(x, y + 0.394, z, 0.061, 0.141, 0.121, flax);
      body.tube(x, y + 0.359, z, 0.127, 0.123, 0.036, boot);
    }
    wheel.add(
      new TorusGeometry(wheelRadius - 0.04, 0.04, 6, 24).rotateY(Math.PI / 2),
      s * 0.677,
      0,
      0,
      boot,
    );
    wheel.add(
      new TorusGeometry(wheelRadius - 0.082, 0.026, 6, 24).rotateY(Math.PI / 2),
      s * 0.677,
      0,
      0,
      saffron,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      wheel.bar(s * 0.677, 0, 0, s * 0.677, 0.349 * Math.cos(a), 0.349 * Math.sin(a), 0.016, grass);
    }
    wheel.bar(s * 0.599, 0, 0, s * 0.766, 0, 0, 0.072, saffron);
  }
  const thigh = new MedinaParts(),
    shin = new MedinaParts(),
    hoof = new MedinaParts();
  thigh.tube(0, -bone * 0.5, 0, 0.046, 0.092, bone, coat);
  thigh.oval(0, -bone, 0, 0.055, 0.071, 0.055, coat);
  shin.tube(0, -bone * 0.5, 0, 0.034, 0.043, bone, flax);
  shin.oval(0, 0.021 - bone, 0, 0.045, 0.058, 0.045, coat);
  hoof.tube(0, -0.04, 0.012, 0.068, 0.043, 0.08, boot);
  return {
    body: body.finish(),
    head: head.finish(),
    wheel: wheel.finish(),
    thigh: thigh.finish(),
    shin: shin.finish(),
    hoof: hoof.finish(),
  };
}

export function hitchCart(parts: ReturnType<typeof buildCart>, paint: MeshLambertMaterial) {
  const root = new Group();
  const head = new Mesh(parts.head, paint),
    axle = new Mesh(parts.wheel, paint);
  head.position.set(0, 1.144, 0.403);
  axle.position.set(0, wheelRadius, -2.19);
  root.add(new Mesh(parts.body, paint), head, axle);
  // Hind then fore on the left, repeated half a stride later on the right.
  const legs = [-1, 1, -1, 1].map((end, i) => {
    const thigh = new Mesh(parts.thigh, paint),
      shin = new Mesh(parts.shin, paint),
      hoof = new Mesh(parts.hoof, paint);
    thigh.position.set(i < 2 ? -0.169 : 0.169, 0.908, end * 0.429);
    shin.position.y = hoof.position.y = -bone;
    root.add(thigh);
    thigh.add(shin);
    shin.add(hoof);
    return { thigh, shin, hoof, end };
  });
  function roll(travel: number) {
    const step = travel / stride;
    axle.rotation.x = travel / wheelRadius;
    head.rotation.x = 0.034 + 0.054 * Math.sin(step * Math.PI * 4);
    for (let i = 0; i < legs.length; i++) {
      const { thigh, shin, hoof, end } = legs[i]!;
      const phase = (step + 1 - i / 4) % 1;
      // During stance the foot retreats by exactly the distance travelled.
      // The returning hoof clears the ground and lands level on the next beat.
      const stance = 0.586;
      const swing = Math.max(0, (phase - stance) / (1 - stance));
      const reach = stride * (stance / 2 - phase + swing * swing * (3 - 2 * swing));
      const drop = 0.828 - 0.149 * Math.sin(swing * Math.PI) ** 2;
      const angle = -Math.atan2(reach, drop);
      const flex = end * Math.acos(Math.min(1, Math.hypot(drop, reach) / (2 * bone)));
      thigh.rotation.x = angle - flex;
      shin.rotation.x = 2 * flex;
      hoof.rotation.x = -angle - flex;
    }
    return legs[0]!.thigh.rotation.x;
  }
  return { root, legs, axle, roll };
}
