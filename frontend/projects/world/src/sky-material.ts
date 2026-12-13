// Ibiza at sunset. All colours here are scene linear, before the renderer's tone curve.
import { float, mix, positionLocal, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl';
import { BackSide, Color, type DataTexture, MeshBasicNodeMaterial } from 'three/webgpu';
import type { CourseLook } from './course';

/** The same detail tile as the road. Three reads on the visible sky, no extra render pass. */
export function skyMaterial(
  look: CourseLook,
  sun: readonly [number, number, number],
  detail: DataTexture,
) {
  const time = uniform(0);
  const direction = positionLocal.normalize();
  const height = direction.y.max(0);
  const distance = direction.sub(vec3(...sun)).length();
  const dusk = new Color(look.haze);
  const amber = vec3(dusk.r, dusk.g, dusk.b);
  // A deeper blue away from the sun and a warm belt where the light crosses more air.
  const facing = distance.mul(-1.9).exp();
  const high = mix(vec3(0.066, 0.165, 0.37), vec3(0.44, 0.26, 0.46), facing);
  const belt = mix(vec3(0.91, 0.44, 0.42), vec3(1.8, 0.59, 0.24), facing);
  const sky = mix(belt, high, smoothstep(0.01, 0.38, height));
  const haze = mix(sky, amber.mul(1.45), height.mul(-24).exp());

  // Project onto a horizontal deck. Low clouds crowd together at the horizon.
  // Wind advects the broad bank and shears the fine edge in another direction.
  const plane = direction.xz.div(height.add(0.105));
  const wind = vec2(time.mul(0.0023), time.mul(-0.0007));
  const bank = texture(detail, plane.mul(0.19).add(wind)).g;
  const roll = texture(detail, plane.mul(0.67).add(wind.mul(2.3))).g;
  const tuft = texture(detail, plane.mul(2.85).sub(wind)).g;
  const density = bank.mul(0.55).add(roll.mul(0.31)).add(tuft.mul(0.14));
  const cloud = smoothstep(0.45, 0.56, density).mul(smoothstep(0.02, 0.095, height));
  const shade = mix(vec3(0.12, 0.13, 0.27), vec3(0.56, 0.24, 0.32), facing);
  const edge = mix(vec3(0.96, 0.49, 0.43), vec3(2.4, 0.97, 0.43), facing);
  const vapour = mix(edge, shade, smoothstep(0.48, 0.71, density));
  const air = mix(haze, vapour, cloud.mul(0.9));
  // A broad scattering lobe and a sharper aureole. The disc is part of the
  // dome so the headland, palm fronds and buildings all cut into it naturally.
  const halo = distance.mul(-5).exp().mul(1.6).add(distance.mul(-25).exp().mul(5));
  const light = vec3(1, 0.53, 0.23)
    .mul(halo)
    .mul(float(1).sub(cloud.mul(0.63)));
  const disc = smoothstep(0.036, 0.04, distance).oneMinus();
  const material = new MeshBasicNodeMaterial({ side: BackSide, fog: false, depthWrite: false });
  material.colorNode = air.add(light).add(vec3(9, 7, 4).mul(disc));
  return {
    material,
    at: (seconds: number) => {
      time.value = seconds;
    },
  };
}
