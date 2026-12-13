// The trunk and the three layers of the crown share one draw per stretch of road.
// Blender lays out a frond along U, with its midrib at V=0 and its edges at ±1.
import {
  atan,
  positionView,
  sin,
  vec2,
  abs,
  float,
  fract,
  fwidth,
  max,
  mix,
  smoothstep,
  step,
  uv,
  vertexColor,
} from 'three/tsl';
import { MeshBasicNodeMaterial, DoubleSide, MeshLambertNodeMaterial } from 'three/webgpu';

export function palmMaterial(): MeshLambertNodeMaterial {
  const u = uv().x;
  const v = float(1).sub(uv().y);
  const bark = step(u, -0.5);
  const width = abs(v);
  const rib = step(width, 0.055);
  // Paired leaflets sweep towards the tip. Close the cuts once they are subpixel.
  const pair = u.sub(width.mul(0.092)).add(v.mul(0.023)).mul(16);
  const tooth = fract(pair);
  const slit = smoothstep(0.02, 0.29, width).mul(smoothstep(0.62, 1.48, fwidth(pair)).oneMinus());
  const blade = step(slit.mul(0.69), tooth);
  const rings = fract(v.mul(6).add(fract(u.mul(9)).mul(0.25)));
  const trunk = mix(0.46, 1.4, rings).mul(mix(0.7, 1, smoothstep(0, 2, v)));
  const green = mix(0.44, 1.5, u.clamp(0, 1))
    .mul(mix(0.68, 1.12, tooth))
    .add(rib.mul(0.32));
  const foliage = vertexColor().rgb.mul(mix(green, trunk, bark));
  const material = new MeshLambertNodeMaterial({ side: DoubleSide, flatShading: true });
  material.colorNode = foliage;
  material.emissiveNode = foliage.mul(0.22);
  material.opacityNode = max(bark, max(rib, blade));
  material.alphaTest = 0.5;
  return material;
}

// In Blender each palm leaves its footprint on the nearby strips, with
// U from root to crown and V in metres perpendicular to the trunk.
export function shadeMaterial(): MeshBasicNodeMaterial {
  const run = uv().x;
  const across = float(1).sub(uv().y);
  const at = vec2(run.sub(1).mul(2.05), across.mul(0.21));
  const away = at.length();
  const angle = atan(at.y, at.x);
  const reach = sin(angle.mul(5)).mul(0.118).add(0.84);
  const shredded = sin(away.mul(71).add(sin(angle.mul(9)).mul(2.1))).mul(
    smoothstep(5, 26, positionView.z.negate()).oneMinus(),
  );
  const blades = sin(
    angle
      .mul(11)
      .add(away.mul(1.4))
      .add(sin(angle.mul(4)))
      .add(shredded.mul(0.53)),
  )
    .mul(0.5)
    .add(0.5);
  const crown = smoothstep(0.25, reach, away)
    .oneMinus()
    .mul(mix(0.11, 1, blades).mul(shredded.mul(0.27).add(0.83)))
    .max(smoothstep(0.16, 0.58, away).oneMinus().mul(0.83));
  const trunk = smoothstep(0.09, run.clamp().mul(0.46).add(0.32), abs(across))
    .oneMinus()
    .mul(smoothstep(0.83, 1, run).oneMinus())
    .mul(smoothstep(-0.01, 0.01, run));
  const fade = smoothstep(34, 72, positionView.z.negate()).oneMinus();
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    color: 0x130e2d,
    fog: false,
  });
  material.opacityNode = max(trunk.mul(0.64), crown.mul(0.74)).mul(fade);
  return material;
}
