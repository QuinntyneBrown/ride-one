import { Group } from 'three/webgpu';
import {
  Paint,
  face,
  coat,
  bright,
  ink,
  cream,
  red,
  walnut,
  sides,
  turn,
  sin,
  cos,
  PI,
  type Workshop,
} from './montmartre-figures';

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
    lower.bead(0, 0, 0, 0.083, 0.084, 0.085, ink);
    lower.rod(ink, [0, 0, 0], [0, -length, 0], 0.081, 0.054);
    boot.bead(0, -0.027, 0.042, 0.086, 0.077, 0.154, walnut, ink);
    boot.box(0, -0.089, 0.05, 0.153, 0.031, 0.245, ink);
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
    // half of each step the foot offsets the body's travel. A cubic swing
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

export class Waiter {
  readonly root = new Group();
  private readonly legs: Leg[];
  private readonly body = new Group();
  constructor(shop: Workshop) {
    this.root.add(this.body);
    this.body.position.y = 1.493;
    this.legs = sides.map((s) => new Leg(shop, this.root, s));
    const p = new Paint();
    coat(p, ink, cream);
    face(p, 0xac6841, ink);
    p.face(bright, [-0.128, -0.069, 0.122], [0.128, -0.069, 0.122], [0, -0.422, 0.179]);
    p.box(0, -0.132, 0.168, 0.112, 0.046, 0.033, red);
    p.box(0, -0.517, 0.164, 0.4, 0.087, 0.043, cream);
    p.box(0.033, -0.69, 0.179, 0.36, 0.274, 0.036, bright);
    p.rod(bright, [0.217, -0.161, 0], [0.296, -0.421, 0.024], 0.087, 0.066);
    p.rod(bright, [0.296, -0.421, 0.024], [0.266, -0.607, 0.232], 0.071, 0.048);
    p.bead(0.253, -0.626, 0.241, 0.054, 0.08, 0.058, 0xac6841);
    p.rod(bright, [-0.21, -0.162, 0], [-0.291, -0.409, 0], 0.092, 0.068);
    p.rod(bright, [-0.291, -0.409, 0], [-0.513, -0.302, 0.184], 0.075, 0.044);
    p.bead(-0.536, -0.283, 0.221, 0.078, 0.047, 0.102, 0xac6841);
    // This tray rests on the hand and stays level through the turn.
    p.rings(-0.528, 0.19, [
      [-0.264, 0.002, 0.002, ink],
      [-0.252, 0.286, 0.286, ink],
      [-0.227, 0.301, 0.301, bright],
      [-0.213, 0.003, 0.003, cream],
    ]);
    for (const side of sides) {
      const x = -0.528 + 0.129 * side;
      p.disc(bright, x, -0.21, 0.18, 0.102);
      p.rings(x, 0.18, [
        [-0.213, 0.042, 0.042, red],
        [-0.122, 0.076, 0.076, bright],
      ]);
      p.disc(walnut, x, -0.121, 0.18, 0.075);
      p.bead(x + 0.075, -0.159, 0.18, 0.023, 0.025, 0.021, bright);
    }
    shop.add(this.body, p);
    shop.shadows(this.root, [[0, 0]], 0.43, 0.428);
  }

  update(time: number) {
    const t = time * 0.513;
    const forward = cos(t);
    const turnBlend = Math.min(1, Math.max(0, (0.361 - forward) / 0.722));
    const travel = 2 * stride * sin(t);
    this.root.rotation.y = PI * turnBlend * turnBlend * (3 - 2 * turnBlend);
    // Reverse on an exact stride boundary to avoid a jump in the legs.
    this.legs.forEach((leg, i) => leg.follow((forward > 0 ? -travel : travel) + (i * stride) / 2));
    this.body.position.y = 1.493 + Math.abs(sin((travel * turn) / stride)) * 0.019;
    return travel;
  }
}
