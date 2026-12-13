// Shared mipmapped grain supplies the outline of the pines and the exposed
// limestone. The land changes character as it tips towards the water.
import {
  abs,
  float,
  fract,
  max,
  mix,
  normalWorld,
  positionWorld,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  type DataTexture,
  DoubleSide,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
} from 'three/webgpu';

export function landMaterial(detail: DataTexture): MeshLambertNodeMaterial {
  const p = positionWorld;
  // Project onto the broadest face to avoid stretching on sheer cliffs.
  const axis = abs(normalWorld);
  const faceOn = mix(p.xy, p.zy, step(axis.z, axis.x));
  const coord = mix(faceOn, p.xz, step(max(axis.x, axis.z), axis.y));
  const wash = texture(detail, coord.mul(0.009));
  const chips = texture(detail, coord.mul(0.083));
  // Tilt the beds slightly and break them with the same fault lines as the scree.
  const height = p.y.add(p.x.mul(0.053)).add(wash.g.mul(8));
  const strata = fract(height.mul(0.28).add(chips.g.mul(0.43)));
  const ledge = smoothstep(0.12, 0.24, strata).mul(smoothstep(0.67, 0.99, strata).oneMinus());
  const glint = chips.r
    .mul(0.41)
    .add(ledge.mul(0.21))
    .add(wash.g.mul(0.57))
    .sub(chips.b.mul(0.47))
    .sub(0.11);
  const rock = mix(vec3(0.065, 0.036, 0.056), vec3(0.92, 0.68, 0.44), glint.clamp());
  const bush = smoothstep(0.35, 0.69, wash.g.mul(0.8).add(chips.r.mul(0.34)));
  const green = mix(vec3(0.017, 0.057, 0.038), vec3(0.34, 0.39, 0.085), bush);
  const limestone = smoothstep(0.1, 0.38, abs(normalWorld.y).oneMinus().add(chips.g.mul(0.22)));
  const face = mix(green, rock, limestone).mul(wash.r.add(0.39));
  const wet = smoothstep(0, 3.6, p.y);
  const material = new MeshLambertNodeMaterial({ flatShading: true });
  material.colorNode = face.mul(mix(0.48, 1, wet));
  material.emissiveNode = face.mul(0.18).add(vec3(0.034, 0.079, 0.105).mul(wet.oneMinus()));
  return material;
}

export function pineMaterial(detail: DataTexture): MeshBasicNodeMaterial {
  const at = vec2(uv().x.sub(0.5), float(1).sub(uv().y));
  const n = texture(detail, uv().mul(0.64).add(vertexColor().rg.mul(7.13)));
  const irregular = n.g.mul(0.11).add(n.r.mul(0.07)).sub(0.089);
  const crown = (x: number, y: number, wide: number, high: number) =>
    at.sub(vec2(x, y)).div(vec2(wide, high)).length();
  const dome = crown(-0.03, 0.79, 0.285, 0.16)
    .min(crown(0.2, 0.65, 0.26, 0.17))
    .min(crown(-0.23, 0.62, 0.205, 0.127));
  const leaves = step(dome.add(irregular.mul(7.5)), 1);
  const trunk = step(abs(at.x.add(at.y.mul(0.05))), mix(0.019, 0.007, at.y));
  const branch = step(abs(abs(at.x).sub(at.y.sub(0.34).mul(0.77))), 0.013).mul(step(0.35, at.y));
  const bark = max(trunk, branch).mul(step(at.y, 0.65));
  const shade = smoothstep(0.47, 0.97, at.y.add(irregular.mul(1.6)));
  const needles = vertexColor()
    .rgb.mul(mix(0.16, 1.14, shade))
    .mul(n.r.add(0.4))
    .add(vec3(0.16, 0.084, 0.03).mul(shade.mul(shade)));
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.5 });
  material.colorNode = mix(vec3(0.056, 0.033, 0.025), needles, leaves);
  material.opacityNode = max(leaves, bark);
  return material;
}
