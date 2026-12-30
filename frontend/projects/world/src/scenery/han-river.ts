import {
  clamp,
  cos,
  mix,
  modelWorldMatrix,
  modelWorldMatrixInverse,
  positionLocal,
  positionWorld,
  sin,
  sqrt,
  uniform,
  vec3,
  vec4,
  vertexColor,
} from 'three/tsl';
import {
  Box3,
  InstancedMesh,
  Matrix4,
  Object3D,
  type Camera,
  DoubleSide,
  type Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Vector3,
} from 'three/webgpu';

import type { Course } from './course';

export function hanRiver(course: Course) {
  const departures = [125, 1160, 1505, 2080, 3040, 4500, 5270, 6460, 7590, 8390];
  const transform = new Object3D();
  const original = new Matrix4();
  const place = course.place(0);
  let riders: InstancedMesh | undefined;
  const flow = uniform(0);
  let travel = 0;
  const water = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  const p = positionWorld.xz;
  // Cross wind bends the reflected light into short flecks. The two wavelengths
  // are deliberately incommensurate to avoid bands of parallel white lines.
  const crosswind = sin(p.x.mul(0.753).add(flow.mul(0.37))).add(
    sin(p.y.mul(0.32).sub(flow.mul(0.22))),
  );
  const ripples = sin(
    p.y
      .mul(1.26)
      .add(crosswind.mul(1.34))
      .add(flow)
      .add(sin(p.x.mul(0.27))),
  )
    .mul(0.5)
    .add(0.5);
  const shimmer = cos(
    p.y.mul(0.13).add(p.x.mul(0.096)).add(crosswind.mul(0.39)).sub(flow.mul(0.32)),
  )
    .mul(0.5)
    .add(0.5);
  const blue = mix(
    vec3(0.003, 0.009, 0.042),
    vec3(0.015, 0.095, 0.24),
    ripples.mul(0.28).add(shimmer.mul(0.46)),
  );
  const glint = sin(p.x.mul(0.18).add(p.y.mul(3.8)).sub(flow))
    .mul(0.5)
    .add(0.5);
  const flicker = glint.mul(ripples).mul(shimmer);
  const crest = flicker.mul(flicker);
  water.colorNode = blue
    .add(vec3(0.084, 0.106, 0.23).mul(flicker))
    .add(vec3(0.31, 0.199, 0.136).mul(crest.mul(crest)));
  // These parts move in world metres. The packed GLB gives each mesh a different
  // scale, so transform back to its own local coordinate system after moving it.
  function floatingPart() {
    const offset = uniform(new Vector3());
    const material = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    material.colorNode = vertexColor().rgb;
    const centre = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz;
    material.positionNode = modelWorldMatrixInverse.mul(vec4(centre.add(offset), 1)).xyz;
    return { material, offset };
  }
  const balloon = floatingPart();
  const riverBus = floatingPart();
  const boats = floatingPart();
  const cable = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  cable.colorNode = vertexColor().rgb;
  const line = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz;
  // Stretch only the suspension line between the fixed park anchor and basket.
  const cableEnds = uniform(new Vector3(0, 1, 0));
  const stretch = clamp(line.y.sub(cableEnds.x).mul(cableEnds.y), 0, 1);
  cable.positionNode = modelWorldMatrixInverse.mul(
    vec4(line.add(balloon.offset.mul(stretch)), 1),
  ).xyz;
  const stage = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  const dome = uniform(1);
  stage.colorNode = vertexColor().rgb.mul(dome);
  const beacon = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  const pulse = uniform(1);
  beacon.colorNode = vertexColor().rgb.mul(pulse);
  const jets = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  // The authored parabola starts horizontally with y = height * (1 - t²).
  // Recover t so both ends stay fixed as the pump wave travels down the deck.
  const nozzleHeight = uniform(1);
  const pressure = uniform(0);
  const point = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz;
  const t = sqrt(clamp(point.y.div(nozzleHeight).negate().add(1), 0, 1));
  const wave = sin(point.z.mul(0.087).add(pressure));
  const lift = t.mul(t.negate().add(1)).mul(wave.mul(10.5).add(14.5));
  jets.positionNode = modelWorldMatrixInverse.mul(vec4(point.add(vec3(0, lift, 0)), 1)).xyz;
  const stream = sin(positionWorld.y.mul(2.1).add(positionWorld.x.mul(0.36)).add(flow.mul(2.8)))
    .mul(0.18)
    .add(0.92);
  jets.colorNode = vertexColor()
    .rgb.mul(stream)
    .add(vec3(0.11, 0.09, 0.07).mul(stream));
  const reflected = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  reflected.colorNode = mix(
    vec3(0.02, 0.042, 0.07),
    vertexColor().rgb,
    ripples.mul(0.69).add(0.12).mul(shimmer.mul(0.42).add(0.62)),
  );
  const rider = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const tower = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false });
  const marks = new Map<string, Vector3>();
  // A missing material or absent actor should fail the production ride probe.
  const parts = new Set<string>();
  const projected = new Vector3();
  function screenCoordinate(kind: string, camera: Camera, axis: 'x' | 'y' = 'x') {
    const mark = marks.get(kind);
    if (!mark) return Infinity;
    projected.copy(mark).project(camera);
    return Math.abs(projected.z) <= 1 ? projected[axis] : Infinity;
  }
  return {
    materials: {
      Seouldal: balloon.material,
      SeoulCable: cable,
      HangangBus: riverBus.material,
      WishBoats: boats.material,
      WaterStage: stage,
      TowerSignal: beacon,
      HanWater: water,
      YeouidoCity: tower,
      BanpoJets: jets,
      BanpoNear: jets,
      HanReflections: reflected,
      HanCyclists: rider,
      NamsanTower: tower,
    },
    landmark(kind: string, mesh: Mesh) {
      if (Object.hasOwn(this.materials, kind)) parts.add(kind);
      if (kind === 'SeoulCable') {
        const box = new Box3().setFromObject(mesh, true);
        cableEnds.value.set(box.min.y, 1 / (box.max.y - box.min.y), 0);
        return;
      }
      if (kind !== 'NamsanTower' && kind !== 'BanpoNear') return;
      const box = new Box3().setFromObject(mesh, true);
      if (kind === 'BanpoNear') nozzleHeight.value = box.max.y;
      const target = box.getCenter(new Vector3());
      if (kind === 'NamsanTower') {
        marks.set('towerTop', new Vector3(target.x, box.max.y, target.z));
        target.y = box.max.y - 42;
      }
      marks.set(kind, target);
    },
    install(map: Object3D, scene: Object3D) {
      const model = map.getObjectByName('HanCyclists') as Mesh | undefined;
      if (!model?.isMesh) return;
      model.updateWorldMatrix(true, false);
      original.copy(model.matrixWorld);
      model.visible = false;
      riders = new InstancedMesh(model.geometry, rider, departures.length);
      riders.frustumCulled = false;
      scene.add(riders);
    },
    update(seconds: number, camera: Camera) {
      flow.value = (seconds % 3600) * 1.3;
      // Keep the clock continuous over the entire 20:40 workout.
      balloon.offset.value.set(2.8 * Math.sin(seconds * 0.083), 8.5 * Math.sin(seconds * 0.061), 0);
      riverBus.offset.value.set(
        21 * Math.sin(seconds * 0.079),
        0.061 * Math.sin(seconds * 1.4),
        -1.2 * Math.sin(seconds * 0.079),
      );
      boats.offset.value.set(
        3.8 * Math.sin(seconds * 0.24),
        0.11 * Math.sin(seconds * 1.88),
        0.83 * Math.cos(seconds * 0.39),
      );
      dome.value = 0.81 + 0.28 * Math.sin(seconds * 1.53);
      pulse.value = 0.36 + 0.68 * (0.5 + 0.5 * Math.cos(seconds * 2.4)) ** 3;
      pressure.value = seconds * 1.8;
      if (!riders) return;
      let count = 0;
      departures.forEach((departure, index) => {
        const station =
          ((departure + seconds * (4.2 + (index % 3) * 0.68) + 65) % (course.end + 65)) - 65;
        course.place(station, 1.4 + (index % 2) * 0.35, place);
        if (index === 0) travel = station;
        if (Math.hypot(place.x - camera.position.x, place.z - camera.position.z) > 240) return;
        transform.position.set(place.x, place.y + 0.03, place.z);
        transform.rotation.set(0, place.heading + Math.PI / 2, place.pitch, 'YXZ');
        transform.updateMatrix();
        transform.matrix.multiply(original);
        riders!.setMatrixAt(count++, transform.matrix);
      });
      riders.count = count;
      riders.instanceMatrix.needsUpdate = true;
    },
    report(camera: Camera) {
      return {
        balloonLift: parts.has('Seouldal') ? balloon.offset.value.y : null,
        busPosition: parts.has('HangangBus') ? riverBus.offset.value.x : null,
        boatDrift: parts.has('WishBoats') ? boats.offset.value.x : null,
        domeGlow: parts.has('WaterStage') ? dome.value : null,
        beaconLight: parts.has('TowerSignal') ? pulse.value : null,
        jetPitch: parts.has('BanpoJets') ? pressure.value : null,
        fountainFlow: flow.value,
        cyclePhase: travel,
        banpoX: screenCoordinate('BanpoNear', camera),
        towerTopY: screenCoordinate('towerTop', camera, 'y'),
        towerX: screenCoordinate('NamsanTower', camera),
      };
    },
    dispose() {
      marks.clear();
      parts.clear();
      riders?.removeFromParent();
      riders?.dispose();
      for (const item of [
        water,
        jets,
        reflected,
        rider,
        tower,
        balloon.material,
        riverBus.material,
        boats.material,
        stage,
        beacon,
        cable,
      ])
        item.dispose();
    },
  };
}
