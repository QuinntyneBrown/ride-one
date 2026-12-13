// The trunk and the three layers of the crown share one draw per stretch of road.
// Blender lays out a frond along U, with its midrib at V=0 and its edges at ±1.
import { abs, float, fract, fwidth, max, mix, smoothstep, step, uv, vertexColor } from 'three/tsl';
import { DoubleSide, MeshLambertNodeMaterial } from 'three/webgpu';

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
