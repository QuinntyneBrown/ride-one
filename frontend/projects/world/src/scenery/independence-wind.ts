import {
  BufferGeometry,
  CanvasTexture,
  Mesh,
  RepeatWrapping,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  OctahedronGeometry,
} from 'three/webgpu';
import type { Course } from './course';

/** The folded blade has a pointed tip, scalloped sides and a narrow petiole. */
function aspenLeaf() {
  const geometry = new BufferGeometry();
  const blade = [
    0, 1, 0, -0.71, 0.27, 0.14, -0.79, -0.26, 0.19, -0.47, -0.62, 0.1, 0, -0.55, 0, 0.46, -0.63,
    -0.09, 0.8, -0.25, 0.18, 0.69, 0.35, 0.18, 0, 0.15, -0.2, 0.08, -0.56, 0.02, -0.15, -1.08, 0,
  ];
  geometry.setAttribute('position', new Float32BufferAttribute(blade, 3));
  const faces: number[] = [];
  for (let i = 0; i < 8; i++) faces.push(8, i, (i + 1) % 8);
  geometry.setIndex([...faces, 4, 9, 10]);
  return geometry;
}

/** Project overlapping shadows on the actual four-metre asphalt samples, including changes of grade. */
function groveShade(course: Course) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  let seed = 2140;
  const value = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  for (let tree = 0; tree < 4; tree++) {
    const y = 40 + tree * 235 + value() * 87;
    g.globalAlpha = 0.58;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(155, y + 99);
    g.lineWidth = 3 + value() * 5;
    g.stroke();
    for (let branch = 0; branch < 7; branch++) {
      const x = 47 + value() * 196,
        dy = y + 0.64 * x + value() * 125 - 78;
      g.beginPath();
      g.moveTo(83, y + 54);
      g.lineTo(x, dy);
      g.lineWidth = 0.9 + value() * 1.75;
      g.stroke();
      g.globalAlpha = 0.41;
      for (let cluster = 0; cluster < 94; cluster++) {
        const angle = value() * Math.PI * 2;
        const radius = value() * 61;
        g.beginPath();
        g.ellipse(
          x + radius * Math.cos(angle),
          dy + radius * Math.sin(angle),
          2 + value() * 9,
          1 + value() * 6,
          angle,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }
  }
  // The outer crowns thin out in open air at the end of the strip.
  const fade = g.createLinearGradient(0, 0, 0, 1024);
  fade.addColorStop(0, 'transparent');
  fade.addColorStop(0.12, 'white');
  fade.addColorStop(0.88, 'white');
  fade.addColorStop(1, 'transparent');
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = fade;
  g.fillRect(0, 0, 256, 1024);
  const shade = new CanvasTexture(canvas);
  shade.wrapT = RepeatWrapping;
  const points: number[] = [],
    uvs: number[] = [],
    faces: number[] = [];
  for (const [start, end] of [
    [-40, 280],
    [624, 784],
    [1280, 1472],
    [2064, 2352],
    [3184, 3376],
    [3952, 4144],
  ] as const) {
    for (let d = start; d <= end; d += 4) {
      const i = points.length / 3;
      for (const side of [-1, 1]) {
        const p = course.place(d, side * 3.57);
        points.push(p.x, p.y + 0.041, p.z);
        uvs.push(0.5 + side * 0.5, (d - start) / 32);
      }
      if (d !== start) faces.push(i - 2, i - 1, i, i, i - 1, i + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(faces);
  const mesh = new Mesh(
    geometry,
    new MeshBasicMaterial({
      map: shade,
      transparent: true,
      opacity: 0.51,
      color: 0x0a111c,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  mesh.material.forceSinglePass = true;
  return mesh;
}

/** World-anchored leaves, ripples and spray. Keep only the rows near the bike. */
export function valleyMotion(course: Course, root: Group) {
  const shadow = groveShade(course);
  root.add(shadow);
  const part = new Object3D();
  const point = course.place(0);
  const leaf = new InstancedMesh(aspenLeaf(), new MeshBasicMaterial({ side: DoubleSide }), 128);
  const spray = new InstancedMesh(new OctahedronGeometry(1), new MeshBasicMaterial(), 168);
  const colour = new Color();
  const gold = [0xfbb315, 0xffd146, 0xffec69, 0xe47f13, 0xeaa527];
  const foam = [0xc0e5e4, 0xe0f9ec, 0xffffff, 0x95d5da];
  for (const batch of [leaf, spray]) {
    batch.instanceMatrix.setUsage(DynamicDrawUsage);
    batch.frustumCulled = false;
    root.add(batch);
    const tones = batch === leaf ? gold : foam;
    for (let i = 0; i < batch.count; i++)
      batch.setColorAt(i, colour.setHex(tones[i % tones.length]!));
  }
  function fall(seconds: number, metres: number) {
    // Each tree's seeds retain the same slot when the front of the window advances.
    const first = Math.floor((metres - 4) / 2);
    for (let i = 0; i < leaf.count; i++) {
      const tree = first + Math.floor(i / 4);
      const slot = ((tree + 32) % 32) * 4 + (i % 4);
      const seed = 2.131 * slot;
      const turn = seconds * (2.4 + 0.7 * Math.sin(seed)) + seed;
      const age = (seconds * (0.14 + 0.04 * Math.cos(seed)) + slot * 0.618) % 1;
      const side = i % 2 === 0 ? 1 : -1;
      const d = 2 * tree + Math.sin(turn);
      const lane = side * (3.62 + 1.39 * Math.sin(seed * 1.33) + 0.39 * Math.cos(turn));
      const p = course.place(d, lane, point);
      const scale = (0.062 + 0.023 * Math.cos(seed)) * Math.sin(Math.PI * age) ** 0.45;
      part.position.set(p.x, p.y + 0.15 + 6.3 * (1 - age) + 0.06 * Math.sin(turn), p.z);
      part.rotation.set(
        0.5 * Math.cos(turn * 1.7),
        turn,
        0.51 * Math.sin(seed) + 0.72 * Math.sin(turn),
      );
      part.scale.setScalar(scale);
      part.updateMatrix();
      leaf.setMatrixAt(slot, part.matrix);
    }
    leaf.instanceMatrix.needsUpdate = true;
  }
  function stream(seconds: number, metres: number) {
    const first = Math.floor((metres - 5) / 3);
    for (let i = 0; i < spray.count; i++) {
      const row = first + Math.floor(i / 7);
      const slot = (row % 24) * 7 + (i % 7);
      const age = (seconds * (0.48 + 0.15 * Math.sin(slot)) + slot * 0.73) % 1;
      const d = row * 3 + 3 * (1 - age);
      const lane = 10 + 2 * Math.sin(d / 55) + 0.92 * ((i % 7) - 3) + 0.38 * Math.sin(slot + age);
      const p = course.place(d, lane, point);
      const size = Math.sin(age * Math.PI);
      part.position.set(p.x, p.y - 0.946 + 0.045 * size, p.z);
      part.rotation.set(p.pitch, p.heading + 0.21 * Math.cos(slot), 0.11);
      part.scale.set(0.09 + 0.19 * size, 0.095 * size, 0.74 * size);
      part.updateMatrix();
      spray.setMatrixAt(slot, part.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  }
  return {
    update(seconds: number, metres: number) {
      shadow.visible = metres < 4210;
      leaf.visible = metres < 4610;
      spray.visible = metres >= 1940 && metres <= 2480;
      if (leaf.visible) fall(seconds, metres);
      if (spray.visible) stream(seconds, metres);
    },
    report(metres: number) {
      const leafSlot = (Math.floor((metres + 10) / 2) % 32) * 4;
      const spraySlot = (Math.floor((metres + 10) / 3) % 24) * 7 + 3;
      return {
        leafDrift: leaf.visible ? leaf.instanceMatrix.array[leafSlot * 16 + 13] : null,
        foamDrift: spray.visible ? spray.instanceMatrix.array[spraySlot * 16 + 12] : null,
      };
    },
    dispose() {
      shadow.geometry.dispose();
      shadow.material.map?.dispose();
      shadow.material.dispose();
      for (const batch of [leaf, spray]) {
        batch.geometry.dispose();
        batch.material.dispose();
        batch.dispose();
      }
    },
  };
}
