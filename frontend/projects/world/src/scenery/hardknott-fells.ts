import {
  smoothstep,
  mix,
  modelScale,
  positionLocal,
  positionWorld,
  sin,
  texture,
  uniform,
  uv,
  vec3,
  vertexColor,
} from 'three/tsl';
import {
  Box3,
  Matrix4,
  Object3D,
  SRGBColorSpace,
  TextureLoader,
  type Camera,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  Vector3,
} from 'three/webgpu';
import {
  brackenTexture,
  cloudTexture,
  eskdaleWarnings,
  passBoards,
  lastRamp,
} from './hardknott-textures';

import type { Course, CoursePlace } from './course';

export function hardknottFells(course: Course) {
  let ewe: Mesh | undefined;
  const initial = new Matrix4(),
    pose = new Object3D(),
    spot = course.place(5304);
  let lane = 0;
  const time = uniform(0);
  const wind = uniform(0);
  const turf = new TextureLoader().load('courses/hardknott-fell.webp');
  turf.wrapS = turf.wrapT = RepeatWrapping;
  turf.colorSpace = SRGBColorSpace;
  turf.anisotropy = 4;
  const grass = brackenTexture();
  grass.wrapS = grass.wrapT = RepeatWrapping;
  const fell = new MeshBasicNodeMaterial({ side: DoubleSide });
  const grain = texture(grass, positionWorld.xz.mul(0.068)).g;
  const shadow = sin(positionWorld.x.mul(0.0027).add(positionWorld.z.mul(0.0043)).add(wind))
    .mul(0.065)
    .add(0.98);
  const crossingCentre = uniform(new Vector3());
  const delta = positionWorld.xz.sub(crossingCentre.xz);
  const forward = vec3(Math.cos(spot.heading), 0, -Math.sin(spot.heading)).xz;
  const along = delta.dot(forward);
  const penumbra = smoothstep(0.015, 0.58, delta.dot(delta).sub(along.mul(along).mul(0.49)))
    .mul(0.8)
    .add(0.2);
  // Break up the grid of repeats across a long bare slope.
  const warp = sin(positionWorld.zx.mul(0.043))
    .mul(0.47)
    .add(sin(positionWorld.xz.mul(0.079).add(positionWorld.y.mul(0.087))).mul(0.36));
  const rough = texture(turf, positionWorld.xz.mul(0.135).add(warp)).rgb;
  // Skew the long repeats along the flanks. Two horizontal projections
  // alone stretch into pale squares over the steepest cuttings.
  const bank = positionWorld.xz.add(positionWorld.y.mul(0.63));
  const distanceGrain = texture(turf, bank.mul(0.023).sub(warp)).r;
  const wash = sin(bank.x.mul(0.144).add(warp.y.mul(2.7)).add(bank.y.mul(0.23))).add(
    sin(bank.x.mul(0.238).sub(warp.x.mul(1.7)).sub(bank.y.mul(0.072))),
  );
  const russet = smoothstep(-1.6, 1.63, wash);
  const variation = mix(vec3(0.76, 0.82, 0.75), vec3(1.22, 1.14, 1.11), russet);
  fell.colorNode = vertexColor()
    .rgb.mul(rough.mul(1.9).add(0.48))
    .mul(grain.mul(0.31).add(0.96))
    .mul(variation)
    .mul(distanceGrain.mul(0.42).add(0.88))
    .mul(penumbra)
    .mul(shadow);
  const remote = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  remote.colorNode = vertexColor()
    .rgb.mul(
      texture(turf, bank.mul(0.0067).add(warp.mul(0.51)))
        .r.mul(0.51)
        .add(0.88),
    )
    .mul(shadow);
  const head = new MeshBasicNodeMaterial({ side: DoubleSide });
  head.positionNode = positionLocal.add(
    vec3(
      0,
      sin(time.add(uv().y.mul(6)))
        .mul(0.15)
        .mul(uv().x)
        .div(vec3(modelScale).y),
      0,
    ),
  );
  head.colorNode = vertexColor().rgb;
  const vapour = cloudTexture();
  const mist = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  mist.positionNode = positionLocal.add(vec3(sin(wind).mul(56).div(vec3(modelScale).x), 0, 0));
  mist.colorNode = vec3(0.81, 0.84, 0.84);
  const fringe = smoothstep(0, 0.21, uv().y).mul(smoothstep(0, 0.22, uv().y.oneMinus()));
  mist.opacityNode = texture(vapour, uv()).a.mul(fringe).mul(0.39);
  const triangle = eskdaleWarnings(),
    plate = passBoards(),
    advisory = lastRamp();
  for (const sign of [triangle, plate, advisory]) sign.flipY = false;
  const signs = [triangle, plate, advisory].map(
    (map) => new MeshBasicMaterial({ map, alphaTest: 0.4, side: DoubleSide }),
  );
  const stone = new MeshBasicNodeMaterial({ side: DoubleSide });
  const cleft = texture(turf, positionWorld.xz.mul(0.9).add(positionWorld.y.mul(1.4))).r;
  stone.colorNode = vertexColor().rgb.mul(cleft.mul(1.26).add(0.27));
  const panoramas = ['eskdale', 'scafell'].map((name) => {
    const map = new TextureLoader().load('courses/hardknott-' + name + '.webp');
    map.flipY = false;
    map.colorSpace = SRGBColorSpace;
    const material = new MeshBasicNodeMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    material.colorNode = mix(texture(map, uv()).rgb, vec3(0.44, 0.49, 0.48), 0.19);
    // Fade the sky and the outer ends into the shared weather.
    const edge = smoothstep(0, 0.12, uv().x).mul(smoothstep(0, 0.12, uv().x.oneMinus()));
    material.opacityNode = edge.mul(smoothstep(0, 0.21, uv().y));
    return { map, material };
  });
  const walking = new MeshBasicNodeMaterial({ side: DoubleSide });
  const step = uniform(0),
    walkingWeight = uniform(0);
  const phase = step.add(uv().y.mul(Math.PI * 2));
  const foot = uv().x.mul(walkingWeight);
  walking.positionNode = positionLocal.add(
    vec3(
      sin(phase).mul(foot).mul(0.137).div(vec3(modelScale).x),
      sin(phase.add(Math.PI / 2))
        .max(0)
        .mul(foot)
        .mul(0.082)
        .div(vec3(modelScale).y),
      0,
    ),
  );
  // Project the wool in the walking mesh's own space so it follows her
  // across the lane. Use modelScale to undo GLB position quantization.
  const wool = positionLocal.mul(modelScale);
  const locks = texture(turf, wool.xz.add(wool.y).mul(1.3)).r;
  walking.colorNode = vertexColor().rgb.mul(locks.mul(1.43).add(0.31));
  // Read the road on either side of the bike. Looking just along the
  // next chord points past the rider on the inside of the 15 m elbow.
  const rider = course.place(0),
    near = course.place(0),
    far = course.place(0);
  function frameView(metres: number, eye: Vector3, ahead: CoursePlace, reduced: boolean) {
    course.place(metres, 0, rider);
    course.place(metres - 9, 0, near);
    course.place(metres + 9, 0, far);
    const h = Math.atan2(near.x - far.x, near.z - far.z);
    const slope = (far.y - near.y) / 18;
    const visit = (at: number, span: number) =>
      reduced ? 0 : Math.exp(-(((metres - at) / span) ** 2));
    const fort = visit(3283, 48);
    const elbow = visit(7421, 52);
    const crown = visit(7880, 43);
    const back = reduced ? 4.45 : 4.85 + fort * 1.3 + elbow * 0.65;
    // See the crossing past the rider's shoulder, then come back to centre.
    const bearing = h + 0.19 * visit(5263, 30) + 0.236 * fort - 0.335 * visit(7851, 20);
    const lift = 2.02 + 3.18 * fort + 0.72 * elbow + 0.42 * crown - back * slope;
    eye.set(rider.x + back * Math.sin(bearing), rider.y + lift, rider.z + back * Math.cos(bearing));
    const yaw = bearing + 0.06 * visit(96, 35) + 0.192 * fort - 0.068 * elbow + 0.083 * crown;
    // Pin the contact patch above the route panel even on a 30% incline.
    const pitch = Math.atan2(-lift - 0.5 * Math.sin(rider.pitch), back - 0.5) + 0.402;
    ahead.x = eye.x - 12 * Math.sin(yaw);
    ahead.z = eye.z - 12 * Math.cos(yaw);
    ahead.y = eye.y + 12 * Math.tan(pitch) - 1.35;
  }
  const marks = new Map<string, Vector3>(),
    projected = new Vector3();
  function screenX(kind: string, camera: Camera) {
    const mark = marks.get(kind);
    if (!mark) return Infinity;
    projected.copy(mark).project(camera);
    return Math.abs(projected.z) <= 1 ? projected.x : Infinity;
  }
  return {
    frameView,
    materials: {
      HerdwickCross: walking,
      EskdaleVale: panoramas[0]!.material,
      ScafellPikes: panoramas[1]!.material,
      FellGround: fell,
      FellVerge: fell,
      FellFar: remote,
      ScafellRange: remote,
      HerdwickHead: head,
      FellMist: mist,
      FortGate: stone,
      PassWarning: signs[0]!,
      PassPlate: signs[1]!,
      CaravanPlate: signs[2]!,
    },
    landmark(kind: string, mesh: Mesh) {
      if (kind !== 'FortGate' && kind !== 'PassWarning') return;
      marks.set(kind, new Box3().setFromObject(mesh, true).getCenter(new Vector3()));
    },
    install(map: Object3D, scene: Object3D) {
      const original = map.getObjectByName('HerdwickCross') as Mesh | undefined;
      if (!original?.isMesh) return;
      original.updateWorldMatrix(true, false);
      initial.copy(original.matrixWorld);
      original.visible = false;
      ewe = new Mesh(original.geometry, walking);
      ewe.matrixAutoUpdate = false;
      scene.add(ewe);
    },
    update(seconds: number, metres: number, reduced: boolean) {
      // Approach once. At the nearest point even the tail has cleared
      // the racing line. Seeking back puts her on the same step.
      const t = reduced ? 0 : seconds;
      const u = reduced ? 1 : Math.min(1, Math.max(0, (metres - 5240) / 52));
      const progress = u * u * (3 - 2 * u);
      const moving = progress * (1 - progress) * 4;
      lane = 9.3 * (progress - 0.5) + 0.18 * moving * Math.sin(t * 0.79);
      step.value = lane * 9.3 + t * 1.65;
      walkingWeight.value = moving;
      if (ewe) {
        course.pavedPlace(5304, lane, spot);
        pose.position.set(
          spot.x,
          spot.y - 0.006 * Math.min(1, Math.max(0, Math.abs(lane) - 2)),
          spot.z,
        );
        pose.rotation.set(spot.pitch, spot.heading, 0, 'YXZ');
        crossingCentre.value.copy(pose.position);
        pose.updateMatrix();
        ewe.matrix.multiplyMatrices(pose.matrix, initial);
        ewe.matrixWorldNeedsUpdate = true;
      }
      time.value = t * 0.79;
      wind.value = t * 0.031;
    },
    report(camera: Camera) {
      return {
        grazing: time.value,
        crossing: lane,
        fellMist: wind.value,
        fortX: screenX('FortGate', camera),
        signX: screenX('PassWarning', camera),
      };
    },
    dispose() {
      marks.clear();
      ewe?.removeFromParent();
      walking.dispose();
      for (const { map, material } of panoramas) {
        map.dispose();
        material.dispose();
      }
      for (const asset of [
        fell,
        remote,
        turf,
        head,
        mist,
        stone,
        grass,
        vapour,
        triangle,
        plate,
        advisory,
        ...signs,
      ])
        asset.dispose();
    },
  };
}
