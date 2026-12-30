import {
  BoxGeometry,
  type Camera,
  Vector3,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
} from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Course, CoursePlace } from './course';
import { canvasTexture, seeded } from './world-kit';

export function goldenGatePark(course: Course) {
  const group = new Group(),
    owned: { dispose(): void }[] = [],
    rng = seeded(2129);
  const pigment = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  owned.push(pigment);
  const ball = new SphereGeometry(1, 9, 6),
    box = new BoxGeometry(1, 1, 1),
    leg = new CylinderGeometry(1, 0.8, 1, 8),
    horn = new TorusGeometry(0.16, 0.045, 6, 9, Math.PI * 0.8);
  owned.push(ball, box, leg, horn);
  type Part = [
    BufferGeometry,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number?,
    number?,
    number?,
  ];
  function model(parts: Part[]) {
    const c = new Color();
    const pieces = parts.map(([base, tone, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0]) => {
      const g = base.index ? base.toNonIndexed() : base.clone();
      g.deleteAttribute('uv');
      g.scale(w, h, d);
      g.rotateX(rx);
      g.rotateY(ry);
      g.rotateZ(rz);
      g.translate(x, y, z);
      const count = g.getAttribute('position').count,
        colors = new Float32Array(count * 3);
      c.setHex(tone);
      for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
      g.setAttribute('color', new Float32BufferAttribute(colors, 3));
      return g;
    });
    const geometry = mergeGeometries(pieces)!;
    pieces.forEach((p) => p.dispose());
    owned.push(geometry);
    return new Mesh(geometry, pigment);
  }
  function at(station: number, lane: number) {
    const p = course.place(station, lane),
      frame = new Group();
    frame.position.set(p.x, p.y, p.z);
    frame.rotation.y = p.heading;
    group.add(frame);
    return frame;
  }
  // Moving copies share geometry and material. The group is their local
  // coordinate system, so the same matrices work at both lakes and on skates.
  function batch(parent: Group, source: Mesh, count: number) {
    const instances = new InstancedMesh(source.geometry, source.material, count);
    instances.frustumCulled = false;
    parent.add(instances);
    owned.push(instances);
    return instances;
  }
  function poseAt(mesh: InstancedMesh, index: number, pose: Group) {
    pose.updateMatrix();
    mesh.setMatrixAt(index, pose.matrix);
  }
  // The meadow in the bake is level between the two rows of cypress.
  // The shoulder hump is higher than the haunches. Pivot the head low
  // on the chest so the animal can actually reach the grass.
  function bison(yearling: boolean) {
    const shag = yearling ? 0x876044 : 0x5b3c2a,
      coat = yearling ? 0xa3784d : 0x866047,
      dark = 0x35281f;
    const body: Part[] = [
      [ball, coat, 0, 0.89, 0.23, 0.397, 0.431, 0.763],
      [ball, coat, 0, 0.93, 0.65, 0.363, 0.395, 0.385],
      [ball, shag, 0, 1.032, -0.33, 0.461, 0.492, 0.531],
      [ball, shag, 0, 1.268, -0.257, 0.344, 0.317, 0.382],
      [leg, dark, 0, 0.79, 1.006, 0.031, 0.57, 0.031, -0.17],
      [ball, dark, 0, 0.46, 1.062, 0.055, 0.135, 0.047],
      [ball, 0x795a34, 0, 0.01, 0.02, 0.51, 0.015, 1.2],
    ];
    for (const sign of [-1, 1]) {
      for (const z of [-0.436, 0.635]) {
        const x = 0.231 * sign,
          knee = z + (z < 0 ? -0.035 : 0.088);
        body.push(
          [ball, z < 0 ? shag : coat, x, 0.706, z, 0.161, 0.345, 0.162],
          [leg, dark, x, 0.376, knee, 0.07, 0.434, 0.067, z < 0 ? 0.16 : -0.23],
          [ball, dark, x, 0.163, knee - 0.024, 0.066, 0.103, 0.061],
        );
        for (const toe of [-0.036, 0.036])
          body.push([ball, 0x292320, x + toe, 0.056, knee - 0.061, 0.034, 0.057, 0.096]);
      }
      for (let i = 0; i < 7; i++) {
        body.push([
          ball,
          i % 3 ? shag : 0x6a4a32,
          sign * (0.348 + 0.052 * Math.cos(i)),
          0.968 + 0.127 * Math.sin(i),
          -0.567 + 0.061 * i,
          0.066,
          0.235,
          0.083,
        ]);
      }
    }
    const skull: Part[] = [
      [ball, shag, 0, 0, -0.064, 0.314, 0.337, 0.348],
      [ball, dark, 0, -0.282, -0.428, 0.206, 0.214, 0.233],
      [ball, 0x251a16, 0, -0.369, -0.57, 0.188, 0.126, 0.118],
      [ball, dark, 0, -0.413, -0.248, 0.101, 0.208, 0.115],
      [ball, shag, 0, 0.131, -0.232, 0.249, 0.213, 0.228],
    ];
    for (const sign of [-1, 1]) {
      skull.push(
        [ball, dark, sign * 0.302, 0.068, 0.015, 0.156, 0.067, 0.086, 0, 0, sign * 0.23],
        [ball, 0x1b1915, sign * 0.207, 0.013, -0.334, 0.047, 0.041, 0.052],
        [ball, 0xc4baa0, sign * 0.233, 0.018, -0.362, 0.013, 0.014, 0.011],
        [ball, 0x100e0e, sign * 0.085, -0.34, -0.658, 0.032, 0.02, 0.031],
        [
          horn,
          0xd4c6a7,
          sign * 0.286,
          0.222,
          -0.099,
          0.79,
          0.99,
          0.8,
          0,
          sign < 0 ? 0 : Math.PI,
          sign * 2.88,
        ],
      );
    }
    return { body: model(body), head: model(skull) };
  }
  const grazing: [number, number, number][] = [
    [4036, -14.7, -1.22],
    [4043, -19.6, -0.64],
    [4051, -15.2, -2.12],
    [4069, -26, 1.37],
    [4072, -17, -1.65],
    [4080, -20, 0.38],
    [4086, -15, -0.34],
    [4101, -17, -0.98],
    [4108, -15.3, -1.98],
    [4127, -22, 0.95],
    [4124, -16.7, -1.21],
    [4134, -24.9, 2.85],
    [4166, -17, -1.54],
    [4156, -34, 0.81],
  ];
  const paddock = new Group();
  group.add(paddock);
  function animals(yearling: boolean, count: number) {
    const shape = bison(yearling);
    return {
      bodies: batch(paddock, shape.body, count),
      heads: batch(paddock, shape.head, count),
      count: 0,
    };
  }
  const isYoung = (index: number) => index === 1 || index === 8;
  const yearlingCount = grazing.filter((_, i) => isYoung(i)).length;
  const young = animals(true, yearlingCount),
    adults = animals(false, grazing.length - yearlingCount);
  const herd = grazing.map(([station, lane, yaw], i) => {
    const animalsOfAge = isYoung(i) ? young : adults;
    const origin = course.place(station, lane),
      frame = new Group(),
      head = new Group();
    frame.position.set(origin.x, 43.84, origin.z);
    frame.rotation.y = origin.heading + yaw;
    frame.scale.setScalar(isYoung(i) ? 0.81 : 0.961 + 0.066 * rng());
    const index = animalsOfAge.count++;
    poseAt(animalsOfAge.bodies, index, frame);
    head.position.set(0, 0.886, -0.742);
    return { frame, head, index, heads: animalsOfAge.heads, phase: rng() * Math.PI * 2 };
  });
  // A point on the glazed drum in the exported scene, used for the approach measurement.
  const dome = at(205, 40);
  dome.position.y += 10.2;

  // Full sail and forward jib in the YZ plane. Each sail carries its regatta number.
  const sailGeometry = new BufferGeometry();
  sailGeometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      [0, 0, 0, 0, 2.24, 0, 0, 0.088, 0.88, 0, 0.05, -0.05, 0, 1.83, -0.05, 0, 0.025, -0.71],
      3,
    ),
  );
  sailGeometry.computeVertexNormals();
  owned.push(sailGeometry);
  const hullTones = [0x87302c, 0x1d5774, 0xf0ae28, 0x307865];
  const spreckels = at(3150, 46);
  const yachts = hullTones.map((tone) =>
    batch(
      spreckels,
      model([
        [ball, tone, 0, 0.018, 0, 0.204, 0.153, 0.931],
        [ball, 0xedebd9, 0, 0.1, 0, 0.183, 0.084, 0.866],
        [leg, 0x4b544d, 0, 1.32, -0.085, 0.019, 2.54, 0.019],
        [sailGeometry, 0xfff8dd, 0, 0.302, -0.085, 1, 1, 1],
        [box, tone, 0, 0.459, 0.328, 0.022, 0.142, 0.64],
        [box, tone, 0, 2.54, 0.002, 0.023, 0.104, 0.231],
      ]),
      3,
    ),
  );
  const numberAtlas = canvasTexture(512, 256, (g) => {
    g.fillStyle = '#26344a';
    g.textAlign = 'center';
    g.font = 'bold 76px sans-serif';
    for (let i = 0; i < 12; i++)
      g.fillText(String(31 + i), 64 + 128 * (i % 4), 72 + 85 * Math.floor(i / 4));
  });
  const numberMaterial = new MeshBasicMaterial({
    map: numberAtlas,
    side: DoubleSide,
    alphaTest: 0.36,
  });
  owned.push(numberAtlas, numberMaterial);
  // Each side of the sail reads left-to-right. Keep the 24 small labels
  // together in a single dynamic mesh with one texture.
  const labels: BufferGeometry[] = [];
  const boats = Array.from({ length: yachts.length * 3 }, (_, i) => {
    for (const side of [-1, 1]) {
      const geometry = new PlaneGeometry(0.4, 0.288);
      const uv = geometry.getAttribute('uv');
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, (uv.getX(j) + (i % 4)) / 4, (uv.getY(j) + 2 - Math.floor(i / 4)) / 3);
      geometry.rotateY(side * Math.PI * 0.5).translate(side * 0.009, 1.18, 0.148);
      labels.push(geometry);
    }
    return {
      index: i,
      hull: new Group(),
      along: (i - 5.5) * 10,
      lane: [-15, -9, -20, 1, -14, 8][i % 6]!,
      phase: i * 1.6,
    };
  });
  const regatta = new Mesh(mergeGeometries(labels)!, numberMaterial);
  regatta.frustumCulled = false;
  const labelCoords = regatta.geometry.getAttribute('position'),
    rest = labelCoords.clone();
  const corner = new Vector3();
  spreckels.add(regatta);
  for (const label of labels) label.dispose();
  owned.push(regatta.geometry);
  const duck = model([
    [ball, 0x82715f, 0, 0.122, 0, 0.124, 0.109, 0.235],
    [ball, 0x274f39, 0, 0.275, -0.161, 0.088, 0.094, 0.101],
    [ball, 0xe8b44b, 0, 0.263, -0.279, 0.057, 0.034, 0.092],
    [ball, 0xe5d1b4, 0, 0.204, -0.141, 0.091, 0.033, 0.088],
    [ball, 0x41362d, 0, 0.18, 0.201, 0.079, 0.051, 0.111, -0.25],
  ]);
  const mallards = batch(spreckels, duck, 7);
  const ducks = Array.from({ length: mallards.count }, (_, i) => ({
    index: i,
    bird: new Group(),
    phase: i * 0.72,
  }));

  // The hub is ahead of the gallery by 1.25 m. Sail tips pass outside the rail.
  const fanParts: Part[] = [
    [leg, 0x47413a, 0, 0, 0, 0.64, 1.08, 0.64, Math.PI / 2],
    [leg, 0xf5e5c5, 0, 0, 0.512, 0.29, 0.28, 0.29, Math.PI / 2],
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      cs = Math.cos(a),
      sn = Math.sin(a);
    const spar = (u: number, v: number, w: number, h: number, tone: number, depth = 0.18) => {
      fanParts.push([box, tone, u * cs - v * sn, u * sn + v * cs, 0, w, h, depth, 0, 0, a]);
    };
    spar(0, 7.78, 0.362, 15.55, 0x473728, 0.291);
    spar(-0.51, 9.19, 0.79, 12.52, 0xf5f0db, 0.114);
    for (let j = 1; j < 5; j++) spar(j * 0.518, 9.35, 0.119, 12.25, 0xfdf8dd);
    for (let j = 0; j < 17; j++) spar(1.08, 3.37 + j * 0.75, 2.26, 0.114, 0xfffbe8);
  }
  const sails = model(fanParts),
    mill = at(5670, -25);
  sails.position.set(0, 18.83, 9.89);
  mill.add(sails);
  const loader = new TextureLoader();
  const crown = loader.load('courses/goldengate-crowns.webp');
  const lawn = loader.load('courses/goldengate-lawn.webp');
  const pacific = loader.load('courses/goldengate-pacific.webp');
  crown.colorSpace = lawn.colorSpace = pacific.colorSpace = SRGBColorSpace;
  for (const texture of [lawn, pacific]) {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
  }
  lawn.repeat.set(0.134, 0.134);
  pacific.repeat.set(34, 56);
  const canopy = new MeshBasicMaterial({
    map: crown,
    side: DoubleSide,
    alphaTest: 0.39,
    vertexColors: true,
  });
  const terrain = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    flatShading: true,
  });
  const turf = new MeshBasicMaterial({ map: lawn, side: DoubleSide, vertexColors: true });
  const sea = new MeshBasicMaterial({ map: pacific, side: DoubleSide });
  const oceanGeometry = new PlaneGeometry(1050, 1800);
  const ocean = new Mesh(oceanGeometry, sea);
  ocean.rotation.x = -Math.PI / 2;
  const beach = course.place(6250);
  ocean.position.set(beach.x + 36 + 525, 1.28, beach.z);
  group.add(ocean);
  owned.push(crown, lawn, pacific, canopy, turf, terrain, sea, oceanGeometry);

  // Low, uneven ridges travel landwards through several sets. White foam
  // sits along the raised edge and falls away into the blue face of a wave.
  const foamMap = canvasTexture(512, 128, (g) => {
    const random = seeded(21301);
    for (let i = 0; i < 8800; i++) {
      const x = random() * 512,
        u = x / 512,
        crest = 74 + 13 * Math.sin(u * 12.56) + 7 * Math.cos(u * 31.4);
      g.fillStyle = 'rgba(247,253,243,' + (0.12 + random() * 0.58) + ')';
      g.beginPath();
      g.ellipse(
        x,
        crest - random() ** 3 * 49,
        0.9 + random() * 8,
        0.71 + random() * 3,
        0,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  });
  const foamMaterial = new MeshBasicMaterial({
    map: foamMap,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    side: DoubleSide,
  });
  const foamGeometry = new PlaneGeometry(65, 11, 40, 10);
  const vertices = foamGeometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i);
    const swell = 1.04 + 0.24 * Math.cos(x * 0.51) + 0.163 * Math.sin(0.91 * x);
    vertices.setXYZ(
      i,
      x,
      y + 1.56 * Math.sin(0.193 * x),
      swell * Math.exp(-((y - 0.81) ** 2) / 4.35),
    );
  }
  owned.push(foamGeometry, foamMap, foamMaterial);
  const surf = new Group();
  group.add(surf);
  surf.position.set(beach.x + 51, 1.43, beach.z + 8);
  const breakers = batch(surf, new Mesh(foamGeometry, foamMaterial), 45);
  const waves = Array.from({ length: breakers.count }, (_, i) => {
    const mesh = new Group();
    mesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    const z = (Math.floor(i / 5) - 4) * 61;
    mesh.position.set((i % 5) * 16, 0, z);
    surf.add(mesh);
    return mesh;
  });
  const projection = new Vector3();
  function screenX(subject: Group | Mesh, camera: Camera) {
    subject.getWorldPosition(projection).project(camera);
    return Math.abs(projection.z) <= 1 ? projection.x : Infinity;
  }

  const pedalParts: Part[] = [
    [ball, 0xf1b536, -0.49, 0, 0, 0.263, 0.259, 1.38],
    [ball, 0xf1b536, 0.49, 0, 0, 0.263, 0.259, 1.38],
    [box, 0xda5635, 0, 0.268, 0.16, 1.16, 0.18, 1.15],
    [box, 0x774931, 0, 0.558, 0.511, 1.15, 0.528, 0.16],
  ];
  for (const side of [-1, 1]) {
    const x = 0.274 * side;
    pedalParts.push(
      [ball, side < 0 ? 0x356595 : 0x8d353d, x, 0.709, 0.24, 0.184, 0.325, 0.198],
      [ball, 0xd3a07b, x, 1.108, 0.19, 0.131, 0.155, 0.143],
      [ball, 0x523928, x, 1.197, 0.2, 0.144, 0.114, 0.154],
      [ball, 0x383a48, x, 0.53, -0.127, 0.164, 0.127, 0.335, 0.19],
      [ball, 0xbbbdb3, side * 0.94, 0.021, 1.44, 0.044, 0.019, 1.13, 0, side * 0.279],
    );
  }
  const pedal = model(pedalParts);
  const heron = at(1797, -43),
    pedalos = batch(heron, pedal, 4);
  const launches = Array.from({ length: pedalos.count }, (_, i) => {
    const boat = new Group();
    return { index: i, boat, x: i % 2 ? 13 : -7, z: [46, 35, -36, -36][i]!, phase: i * 1.72 };
  });
  // The bow shadow and two lines of ripples stay in the plane of the water
  // when the hull rolls. A single batch serves both lakes.
  const wakeMap = canvasTexture(192, 256, (g) => {
    const random = seeded(775);
    const shadow = g.createRadialGradient(96, 64, 0, 96, 64, 46);
    shadow.addColorStop(0, 'rgba(4,34,36,.71)');
    shadow.addColorStop(1, 'rgba(12,47,47,0)');
    g.fillStyle = shadow;
    g.fillRect(0, 0, 192, 256);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 560; i++) {
        const t = random(),
          v = 23 + 223 * t;
        const x = 96 + side * (11 + 67 * t + 4 * Math.sin(16 * t) + random() * 9);
        g.fillStyle = 'rgba(231,249,237,' + (0.062 + 0.49 * random()) * (1 - t) + ')';
        g.beginPath();
        g.ellipse(x, v, 1 + 3 * random(), 0.82 + random() * 1.59, side * 0.41, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  const wakes = new InstancedMesh(
    new PlaneGeometry(3.2, 4.8).rotateX(-Math.PI * 0.5).translate(0, 0, 1.23),
    new MeshBasicMaterial({ map: wakeMap, transparent: true, depthWrite: false }),
    launches.length + boats.length + ducks.length,
  );
  wakes.frustumCulled = false;
  owned.push(wakes, wakes.geometry, wakes.material);
  group.add(wakes);
  const ripple = new Group();
  function wake(frame: Group, subject: Group, size: number) {
    if (!frame.visible) return;
    ripple.position.copy(subject.position).applyQuaternion(frame.quaternion).add(frame.position);
    ripple.position.y = frame.position.y - 1.065;
    ripple.rotation.y = frame.rotation.y + subject.rotation.y;
    ripple.scale.setScalar(size);
    ripple.updateMatrix();
    wakes.setMatrixAt(wakes.count++, ripple.matrix);
  }
  const wheelTemplate = model([
    [leg, 0xa65b42, 0, 0, 0, 0.055, 0.045, 0.055, 0, 0, Math.PI / 2],
    [box, 0xebc581, 0.025, 0.016, 0, 0.009, 0.063, 0.014],
  ]);
  const skaters = [3043, 3083, 1692, 5585, 6228, 918, 976].map((station, index) => {
    const lane = 6.081,
      frame = at(station, lane),
      jacket = [0x25828a, 0xb25e51, 0x547398][index % 3]!;
    const parts: Part[] = [
      [ball, jacket, 0, 1.21, -0.04, 0.22, 0.316, 0.15, -0.29],
      [ball, jacket, 0, 1.347, -0.088, 0.257, 0.119, 0.134],
      [ball, 0x414b51, 0, 0.941, 0.032, 0.206, 0.169, 0.141],
      [leg, 0xc59c79, 0, 1.482, -0.14, 0.089, 0.158, 0.085, -0.34],
      [ball, 0x272926, 0, 1.688, -0.276, 0.125, 0.037, 0.055],
      [ball, 0x353137, 0, 1.645, -0.086, 0.121, 0.134, 0.072],
      [ball, 0xc59c79, 0, 1.67, -0.18, 0.133, 0.16, 0.13],
      [ball, 0x475460, 0, 1.79, -0.17, 0.148, 0.078, 0.15],
    ];
    const wheels = batch(frame, wheelTemplate, 8);
    const bearings: Group[] = [];
    for (const side of [-1, 1]) {
      parts.push(
        [ball, 0x39495a, side * 0.14, 0.87, 0.045, 0.095, 0.23, 0.107, -0.27],
        [ball, 0x414b51, side * 0.18, 0.58, -0.03, 0.08, 0.18, 0.09, 0.21],
        [ball, 0x354346, side * 0.19, 0.36, 0.012, 0.069, 0.16, 0.08, -0.14],
        [ball, 0x333b42, side * 0.19, 0.168, -0.054, 0.098, 0.092, 0.195],
        [ball, jacket, side * 0.243, 1.218, -0.035, 0.078, 0.208, 0.08, -0.25, 0, side * 0.16],
        [ball, 0xbc9276, side * 0.277, 1.047, -0.126, 0.053, 0.176, 0.062, 1.07],
        [ball, 0x292e39, side * 0.28, 0.948, -0.293, 0.061, 0.076, 0.065],
      );
      for (let j = 0; j < 4; j++) {
        const wheel = new Group();
        wheel.position.set(side * 0.19, 0.055, -0.2 + j * 0.094);
        bearings.push(wheel);
      }
    }
    const skater = model(parts);
    skater.castShadow = true;
    frame.add(skater);
    return { frame, wheels, bearings, station, lane, phase: index * 1.87 };
  });
  // Share each part of the walk cycle across all visitors. Colour stays with
  // the person when someone ahead enters view or falls behind the camera.
  const visitors: InstancedMesh[] = [];
  function instances(shape: Part[], count = 32) {
    const mesh = new InstancedMesh(model(shape).geometry, pigment, count);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    group.add(mesh);
    visitors.push(mesh);
    owned.push(mesh);
    return mesh;
  }
  const coats = instances([
    [ball, 0xffffff, 0, 1.163, 0, 0.204, 0.323, 0.138, 0.09],
    [ball, 0xacafb1, 0, 0.963, 0.014, 0.182, 0.14, 0.129],
    [ball, 0xeff5f5, 0, 1.36, -0.018, 0.225, 0.114, 0.132],
  ]);
  const faces = instances([
    [leg, 0xffffff, 0, 1.464, -0.043, 0.069, 0.138, 0.065, 0.18],
    [ball, 0xffffff, 0, 1.61, -0.061, 0.128, 0.165, 0.134],
    [ball, 0xe4d7cc, 0, 1.59, -0.186, 0.029, 0.036, 0.029],
    [ball, 0x191919, 0, 1.64, -0.163, 0.116, 0.036, 0.06],
    [ball, 0x493c37, 0, 1.688, -0.038, 0.146, 0.115, 0.149],
    [ball, 0x382e2b, 0, 1.61, 0.043, 0.124, 0.117, 0.061],
  ]);
  const hats = instances([
    [ball, 0xfff5ea, 0, 1.731, -0.057, 0.15, 0.1, 0.161],
    [ball, 0xeef5f5, 0, 1.719, -0.181, 0.149, 0.017, 0.111],
  ]);
  const sleeves = instances(
    [
      [ball, 0xffffff, 0, -0.128, 0, 0.077, 0.194, 0.079],
      [ball, 0xd1d7d9, 0, -0.391, -0.057, 0.061, 0.163, 0.064, 0.41],
    ],
    64,
  );
  const hands = instances([[ball, 0xffffff, 0, -0.551, -0.133, 0.051, 0.082, 0.056, 0.43]], 64);
  const strides = instances(
    [
      [ball, 0x3d4657, 0, -0.159, 0, 0.097, 0.24, 0.105, -0.058],
      [ball, 0x323d4a, 0, -0.549, 0, 0.074, 0.248, 0.081, 0.088],
      [ball, 0x251e1b, 0, -0.785, -0.043, 0.08, 0.079, 0.151],
      [ball, 0xece8d9, 0, -0.838, -0.054, 0.079, 0.029, 0.157],
    ],
    64,
  );
  const contact = instances([[ball, 0x827866, 0, 0.002, 0, 0.239, 0.009, 0.217]]);
  contact.castShadow = false;
  const parks = [190, 467, 951, 1650, 3050, 4050, 5560, 6200];
  const marks = parks.flatMap((s) =>
    Array.from({ length: 12 }, (_, i) => ({
      station: s - 74 + i * 14,
      lane: i % 4 === 0 || (s === 3050 && i === 5) ? -7.57 : 7.607,
      phase: rng() * 6.28,
      colour: new Color([0xcc4928, 0x337878, 0xc19038, 0x634283, 0x315682][i % 5]!),
      skin: new Color([0xae7055, 0xe6b58c, 0x895943][(i + s) % 3]!),
      scale: 0.898 + rng() * 0.156,
      hat: i % 3 === 0,
    })),
  );
  const step = new Group();
  const shift = new Group();
  const pose = course.place(0);
  const mistMap = canvasTexture(256, 128, (g) => {
    g.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 65; i++) {
      const x = 24 + rng() * 208,
        y = 51 + rng() * 27,
        r = 10 + rng() * 27;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(223,231,226,.16)');
      grad.addColorStop(1, 'rgba(223,231,226,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const mistMaterial = new MeshBasicMaterial({
    map: mistMap,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: DoubleSide,
  });
  const fogGeometry = new PlaneGeometry(160, 23);
  owned.push(mistMap, mistMaterial, fogGeometry);
  const banks = Array.from({ length: 41 }, (_, i) => {
    const station = 66 + i * 155,
      frame = at(station, i % 2 ? 28 : -28);
    const fog = new Mesh(fogGeometry, mistMaterial);
    frame.add(fog);
    return { station, frame, fog };
  });
  const state = {
    skateWheel: 0,
    bisonHead: 0,
    sailPosition: 0,
    glassX: Infinity,
    millX: Infinity,
    surfX: Infinity,
    parkPedalBoat: 0,
    parkMillAngle: 0,
    parkBreaker: 0,
    bridgeSkateWheel: 0,
    bridgeSkaterGap: Infinity,
  };
  const lamp = course.place(1683, 8.93);
  const lakeside = skaters[2]!;
  function update(time: number, metres: number, reduced: boolean) {
    const t = reduced ? 0 : time;
    paddock.visible = Math.abs(metres - 4090) < 420;
    if (paddock.visible)
      for (const b of herd) {
        const glance = Math.max(0, Math.cos(t * 0.44 + b.phase)) ** 6;
        b.head.rotation.set(
          -0.83 + 0.06 * Math.sin(t * 1.8 + b.phase) + 0.941 * glance,
          0.29 * glance,
          0,
          'YXZ',
        );
        b.head.updateMatrix();
        b.head.matrix.premultiply(b.frame.matrix);
        b.heads.setMatrixAt(b.index, b.head.matrix);
      }
    young.heads.instanceMatrix.needsUpdate = adults.heads.instanceMatrix.needsUpdate = true;
    state.bisonHead = herd[0]!.head.rotation.x;
    wakes.count = 0;
    // Both flat basins sit 1.1 m below the road at their centres. Orient each
    // hull to the tangent of its ellipse, including when it comes about.
    heron.visible = Math.abs(metres - 1797) < 330;
    if (heron.visible)
      for (const { index, boat, x, z, phase } of launches) {
        const a = t * 0.071 + phase;
        boat.position.set(
          x + 5 * Math.sin(a),
          -1.1 + 0.021 * Math.sin(1.51 * t + phase),
          z + 11 * Math.cos(a),
        );
        boat.rotation.set(
          0,
          Math.atan2(-5 * Math.cos(a), 11 * Math.sin(a)),
          0.031 * Math.sin(a * 7),
          'YXZ',
        );
        poseAt(pedalos, index, boat);
        wake(heron, boat, 1.36);
      }
    pedalos.instanceMatrix.needsUpdate = true;
    state.parkPedalBoat = launches[0]!.boat.position.x;
    spreckels.visible = Math.abs(metres - 3150) < 430;
    if (spreckels.visible)
      for (const { index, hull, along, lane, phase } of boats) {
        const a = t * 0.182 + phase;
        hull.position.set(
          lane + 2.96 * Math.cos(a),
          -1.1 + 0.021 * Math.sin(t * 1.3 + phase),
          along + 5.51 * Math.sin(a),
        );
        hull.rotation.set(
          0.031 * Math.sin(t * 0.83 + phase),
          Math.atan2(2.96 * Math.sin(a), -5.51 * Math.cos(a)),
          0.17 * Math.sin(t * 0.7 + phase),
          'YXZ',
        );
        poseAt(yachts[index % yachts.length]!, Math.floor(index / yachts.length), hull);
        for (let i = index * 8; i < (index + 1) * 8; i++) {
          corner.fromBufferAttribute(rest, i).applyMatrix4(hull.matrix);
          labelCoords.setXYZ(i, corner.x, corner.y, corner.z);
        }
        wake(spreckels, hull, 1);
      }
    if (spreckels.visible) {
      for (const yacht of yachts) yacht.instanceMatrix.needsUpdate = true;
      labelCoords.needsUpdate = true;
    }
    state.sailPosition = boats[0]!.hull.position.z;
    mallards.visible = Math.abs(metres - 3150) < 270;
    if (mallards.visible)
      for (const { index, bird, phase } of ducks) {
        const a = t * 0.168 + phase * 0.17;
        bird.position.set(
          -28.5 + phase * 0.36 + 1.22 * Math.cos(a),
          -1.11,
          18 + phase * 2.3 + 3.5 * Math.sin(a),
        );
        bird.rotation.y = Math.atan2(1.22 * Math.sin(a), -3.5 * Math.cos(a));
        poseAt(mallards, index, bird);
        wake(spreckels, bird, 0.43);
      }
    mallards.instanceMatrix.needsUpdate = true;
    wakes.visible = wakes.count > 0;
    wakes.instanceMatrix.needsUpdate = true;
    ocean.visible = surf.visible = metres > 5730;
    if (surf.visible) {
      waves.forEach((wave, i) => {
        const phase = (t * 0.106 + (i % 5) * 0.2 + 0.021 * Math.sin(i * 0.84)) % 1;
        wave.position.x = (1 - phase) * 80 - 5 + Math.max(0, (wave.position.z - 107) * 0.112);
        wave.scale.z = 0.26 + Math.sin(phase * Math.PI) ** 2;
        wave.scale.y = Math.min(1, 12 * Math.min(phase, 1 - phase));
        poseAt(breakers, i, wave);
      });
      breakers.instanceMatrix.needsUpdate = true;
    }
    state.parkBreaker = waves[22]!.position.x;
    mill.visible = Math.abs(metres - 5670) < 560;
    sails.rotation.z = 0.49 + t * 0.164;
    state.parkMillAngle = sails.rotation.z;
    for (const skater of skaters) {
      skater.frame.visible = Math.abs(skater.station - metres) < 190;
      if (!skater.frame.visible) continue;
      // A long racetrack with round ends. The wheels keep turning in the same
      // direction during the return leg. Each lap has the same travel on seek.
      const radius = 0.34,
        straight = 25,
        bend = Math.PI * radius,
        half = straight + bend;
      const travel = t * 2.13 + skater.phase * 6;
      const phase = travel % half;
      const out = travel % (2 * half) < half ? 1 : -1;
      const turn = Math.max(0, (phase - straight) / radius);
      const offset = out * (Math.min(phase, straight) - straight * 0.5 + radius * Math.sin(turn));
      course.place(skater.station + offset, skater.lane - out * radius * Math.cos(turn), pose);
      skater.frame.position.set(pose.x, pose.y + 0.11, pose.z);
      skater.frame.rotation.set(
        0,
        pose.heading - turn + (out === 1 ? 0 : Math.PI),
        0.02 * Math.sin(t * 2.91 + skater.phase),
        'YXZ',
      );
      for (let j = 0; j < skater.bearings.length; j++) {
        const wheel = skater.bearings[j]!;
        wheel.rotation.x = -travel / 0.055;
        poseAt(skater.wheels, j, wheel);
      }
      skater.wheels.instanceMatrix.needsUpdate = true;
    }
    state.skateWheel = skaters[0]!.bearings[0]!.rotation.x;
    state.bridgeSkateWheel = lakeside.bearings[0]!.rotation.x;
    const skater = lakeside.frame.position;
    let gap = Math.hypot(lamp.x - skater.x, lamp.z - skater.z);
    let count = 0,
      capCount = 0;
    for (const m of marks) {
      if (Math.abs(m.station - metres) > 146) continue;
      const a = t * 0.266 + m.phase;
      course.place(m.station + 4.06 * Math.sin(a), m.lane + 0.094 * Math.cos(a), pose);
      gap = Math.min(gap, Math.hypot(pose.x - skater.x, pose.z - skater.z));
      const stride = 0.39 * Math.cos(a) * Math.sin(t * 5.2 + m.phase);
      step.position.set(pose.x, pose.y + 0.11, pose.z);
      step.rotation.y = pose.heading + Math.atan2(0.094 * Math.sin(a), 4.06 * Math.cos(a));
      step.scale.setScalar(m.scale);
      step.updateMatrix();
      contact.setMatrixAt(count, step.matrix);
      step.position.y -= 0.79 * m.scale * (1 - Math.cos(stride));
      step.updateMatrix();
      coats.setMatrixAt(count, step.matrix);
      coats.setColorAt(count, m.colour);
      faces.setMatrixAt(count, step.matrix);
      faces.setColorAt(count, m.skin);
      if (m.hat) {
        hats.setMatrixAt(capCount, step.matrix);
        hats.setColorAt(capCount++, m.colour);
      }
      for (let j = 0; j < 2; j++) {
        const sign = j * 2 - 1,
          slot = count * 2 + j;
        shift.position.set(sign * 0.224, 1.355, 0);
        shift.rotation.x = sign * stride;
        shift.updateMatrix();
        shift.matrix.premultiply(step.matrix);
        sleeves.setMatrixAt(slot, shift.matrix);
        sleeves.setColorAt(slot, m.colour);
        hands.setMatrixAt(slot, shift.matrix);
        hands.setColorAt(slot, m.skin);
        shift.position.set(sign * 0.092, 0.863, 0);
        shift.rotation.x = -sign * stride;
        shift.updateMatrix();
        shift.matrix.premultiply(step.matrix);
        strides.setMatrixAt(slot, shift.matrix);
      }
      count++;
    }
    state.bridgeSkaterGap = gap;
    for (const part of visitors) {
      part.count =
        part === hats
          ? capCount
          : part === strides || part === sleeves || part === hands
            ? count * 2
            : count;
      part.instanceMatrix.needsUpdate = true;
      if (part.instanceColor) part.instanceColor.needsUpdate = true;
    }
    for (const bank of banks) {
      bank.frame.visible = Math.abs(bank.station - metres) < 330;
      bank.fog.position.set(
        9 * Math.sin(t * 0.048 + bank.station),
        11.8 + 0.4 * Math.sin(t * 0.065),
        0,
      );
    }
  }
  const here = course.place(0);
  function frameView(
    metres: number,
    eye: Vector3,
    ahead: CoursePlace,
    reduced: boolean,
    lane: number,
  ) {
    const p = course.place(metres, lane, here);
    // Ease around the rider. The water is below the promenade, so lift the
    // viewpoint on the approaches. Keep the optical axis aligned on Reduce.
    const near = (centre: number, span: number) => {
      const x = Math.max(0, 1 - Math.abs(metres - centre) / span);
      return x * x * (3 - 2 * x);
    };
    const glass = near(161, 117),
      bridge = near(1756, 139),
      boats = near(3111, 158),
      herd = near(4087, 176),
      mill = near(5642, 133),
      beach = near(6300, 202);
    const turn = reduced
      ? 0
      : -0.41 * glass +
        0.46 * bridge -
        0.57 * boats +
        0.608 * herd +
        0.431 * mill -
        0.38 * near(6003, 101) +
        0.628 * near(6321, 173);
    const lift = reduced
      ? 0
      : Math.max(0.29 * glass, bridge, boats, 0.66 * herd, 0.31 * mill, 1.21 * beach);
    const yaw = p.heading + turn;
    const dx = -Math.sin(yaw),
      dz = -Math.cos(yaw);
    const back = reduced ? 4.25 : 4.93 + 3.4 * lift;
    const up = (reduced ? 1.76 : 2.04 + 2.87 * lift) - back * Math.tan(p.pitch);
    eye.set(p.x - dx * back, p.y + up, p.z - dz * back);
    // The renderer adds 1.35 m to its look-at point. Pitch down enough to
    // keep the rear contact patch at the same height through each lift.
    const depression = Math.atan2(up + 0.5 * Math.sin(p.pitch), back - 0.5 * Math.cos(turn)) - 0.39;
    ahead.x = eye.x + 14 * dx;
    ahead.y = eye.y - 14 * Math.tan(depression) - 1.35;
    ahead.z = eye.z + 14 * dz;
  }
  update(0, 0, false);
  return {
    group,
    materials: { ParkCrowns: canopy, ParkLawns: turf, Land: terrain },
    update,
    frameView,
    measure(camera: Camera) {
      state.glassX = screenX(dome, camera);
      state.millX = screenX(sails, camera);
      state.surfX = screenX(waves[22]!, camera);
      return state;
    },
    dispose() {
      group.removeFromParent();
      for (const item of owned) item.dispose();
      group.clear();
    },
  };
}
