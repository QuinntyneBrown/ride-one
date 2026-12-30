import {
  atan,
  cameraPosition,
  mix,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  BackSide,
  type Camera,
  Vector3,
  type DataTexture,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  SRGBColorSpace,
  type Texture,
} from 'three/webgpu';

// The far point of the Scotland District is at 54.5% of the panorama. Compass
// bearings stay fixed through the bends. Only the nearby water moves with parallax.
const SPAN = 3.4;
const CENTRE = 0.46;
const HEADLAND_BEARING = (0.545 - CENTRE) * SPAN;
export class BathshebaCoast {
  constructor(private readonly photo: Texture) {
    photo.colorSpace = SRGBColorSpace;
  }

  private readonly point = new Vector3();
  headlandX(camera: Camera): number {
    return this.point
      .set(Math.cos(HEADLAND_BEARING) * 1000, 0, Math.sin(HEADLAND_BEARING) * 1000)
      .add(camera.position)
      .project(camera).x;
  }

  private horizon() {
    const ray = positionWorld.sub(cameraPosition).normalize();
    const u = atan(ray.z, ray.x).div(SPAN).add(CENTRE);
    return texture(this.photo, vec2(u, ray.y.add(0.252))).rgb;
  }

  sky() {
    const material = new MeshBasicNodeMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    material.colorNode = this.horizon();
    return { material, at: null };
  }

  ocean(detail: DataTexture) {
    const material = new MeshBasicNodeMaterial({ toneMapped: false, fog: false });
    const seconds = uniform(0);
    const p = positionWorld.xz;
    const crest = texture(detail, p.mul(vec2(0.035, 0.12)).add(vec2(0, seconds.mul(0.04)))).r;
    const chop = texture(detail, p.mul(vec2(0.24, 0.68)).sub(vec2(seconds.mul(0.1), 0))).g;
    const pool = mix(vec3(0.008, 0.155, 0.24), vec3(0.035, 0.56, 0.49), crest.mul(chop).mul(1.7));
    const distance = cameraPosition.sub(positionWorld).length();
    material.colorNode = mix(pool, this.horizon(), smoothstep(35, 155, distance));
    return {
      material,
      at: (time: number) => {
        seconds.value = time;
      },
    };
  }

  pasture(detail: DataTexture) {
    const material = new MeshLambertNodeMaterial({ flatShading: true });
    const p = positionWorld.xz.add(positionWorld.y.mul(vec2(0.61, 0.73)));
    const blades = texture(detail, p.mul(0.83)).r;
    const clumps = texture(detail, p.mul(0.18)).g;
    const slope = texture(detail, p.mul(0.022)).r;
    material.colorNode = vertexColor().rgb.mul(
      blades.mul(0.7).add(clumps.mul(0.63)).add(slope.mul(0.5)).add(0.04),
    );
    return material;
  }
}
