import {
  cos,
  mix,
  positionWorld,
  positionLocal,
  sin,
  texture,
  uniform,
  uv,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  BackSide,
  Box3,
  type Camera,
  DoubleSide,
  type Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three/webgpu';
import type { Course } from './course';
import { CanyonLife } from './hoover-landmarks';
import { clockTexture, damFaceTexture, terrazzoTexture } from './hoover-textures';

export function blackCanyon(course: Course) {
  const rock = new TextureLoader().load('courses/hoover-volcanic-rock.webp');
  rock.wrapS = rock.wrapT = RepeatWrapping;
  rock.colorSpace = SRGBColorSpace;
  rock.anisotropy = 4;
  const cliff = new MeshBasicNodeMaterial({ side: DoubleSide });
  // Blend three projections in proportion to the slope of the cut. A
  // horizontal sampler alone pulls the stone into streaks on a vertical face.
  const axis = positionWorld.dFdx().cross(positionWorld.dFdy()).normalize().abs().pow(2);
  const grain = texture(rock, positionWorld.zy.mul(0.187))
    .rgb.mul(axis.x)
    .add(texture(rock, positionWorld.xz.mul(0.187)).rgb.mul(axis.y))
    .add(texture(rock, positionWorld.xy.mul(0.187)).rgb.mul(axis.z));
  const strata = texture(rock, positionWorld.xz.mul(0.013)).r;
  const mineral = vertexColor().rgb;
  const shade = grain.mul(2.26).add(strata.mul(1.56)).add(0.188);
  // Pale shoreline deposits use the same relief at a lower contrast.
  cliff.colorNode = mineral.mul(
    mix(shade, shade.mul(0.34).add(0.68), mineral.g.sub(0.34).mul(3.5).clamp(0, 1)),
  );
  const landscape = new TextureLoader().load('courses/hoover-boulder-basin.webp');
  landscape.flipY = false;
  landscape.colorSpace = SRGBColorSpace;
  const distant = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const skyline = texture(landscape, uv());
  distant.colorNode = mix(skyline.rgb, vec3(0.48, 0.53, 0.57), 0.26);
  distant.opacityNode = skyline.a;
  const clearSky = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  const height = positionLocal.normalize().y.max(0).pow(0.366);
  clearSky.colorNode = mix(vec3(0.47, 0.702, 0.901), vec3(0.018, 0.153, 0.546), height);
  const clock = uniform(0);
  const water = new MeshBasicNodeMaterial({ side: DoubleSide });
  const waves = sin(
    positionWorld.x
      .mul(0.32)
      .add(clock.mul(0.49))
      .add(sin(positionWorld.z.mul(0.14))),
  );
  const reflection = cos(
    positionWorld.z
      .mul(0.404)
      .sub(clock.mul(0.68))
      .add(cos(positionWorld.x.mul(0.53))),
  )
    .mul(waves)
    .max(0)
    .pow(7);
  water.colorNode = vertexColor()
    .rgb.mul(waves.mul(0.09).add(1))
    .add(vec3(0.09, 0.14, 0.14).mul(reflection));
  const heat = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  heat.colorNode = vec3(0.52, 0.61, 0.66);
  heat.opacityNode = sin(
    positionWorld.x
      .mul(0.54)
      .add(clock.mul(1.3))
      .add(sin(positionWorld.z.mul(0.37))),
  )
    .mul(0.5)
    .add(0.5)
    .pow(3)
    .mul(0.23);
  const stone = damFaceTexture();
  stone.wrapS = stone.wrapT = RepeatWrapping;
  const face = new MeshBasicMaterial({ map: stone, side: DoubleSide });
  const dial = clockTexture();
  const stars = terrazzoTexture();
  const clockFace = new MeshBasicMaterial({ map: dial, side: DoubleSide });
  const plaza = new MeshBasicMaterial({ map: stars, side: DoubleSide });
  const painted = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const landmarks = new CanyonLife(course);
  const marks = new Map<string, Vector3>();
  const projected = new Vector3();
  function screenX(name: string, camera: Camera) {
    const point = marks.get(name);
    if (!point) return Infinity;
    projected.copy(point).project(camera);
    return Math.abs(projected.z) <= 1 && Math.abs(projected.y) <= 1 ? projected.x : Infinity;
  }
  return {
    landmarks,
    group: landmarks.group,
    sky: {
      material: clearSky,
      at() {
        /* cloudless desert sky */
      },
    },
    materials: {
      BlackCanyon: cliff,
      CanyonCrags: cliff,
      MeadWater: water,
      BypassArch: painted,
      IntakeCrown: painted,
      DamClocks: clockFace,
      Terrazzo: plaza,
      DamFace: face,
      BoulderBasin: distant,
      RoadShimmer: heat,
    },
    lookAcross(metres: number) {
      const view = (centre: number, width: number) => Math.exp(-(((metres - centre) / width) ** 2));
      return (
        -2.1 * view(4340, 145) +
        3.95 * view(4910, 100) -
        3.55 * view(5090, 62) +
        3.8 * view(10630, 167)
      );
    },
    landmark(name: string, mesh: Mesh) {
      if (name !== 'BypassArch' && name !== 'IntakeCrown') return;
      const box = new Box3().setFromObject(mesh, true);
      const point = box.getCenter(new Vector3());
      point.y = box.max.y - (name === 'BypassArch' ? 10 : 1);
      marks.set(name, point);
    },
    update(seconds: number, metres: number) {
      clock.value = seconds;
      landmarks.update(seconds, metres);
    },
    report(camera: Camera) {
      return {
        ...landmarks.report(),
        heatPhase: clock.value,
        archX: screenX('BypassArch', camera),
        intakeX: screenX('IntakeCrown', camera),
      };
    },
    dispose() {
      marks.clear();
      landmarks.dispose();
      for (const item of [
        rock,
        cliff,
        landscape,
        distant,
        water,
        heat,
        stone,
        face,
        dial,
        stars,
        clockFace,
        plaza,
        painted,
      ])
        item.dispose();
    },
  };
}
