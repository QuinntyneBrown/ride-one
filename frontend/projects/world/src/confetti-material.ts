// The finish shower follows the ride clock. Each piece carries a seeded
// phase and its signed corner so it can tumble independently in one draw.
import { cos, float, fract, positionLocal, sin, uniform, uv, vec3, vertexColor } from 'three/tsl';
import { DoubleSide, MeshBasicNodeMaterial } from 'three/webgpu';

export function confettiMaterial() {
  const material = new MeshBasicNodeMaterial({ side: DoubleSide, toneMapped: false });
  const clock = uniform(0);
  const seed = uv().x;
  const edge = float(1).sub(uv().y);
  const t = fract(clock.mul(seed.mul(0.077).add(0.165)).add(seed));
  const wind = clock.mul(2.4).add(seed.mul(45));
  const spin = wind.mul(3.6);
  const flutter = edge.mul(0.094);
  material.positionNode = positionLocal.add(
    vec3(
      sin(wind).mul(0.69).add(t.mul(0.62)),
      t
        .oneMinus()
        .mul(9.2)
        .add(flutter.mul(cos(spin))),
      cos(wind)
        .mul(0.46)
        .add(flutter.mul(sin(spin))),
    ),
  );
  material.colorNode = vertexColor().rgb.mul(cos(spin).mul(0.31).add(1.16));
  return {
    material,
    at: (seconds: number) => {
      clock.value = seconds;
    },
  };
}
