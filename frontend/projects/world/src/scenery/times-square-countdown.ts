import { aimAtLandmark } from './road-view';
import type { BufferGeometry, Texture, Vector3 } from 'three/webgpu';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  SphereGeometry,
  TextureLoader,
} from 'three/webgpu';
import { color, mix, positionWorld, sin, smoothstep, texture, uniform, uv } from 'three/tsl';
import type { Course, CoursePlace } from './course';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const views = [
  [120, 175, 0, 7],
  [1740, 1785, -6, 10],
  [3380, 3402, 15, 3.4],
  [5190, 5214, -4, 3.0],
  [7220, 7288, 0, 10.5],
  [8520, 8734, 0, 43],
] as const;

// Two columns of 512 × 128 cells, matched to the sign UVs in timessquare.py.
// The lettering is painted once. Only the three clock faces change per second.
function broadwayLights(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const tile = (index: number, background: string) => {
    ctx.setTransform(1, 0, 0, 1, (index % 2) * 512, Math.floor(index / 2) * 128);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 512, 128);
  };
  const label = (title: string, ink: string, size: number, y = 68) => {
    ctx.fillStyle = ink;
    ctx.font = '900 ' + size + 'px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, y, 478);
  };
  const bulb = (x: number, y: number, r: number, ink: string) => {
    ctx.beginPath();
    ctx.fillStyle = ink;
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const [index, text] of ['Broadway', '7 Avenue', 'W 47 St'].entries()) {
    tile(index, '#008555');
    ctx.strokeStyle = '#defff1';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 500, 116);
    label(text, '#ffffff', 93);
  }
  tile(3, '#130e29');
  label('NEW YORK   •   LIVE', '#6adffe', 53, 36);
  label('MIDNIGHT   ★   2027', '#ff6474', 52, 98);
  for (let index = 4; index <= 7; index++) {
    tile(index, index === 4 ? '#7b1026' : '#30142a');
    ctx.shadowColor = '#ff8d1b';
    ctx.shadowBlur = 10;
    for (let x = 10; x < 512; x += 14)
      for (let y = 9; y < 128; y += 14)
        if (index === 6 || x < 24 || x > 484 || y < 20 || y > 108) bulb(x, y, 5.6, '#fff2a5');
    if (index === 4) label('VELVET STAGE', '#fffbc4', 63);
    if (index === 5) {
      ctx.fillStyle = '#fff6cf';
      ctx.font = '900 118px Arial';
      ctx.shadowColor = '#ffae00';
      ctx.shadowBlur = 14;
      for (const [j, letter] of Array.from('2027').entries()) {
        ctx.save();
        ctx.translate(82 + j * 116, 64);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(letter, 0, 0, 87);
        ctx.restore();
      }
    }
    if (index === 7) {
      ctx.font = '900 66px Georgia, serif';
      ctx.fillStyle = '#fff2ac';
      for (const [i, char] of Array.from('BROADWAY').entries()) {
        ctx.save();
        ctx.translate(50 + i * 59, 64);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(char, 0, 0, 88);
        ctx.restore();
      }
    }
    ctx.shadowBlur = 0;
  }
  tile(8, '#d28a0e');
  ctx.fillStyle = '#201f23';
  ctx.fillRect(24, 4, 464, 120);
  // The UV cell is stretched to a tall signal housing.
  ctx.save();
  ctx.scale(11, 1);
  for (const [i, ink] of ['#58282b', '#4b3217', '#21ff9e'].entries()) {
    bulb(23, 23 + i * 41, 17, ink);
  }
  ctx.restore();
  for (let i = 9; i <= 10; i++) {
    tile(i, '#172952');
    const gradient = ctx.createLinearGradient(0, 0, 512, 80);
    const stops =
      i === 9
        ? ['#612acf', '#fd2871', '#ffaf52', '#fc1885', '#612acf']
        : ['#085cfc', '#48ecff', '#fcffff', '#74a7fc', '#085cfc'];
    stops.forEach((tone, n) => gradient.addColorStop(n / 4, tone));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 5, 512, 118);
    for (let n = 0; n < 44; n++) bulb(4 + n * 11.6, 12 + ((n * 71) % 99), 3 + (n % 5), '#ffffff70');
  }
  tile(11, '#f4f2e9');
  ctx.fillStyle = '#cc1b33';
  for (let j = 0; j < 13; j += 2) ctx.fillRect(0, j * 9.85, 512, 9.9);
  ctx.fillStyle = '#23376c';
  ctx.fillRect(0, 0, 218, 69);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 6 - (j % 2); i++)
      bulb(17 + 18 * (j % 2) + 36 * i, 6 + j * 7.2, 2.6, '#fff');
  tile(12, '#090921');
  ctx.shadowBlur = 14;
  ctx.shadowColor = '#ff951a';
  label('2027', '#ffcd61', 142, 71);
  ctx.shadowBlur = 0;
  const digits = ctx.getImageData(0, 768, 512, 128).data;
  for (let y = 6; y < 125; y += 9)
    for (let x = 6; x < 509; x += 9)
      if (digits[4 * (x + 512 * y)]! > 230) bulb(x, y, 3.4, '#ffffe0');
  tile(13, '#ee1026');
  label('t k t s', '#ffffff', 112);
  tile(14, '#640724');
  // Strips of light under each tread with a dark glass edge.
  ctx.fillStyle = '#ff0d21';
  ctx.fillRect(0, 4, 512, 116);
  ctx.fillStyle = '#ff5055';
  for (const y of [7, 48, 89]) ctx.fillRect(0, y, 512, 8);
  ctx.fillStyle = '#b61424';
  for (let x = 32; x < 512; x += 32) ctx.fillRect(x, 16, 1.5, 96);
  tile(15, '#0a0d1e');
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 17; x++) {
      const n = (x * 19 + y * 31 + x * y * 9) % 37;
      ctx.fillStyle = n < 3 ? '#ffdc9d' : n < 7 ? '#90bdd8' : n < 14 ? '#2a3956' : '#131a2a';
      ctx.fillRect(x * 30 + 2, y * 4, 23, 2.5);
    }
  const map = new CanvasTexture(canvas);
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function constellation(): CanvasTexture {
  // Three sizes of circular light clustered around a brighter centre.
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#163683';
  ctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 32; x++) {
      const a = x * 16 + 8,
        b = y * 16 + 8;
      const warm = (x + Math.round(3 * Math.sin(y * 0.51))) % 9 < 3;
      for (const [px, py, r] of [
        [a, b, 7.4],
        [a - 8, b - 8, 3.7],
        [a + 8, b, 1.5],
      ] as const) {
        ctx.fillStyle = warm ? '#ffac39' : '#51caff';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#f6ffff';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.72, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

function streetTexture(paper = false): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = paper ? '#000000' : '#202332';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 949;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const palette = ['#65606a', '#544550', '#8b7d79', '#212331', '#aca298'];
  for (let n = 0; !paper && n < 52000; n++) {
    ctx.fillStyle = palette[n % 5]!;
    ctx.globalAlpha = rand() * 0.57;
    ctx.fillRect(rand() * 512, rand() * 512, rand() * 2.3 + 0.5, rand() * 2 + 0.5);
  }
  // The fallen paper is baked into the street so it casts no additional draws at distance.
  for (let n = 0; n < (paper ? 1840 : 130); n++) {
    ctx.save();
    ctx.translate(rand() * 512, rand() * 512);
    ctx.rotate(rand() * 6.28);
    ctx.fillStyle = ['#ff2780', '#ffd731', '#00c893', '#6dcdff', '#aa5ce4'][n % 5]!;
    ctx.globalAlpha = 0.55 + rand() * 0.4;
    ctx.fillRect(0, 0, 2 + rand() * 5, 1.7 + rand() * 4.4);
    ctx.restore();
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export class TimesSquareCountdown {
  readonly root = new Group();
  readonly materials: Record<string, MeshBasicMaterial | MeshBasicNodeMaterial>;
  private readonly time = uniform(0);
  private readonly point = place();
  private readonly target = place();
  private readonly dummy = new Object3D();
  private readonly ball = new Group();
  private readonly boardCanvas = document.createElement('canvas');
  private readonly clockTexture: CanvasTexture;
  private readonly confetti: InstancedMesh;
  private readonly breath: InstancedMesh;
  private readonly geometries: BufferGeometry[] = [];
  private readonly local: MeshBasicMaterial[] = [];
  private readonly poses = {
    countdownNumeral: null as number | null,
    confettiHeight: null as number | null,
    breathRadius: null as number | null,
  };
  private lastSecond = -1;
  static async load(course: Course) {
    const loader = new TextureLoader();
    const res = await Promise.allSettled(
      ['facades', 'displays', 'revellers', 'police', 'signs'].map((n) =>
        loader.loadAsync('courses/timessquare-' + n + '.webp'),
      ),
    );
    const maps = res.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const error = res.find((r) => r.status === 'rejected');
    if (error) {
      for (const map of maps) map.dispose();
      throw error.reason;
    }
    return new TimesSquareCountdown(course, maps);
  }
  private constructor(
    private readonly course: Course,
    private readonly maps: Texture[],
  ) {
    for (const map of maps) {
      map.colorSpace = SRGBColorSpace;
      map.flipY = false;
      map.anisotropy = 4;
    }
    const [facades, ads, crowds, officers, signs] = maps;
    const pavement = streetTexture();
    const lamps = broadwayLights();
    const jewels = constellation();
    const paperMap = streetTexture(true);
    maps.push(pavement, lamps, jewels, paperMap);
    const asphalt = new MeshBasicNodeMaterial({ side: DoubleSide }),
      walk = new MeshBasicNodeMaterial({ side: DoubleSide });
    const w = positionWorld.xz;
    const stone = texture(pavement, w.mul(0.25)).rgb;
    // Reflections break up across paving seams and wet patches. Keep the
    // centreline darker and the paper heaviest around the feet of the fences.
    const across = uv().x;
    const d = uv().y;
    const puddle = texture(pavement, w.mul(0.083)).r;
    const shimmer = stone.r.mul(36).add(sin(d.mul(0.82)).mul(0.38));
    const bands = sin(across.mul(2.3).add(w.x.mul(0.066)).add(shimmer));
    const wave = sin(across.mul(0.93).add(d.mul(0.077)).add(this.time.mul(0.24)));
    const hue = smoothstep(-0.6, 0.68, wave.add(across.mul(0.061)));
    const reflection = mix(color(0xfe4d7d), color(0x2bbcfe), hue);
    const gloss = smoothstep(0.32, 1, bands).mul(smoothstep(0.01, 0.074, puddle));
    const gold = smoothstep(0.75, 1, sin(across.mul(1.5).add(d.mul(0.14)).add(shimmer)));
    const curb = smoothstep(1.4, 7.75, across.abs());
    const scatter = texture(paperMap, w.mul(0.15)).rgb.mul(smoothstep(6750, 8500, positionWorld.x));
    asphalt.colorNode = stone
      .mul(0.8)
      .add(
        reflection
          .mul(gloss.mul(0.4).add(0.024))
          .add(color(0xffcc85).mul(gold).mul(gloss).mul(0.5))
          .mul(curb.mul(0.73).add(0.27)),
      )
      .add(scatter.mul(curb.mul(1.16).add(0.12)));
    walk.colorNode = stone.mul(1.25).add(reflection.mul(0.062)).add(scatter);
    const led = new MeshBasicNodeMaterial({ side: DoubleSide });
    led.colorNode = texture(ads!, uv()).rgb.mul(
      sin(positionWorld.x.mul(0.023).add(this.time.mul(0.67)))
        .mul(0.16)
        .add(1.14),
    );
    this.materials = {
      Land: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
      BroadwayLights: new MeshBasicMaterial({ map: lamps, side: DoubleSide }),
      BoothGlass: new MeshBasicMaterial({
        color: 0x98e1ff,
        opacity: 0.28,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
      BroadwayAsphalt: asphalt,
      BroadwaySidewalk: walk,
      MidtownFacades: new MeshBasicMaterial({ map: facades, side: DoubleSide }),
      BroadwayLED: led,
      WinterCrowds: new MeshBasicMaterial({ map: crowds, side: DoubleSide, alphaTest: 0.42 }),
      PlazaOfficers: new MeshBasicMaterial({ map: officers, side: DoubleSide, alphaTest: 0.42 }),
      PlazaSigns: new MeshBasicMaterial({ map: signs, side: DoubleSide }),
    };
    this.boardCanvas.width = 640;
    this.boardCanvas.height = 256;
    this.clockTexture = new CanvasTexture(this.boardCanvas);
    this.clockTexture.colorSpace = SRGBColorSpace;
    const display = new MeshBasicMaterial({ map: this.clockTexture, side: DoubleSide, fog: false });
    this.local.push(display);
    const screen = new PlaneGeometry(15.6, 6.24);
    this.geometries.push(screen);
    for (const [d, lane, lift] of [
      [7288, 0, 10.85],
      [8733.4, 0, 58.23],
      [1804, 0, 10.85],
    ]) {
      const board = new Mesh(screen, display);
      const p = course.place(d, lane, this.point);
      board.position.set(p.x, p.y + lift, p.z);
      board.rotation.y = p.heading;
      this.root.add(board);
    }
    const crystal = new SphereGeometry(4.65, 32, 24);
    const c = new Color();
    const glass = new MeshBasicMaterial({ map: jewels, fog: false });
    this.ball.add(new Mesh(crystal, glass));
    this.geometries.push(crystal);
    this.local.push(glass);
    this.root.add(this.ball);
    const paper = new PlaneGeometry(0.129, 0.109);
    const sheet = new MeshBasicMaterial({ side: DoubleSide, fog: false });
    this.confetti = new InstancedMesh(paper, sheet, 1450);
    for (let i = 0; i < this.confetti.count; i++)
      this.confetti.setColorAt(
        i,
        c.setHex([0xff259d, 0xffcf35, 0x56e6ff, 0xfffce6, 0x9b54ff][i % 5]!),
      );
    this.confetti.frustumCulled = false;
    this.root.add(this.confetti);
    const puff = new SphereGeometry(1, 7, 5);
    const mist = new MeshBasicMaterial({
      color: 0xb9b7c5,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    });
    this.breath = new InstancedMesh(puff, mist, 18);
    this.breath.frustumCulled = false;
    this.root.add(this.breath);
    this.geometries.push(paper, puff);
    this.local.push(sheet, mist);
    this.update(0, 0);
  }
  private paintCountdown(seconds: number) {
    if (this.lastSecond === seconds) return;
    const ctx = this.boardCanvas.getContext('2d')!;
    ctx.fillStyle = '#0b1231';
    ctx.fillRect(0, 0, 640, 256);
    ctx.fillStyle = '#36e5ff';
    ctx.fillRect(0, 0, 640, 6);
    ctx.fillStyle = '#ff2368';
    ctx.fillRect(0, 247, 640, 9);
    for (let y = 16; y < 245; y += 16) {
      ctx.fillRect(14, y, 9, 10);
      ctx.fillRect(617, y, 9, 10);
    }
    ctx.fillStyle = '#ffd78c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(seconds ? 'TIMES SQUARE' : 'HAPPY NEW YEAR', 320, 56);
    ctx.fillStyle = '#fcf0c7';
    ctx.font = 'bold 138px monospace';
    ctx.fillText(
      seconds
        ? Math.floor(seconds / 60)
            .toString()
            .padStart(2, '0') +
            ':' +
            (seconds % 60).toString().padStart(2, '0')
        : '2027',
      320,
      202,
    );
    this.clockTexture.needsUpdate = true;
    this.lastSecond = seconds;
  }
  update(metres: number, t: number) {
    this.time.value = t;
    const seconds = Math.max(0, Math.ceil(this.course.duration - t));
    this.paintCountdown(seconds);
    this.poses.countdownNumeral = seconds;
    const p = this.course.place(8735.2, 0, this.point);
    this.ball.position.set(
      p.x,
      p.y + 73 + 12 * Math.min(1, Math.max(0, this.course.duration - t) / 60),
      p.z,
    );
    this.ball.rotation.y = t * 0.13;
    this.confetti.visible = metres > 6800;
    this.breath.visible = Math.abs(metres - 5190) < 310;
    if (this.confetti.visible) {
      const step = Math.floor(metres / 10) * 10;
      for (let i = 0; i < this.confetti.count; i++) {
        const origin = step - 9 + ((i * 17 - (step % 90) + 90) % 90);
        const time = (t * (0.19 + (i % 5) * 0.016) + i * 0.317) % 1;
        const lane =
          9.5 * Math.sin(i * 28.641) +
          1.4 * Math.sin(t * 0.61 + i) +
          1.6 * Math.sin(i * 0.27 + t * 0.57);
        const q = this.course.place(origin, lane, this.point);
        const y = 0.19 + (11 + (i % 18)) * (1 - time);
        this.dummy.position.set(q.x, q.y + y, q.z);
        this.dummy.rotation.set(i + t * 2.4, i * 0.7 + t * 1.6, i + t * 0.82);
        this.dummy.scale.setScalar(0.72 + (i % 4) * 0.27);
        this.dummy.updateMatrix();
        this.confetti.setMatrixAt(i, this.dummy.matrix);
        if (i === 0) this.poses.confettiHeight = y;
      }
      this.confetti.instanceMatrix.needsUpdate = true;
    }
    if (this.breath.visible) {
      for (let i = 0; i < this.breath.count; i++) {
        const age = (t * 0.47 + i * 0.31) % 1,
          rad = 0.04 + 0.16 * Math.sin(Math.PI * age);
        const d = 5167 + (i % 9) * 6.2,
          side = i < 9 ? -1 : 1;
        const q = this.course.place(d, side * (10.9 + age * 0.45), this.point);
        this.dummy.position.set(q.x, q.y + 1.72 + age * 0.27, q.z);
        this.dummy.scale.set(rad * 1.38, rad * 0.68, rad);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.breath.setMatrixAt(i, this.dummy.matrix);
        if (i === 0) this.poses.breathRadius = rad;
      }
      this.breath.instanceMatrix.needsUpdate = true;
    }
  }
  frameView(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [at, to, lane, lift] of views) {
      const gap = Math.abs(at - metres);
      if (gap > 50) continue;
      const r = this.course.place(metres, 0, this.point),
        p = this.course.place(to, lane, this.target);
      const w = Math.min(1, (50 - gap) / 23);
      aimAtLandmark(camera, ahead, r, p, w, lift, 2.35, 4.8, 18.8);
    }
  }
  report() {
    return this.poses;
  }
  dispose() {
    this.root.clear();
    this.confetti.dispose();
    this.breath.dispose();
    for (const item of new Set([
      ...this.geometries,
      ...this.local,
      ...Object.values(this.materials),
      ...this.maps,
      this.clockTexture,
    ]))
      item.dispose();
  }
}
