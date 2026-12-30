/** The parade attendant walks the side rail as the cart rolls up and back. */
import { Group } from 'three/webgpu';
import { mask, sides } from './muertos-band';
import {
  Paint,
  cream,
  orange,
  gold,
  ink,
  teal,
  plum,
  red,
  turn,
  sin,
  type Workshop,
} from './muertos-paper';

const hip = 0.835,
  ankle = 0.104,
  length = 0.403;
const stride = 1.14;

class Leg {
  private readonly thigh = new Group();
  private readonly shin = new Group();
  private readonly shoe = new Group();

  constructor(shop: Workshop, parent: Group, side: number) {
    const upper = new Paint(),
      lower = new Paint(),
      boot = new Paint();
    upper.rod(ink, [0, 0, 0], [0, -length, 0], 0.107, 0.083);
    upper.rod(cream, [0, -0.02, 0.095], [0, -0.384, 0.08], 0.023, 0.018, 5);
    lower.bead(0, 0, 0, 0.083, 0.084, 0.085, ink);
    lower.rod(ink, [0, 0, 0], [0, -length, 0], 0.081, 0.054);
    lower.rod(cream, [0, -0.019, 0.081], [0, -0.355, 0.055], 0.018, 0.011, 5);
    boot.bead(0, -0.027, 0.042, 0.086, 0.077, 0.154, plum, ink);
    boot.box(0, -0.089, 0.05, 0.153, 0.031, 0.245, gold);
    shop.add(this.thigh, upper);
    shop.add(this.shin, lower);
    shop.add(this.shoe, boot);
    this.thigh.position.set(side * 0.109, hip, 0);
    this.shin.position.y = this.shoe.position.y = -length;
    this.thigh.add(this.shin);
    this.shin.add(this.shoe);
    parent.add(this.thigh);
  }
  follow(distance: number) {
    // Equal-length thigh and shin, with the forward knee solution. In the first
    // half of each step the foot offsets the cart exactly. A cubic swing
    // matches the heel and toe speeds at both ends of the second half.
    const p = distance / stride;
    const t = (p - Math.floor(p)) * 2;
    const u = Math.max(0, t - 1);
    const z = stride * (0.5 * t - 0.25 - u * u * (3 - 2 * u));
    const down = hip - ankle - 0.128 * sin(turn * 0.5 * u) ** 2;
    const middle = -Math.atan2(z, down);
    const bend = Math.acos(Math.min(1, Math.hypot(z, down) / (2 * length)));
    this.thigh.rotation.x = middle - bend;
    this.shin.rotation.x = 2 * bend;
    this.shoe.rotation.x = -middle - bend;
  }
}

export class Guide {
  private readonly legs: Leg[];
  constructor(shop: Workshop, cart: Group) {
    const root = new Group();
    root.position.set(-1.534, 0, 0.126);
    cart.add(root);
    const p = new Paint();
    p.rings(0, 0, [
      [0.776, 0.231, 0.158, ink],
      [0.856, 0.229, 0.163, red],
      [0.956, 0.202, 0.135, red],
      [1.024, 0.198, 0.133, teal],
      [1.312, 0.262, 0.171, 0x137b78],
      [1.396, 0.229, 0.11, teal],
      [1.46, 0.083, 0.073, teal],
    ]);
    p.rod(gold, [-0.188, 1.351, 0.124], [0.195, 0.977, 0.141], 0.045, 0.039, 5, orange);
    p.rod(ink, [0, 1.34, 0], [0, 1.536, 0], 0.088);
    mask(p, 1.554, 0.162, teal);
    p.rings(0, 0, [
      [1.648, 0.33, 0.278, ink],
      [1.706, 0.326, 0.272, orange],
      [1.715, 0.16, 0.146, red],
      [1.834, 0.139, 0.128, ink],
    ]);
    p.disc(ink, 0, 1.834, 0, 0.141);
    p.flower(-0.124, 1.765, 0.143, 0.081, red);
    // A timber rail braced to the cart bed.
    p.rod(plum, [-0.297, 1.068, 0.411], [0.586, 1.068, 0.411], 0.039);
    p.rod(gold, [0.547, 0.526, 0.151], [0.547, 1.068, 0.411], 0.045);
    p.rod(plum, [0.588, 0.563, 0.672], [0.547, 1.068, 0.411], 0.034);
    for (const s of sides) {
      p.rod(teal, [s * 0.209, 1.331, 0], [s * 0.28, 1.123, 0.132], 0.097, 0.068);
      p.rod(ink, [s * 0.28, 1.123, 0.132], [s * 0.201, 1.071, 0.407], 0.069, 0.05);
      p.bead(s * 0.201, 1.071, 0.411, 0.063, 0.062, 0.066, cream);
    }
    shop.add(root, p);
    shop.shadows(root, [[0, 0]], 0.53, 0.718);
    this.legs = sides.map((s) => new Leg(shop, root, s));
  }
  follow(distance: number) {
    this.legs[0]!.follow(distance);
    this.legs[1]!.follow(distance + stride / 2);
  }
}
