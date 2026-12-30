import {
  cameraPosition,
  distance,
  mix,
  positionWorld,
  normalWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  Box3,
  Vector3,
  type Camera,
  MirroredRepeatWrapping,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three/webgpu';
import type { Course } from './course';
import { rimVisitors } from './grandcanyon-landmarks';
import { canvasTexture, seeded } from './world-kit';

/** Desert View Drive's moving shuttle and the cloud shadows that cross the canyon's terraces. */
export function desertViewDrive(course: Course) {
  const group = new Group(),
    owned: { dispose(): void }[] = [];
  const grain = new TextureLoader().load('courses/grandcanyon-strata.webp');
  grain.colorSpace = SRGBColorSpace;
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.anisotropy = 4;
  const shadowOffset = uniform(0),
    cliff = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  const light = sin(positionWorld.x.mul(0.0028).add(positionWorld.z.mul(0.004)).add(shadowOffset))
    .mul(0.216)
    .add(0.886);
  const sunlight = normalWorld
    .dot(vec3(-0.71, 0.55, -0.43))
    .mul(0.568)
    .add(0.797);
  const relief = texture(grain)
    .rgb.mul(2.065)
    .add(0.077)
    .mul(vertexColor().rgb)
    .mul(light)
    .mul(sunlight);
  cliff.colorNode = mix(
    relief,
    vec3(0.347, 0.204, 0.206),
    smoothstep(590, 4850, distance(cameraPosition, positionWorld)).mul(0.343),
  );
  owned.push(grain, cliff);
  const photograph = new TextureLoader().load('courses/grandcanyon-north-rim.webp');
  photograph.colorSpace = SRGBColorSpace;
  photograph.wrapS = MirroredRepeatWrapping;
  photograph.anisotropy = 4;
  const far = new MeshBasicMaterial({ map: photograph, fog: false, side: DoubleSide });
  const stone = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false });
  const river = new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide });
  owned.push(photograph, far, stone, river);
  const marks = new Map<string, Vector3>(),
    projected = new Vector3();
  function landmark(kind: string, mesh: Mesh) {
    if (!['GrandviewTemple', 'Watchtower', 'ColoradoBend'].includes(kind)) return;
    const box = new Box3().setFromObject(mesh, true),
      target = box.getCenter(new Vector3());
    target.y = kind === 'ColoradoBend' ? box.max.y : box.max.y - (kind === 'Watchtower' ? 6 : 16);
    const prev = marks.get(kind);
    if (!prev || target.y > prev.y) marks.set(kind, target);
  }
  function screenX(kind: string, camera: Camera) {
    const target = marks.get(kind);
    if (!target) return Infinity;
    projected.copy(target).project(camera);
    return Math.abs(projected.z) <= 1 ? projected.x : Infinity;
  }
  const landmarks = rimVisitors(course, group);
  owned.push(landmarks);
  const cloudTexture = canvasTexture(512, 180, (g) => {
    const rng = seeded(2130);
    g.clearRect(0, 0, 512, 180);
    for (let i = 0; i < 130; i++) {
      const x = 58 + rng() * 394,
        y = 80 + rng() * 43,
        r = 13 + rng() * 42;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(252,223,186,.34)');
      grad.addColorStop(0.46, 'rgba(232,211,196,.23)');
      grad.addColorStop(1, 'rgba(181,168,177,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const vapour = new MeshBasicMaterial({
    map: cloudTexture,
    opacity: 0.29,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const cloudGeometry = new PlaneGeometry(735, 157);
  owned.push(cloudTexture, vapour, cloudGeometry);
  const banks = Array.from({ length: 10 }, (_, i) => {
    const anchor = course.place(650 + i * 1340, -660 - (i % 3) * 130);
    const mesh = new Mesh(cloudGeometry, vapour);
    mesh.rotation.y = anchor.heading + 0.34;
    group.add(mesh);
    return { mesh, anchor, phase: i * 1.88 };
  });
  const state = {
    shuttleMetres: 0,
    cloudShadow: 0,
    templeX: Infinity,
    towerX: Infinity,
    riverX: Infinity,
  };
  function update(seconds: number, metres: number, reduced: boolean) {
    const t = reduced ? 0 : seconds;
    shadowOffset.value = t * 0.043;
    state.cloudShadow = shadowOffset.value;
    state.shuttleMetres = landmarks.update(t, metres);
    for (const { mesh, anchor, phase } of banks) {
      mesh.position.set(
        anchor.x + 19 * Math.sin(t * 0.02 + phase),
        anchor.y + 152 + 15 * Math.sin(phase),
        anchor.z,
      );
    }
  }
  update(0, 0, false);
  return {
    group,
    landmark,
    landmarks,
    measure(camera: Camera) {
      state.riverX = screenX('ColoradoBend', camera);
      state.templeX = screenX('GrandviewTemple', camera);
      state.towerX = screenX('Watchtower', camera);
      return Object.assign(state, landmarks.report());
    },
    update,
    materials: {
      CanyonStrata: cliff,
      GrandviewTemple: cliff,
      Watchtower: stone,
      FarRim: far,
      ColoradoBend: river,
    },
    dispose() {
      group.removeFromParent();
      for (const item of owned) item.dispose();
      group.clear();
    },
  };
}
