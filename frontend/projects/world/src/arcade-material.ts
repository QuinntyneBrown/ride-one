// One panel per frontage and storey. One arch per metre of texture space.
// Negative U selects the round sunset sign or a potted planting.
import {
  abs,
  float,
  fract,
  max,
  mix,
  positionWorld,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { type DataTexture, DoubleSide, MeshBasicNodeMaterial } from 'three/webgpu';

export function arcadeMaterial(detail: DataTexture): MeshBasicNodeMaterial {
  const u = uv().x;
  const x = fract(u).sub(0.5);
  const y = float(1).sub(uv().y);
  const tile = vec2(x, y);
  const n = texture(detail, uv().mul(0.47));
  const vine = texture(detail, positionWorld.xz.mul(0.072).add(tile.mul(0.19)));
  const radius = vec2(x, y.sub(0.4).max(0)).length();
  const arch = step(0.401, radius);
  const reveal = smoothstep(0.394, 0.445, radius);
  const stone = mix(vec3(0.98, 0.31, 0.058), vec3(0.84, 0.66, 0.56), reveal).mul(
    n.r.mul(0.48).add(0.65),
  );
  const tiles = step(0.044, abs(y.sub(0.102)));
  const trim = mix(vec3(0.017, 0.086, 0.139), stone, tiles);
  const cascade = vine.g.mul(0.35).add(n.r.mul(0.23)).add(y).add(abs(x).mul(0.36));
  const hanging = step(1.14, cascade);
  const head = vec2(x, y.sub(0.32).mul(0.77)).length().add(n.r.mul(0.18));
  const pot = step(u, -2.5);
  const flower = mix(
    vec3(0.039, 0.12, 0.039),
    vec3(0.84, 0.025, 0.162),
    smoothstep(0.41, 0.55, n.g),
  ).mul(n.r.mul(1.21).add(vine.r.mul(0.72)));
  const foliage = mix(hanging, 1, pot);
  const surface = mix(trim, flower, foliage);
  const mask = mix(max(arch, hanging), step(head, 0.48), pot);
  // The disc and its broken reflection are luminous even without bloom.
  const disc = vec2(x, y.sub(0.5)).length();
  const bands = step(0.29, fract(y.mul(12)));
  const sun = step(disc, 0.34).mul(max(step(0.53, y), bands));
  const ring = step(0.42, disc);
  const colour = mix(vec3(1, 0.037, 0.21), vec3(1, 0.63, 0.086), smoothstep(0.25, 0.8, y));
  const badge = mix(vec3(0.046, 0.012, 0.09), colour.mul(2.8), max(sun, ring));
  const sign = step(u, -0.5).mul(pot.oneMinus());
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, alphaTest: 0.5 });
  material.colorNode = mix(surface, badge, sign);
  material.opacityNode = mix(mask, step(disc, 0.47), sign);
  return material;
}
