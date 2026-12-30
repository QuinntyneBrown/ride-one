import type { Backend, CourseRenderer, CourseFrame, Segment } from '@telo/api';
import {
  AgXToneMapping,
  Color,
  Scene,
  Mesh,
  PlaneGeometry,
  MeshBasicMaterial,
  MeshStandardNodeMaterial,
  PerspectiveCamera,
  WebGPURenderer,
  Fog,
  DirectionalLight,
  HemisphereLight,
  CanvasTexture,
  NearestFilter,
} from 'three/webgpu';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { loadTabletCaribana } from './world-caribana-tablet';
import { RoadBend } from './world-bend';
import { bendAhead, bendPoint, lean, BEND_SAMPLES } from './scene-bend';
import { chaseCamera } from './chase-camera';
import { CourseCyclistKit, type RiderModel } from './course-cyclist';
import { RiderBody } from './rider-body';
import { vertexFinish } from './rider-finish';
import { outOfTheSaddle } from './rider-stance';
import { FrameBudget } from './frame-budget';
import { elevation } from './caribana-elevation';

const LENGTH = 6555;
const STREET = { bend: { angle: 24, length: 360 } };

// Retain net ascent across the seam so the next lap never starts with a cliff.
function altitude(distance: number): number {
  const lap = Math.floor(distance / LENGTH);
  const metres = distance - lap * LENGTH;
  const index = Math.floor(metres / 25);
  const fraction = (metres - index * 25) / Math.min(25, LENGTH - index * 25);
  return (
    lap * elevation[elevation.length - 1] +
    elevation[index] +
    fraction * (elevation[index + 1] - elevation[index])
  );
}

function finishLine() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 4;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 32; x++) {
      ctx.fillStyle = (x + y) % 2 ? 'white' : 'black';
      ctx.fillRect(x, y, 1, 1);
    }
  const map = new CanvasTexture(canvas);
  map.magFilter = NearestFilter;
  const line = new Mesh(new PlaneGeometry(12, 1.5, 32, 4), new MeshBasicMaterial({ map }));
  line.rotation.x = -Math.PI / 2;
  return line;
}

/** Ride's production tablet street, with Ride One's solo cyclist and active clock. */
export class CaribanaRenderer implements CourseRenderer {
  backend: Backend = 'webgl2';
  private renderer?: WebGPURenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(66, 1, 0.1, 6000);
  private readonly owned: { dispose(): void }[] = [];
  private readonly bend = new RoadBend();
  private readonly chase = chaseCamera(0, LENGTH);
  private readonly eye = { x: 0, z: 0 };
  private readonly look = { x: 0, z: 0 };
  private readonly samples = new Float32Array(BEND_SAMPLES * 4);
  private readonly budget = new FrameBudget(3, 1);
  private period = 0;
  private size = [0, 0, 1];
  private street?: Awaited<ReturnType<typeof loadTabletCaribana>>;
  private rider?: RiderModel;
  private kit?: CourseCyclistKit;
  private line?: ReturnType<typeof finishLine>;
  private speed = 0;
  private metres = 0;
  private base = 0;
  private readonly height = (ahead: number) => altitude(this.metres + ahead) - this.base;
  async start(
    canvas: HTMLCanvasElement,
    _nextFrame: () => Promise<void>,
    segments: readonly Segment[],
  ): Promise<boolean> {
    const seconds = segments.reduce((sum, segment) => sum + segment.duration, 0);
    if (!seconds) return false;
    this.speed = LENGTH / seconds;
    try {
      const renderer = (this.renderer = new WebGPURenderer({ canvas, antialias: true }));
      await renderer.init();
      renderer.toneMapping = AgXToneMapping;
      renderer.toneMappingExposure = 0.5;
      this.backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend
        ? 'webgpu'
        : 'webgl2';
      const street = (this.street = await loadTabletCaribana(this.owned));
      const body = await RiderBody.load();
      this.owned.push(body);
      const plain = new MeshStandardNodeMaterial({ vertexColors: true });
      vertexFinish(plain);
      const kit = (this.kit = new CourseCyclistKit(plain, body, false, true));
      this.owned.push(kit, plain);
      const jersey = new Color(
        getComputedStyle(canvas).getPropertyValue('--jersey-you').trim() || 0xd7ff3a,
      );
      const rider = (this.rider = kit.make(jersey, 4, true, 0.8));
      this.owned.push(...rider.owned);
      const line = (this.line = finishLine());
      this.owned.push(line.geometry, line.material, line.material.map!);
      street.group.add(line);
      this.bend.apply(street.group, new Set(street.backdrop));
      const sky = new SkyMesh();
      sky.scale.setScalar(4500);
      sky.turbidity.value = 2.8;
      sky.rayleigh.value = 1.9;
      sky.mieCoefficient.value = 0.003;
      const sun = new DirectionalLight(0xffe7c4, 3.9);
      sun.position.setFromSphericalCoords(80, (50 * Math.PI) / 180, (-35 * Math.PI) / 180);
      sky.sunPosition.value.copy(sun.position).normalize();
      const fill = new HemisphereLight(0x7fb8ea, 0x4f8a3a, 0.7);
      this.scene.fog = new Fog(0xd3e2ef, 130, 1200);
      this.scene.add(sky, sun, fill, street.group, rider.group);
      this.owned.push(sun, fill, sky.geometry, sky.material);
      return true;
    } catch {
      return false;
    }
  }
  resize(width: number, height: number, pixelRatio: number) {
    if (!this.renderer || !width || !height) return;
    this.size = [width, height, pixelRatio];
    this.renderer.setPixelRatio(Math.min(pixelRatio, [0.75, 1, 1.5][this.budget.tier]));
    this.renderer.setSize(width, height, false);
    this.camera.setViewOffset(width, height, 0, height * 0.19, width, height);
  }
  draw(frame: CourseFrame, intervalMs: number) {
    const { street, rider, renderer, line } = this;
    if (!street || !rider || !renderer || !line) return;
    const s = (this.metres = frame.time * this.speed);
    this.base = altitude(s);
    street.setTime(frame.reducedMotion ? 0 : frame.time);
    street.place(s, this.height);
    bendAhead(STREET, s, this.samples);
    this.bend.update(this.samples, this.height);
    const { height, pitch } = street.deck;
    rider.group.position.y = height + 0.02;
    rider.group.rotation.set(pitch, 0, lean(STREET, s, this.speed), 'YXZ');
    this.kit?.roll(s);
    rider.pose(frame.reducedMotion ? 0 : frame.crank, outOfTheSaddle(Math.tan(pitch) * 100));
    const ahead = Math.round(s / LENGTH) * LENGTH - s;
    line.visible = s + ahead > 0 && ahead >= -8 && ahead < 155;
    if (line.visible) {
      // Match the same 24 m asphalt chord as the rider's wheels.
      const start = Math.floor((s + ahead) / 24) * 24 - s;
      const rise = this.height(start + 24) - this.height(start);
      line.position.set(0, this.height(start) + ((ahead - start) * rise) / 24 + 0.055, -ahead);
      line.rotation.x = -Math.PI / 2 + Math.atan(rise / 24);
    }
    const { behind, above } = chaseCamera(s % LENGTH, LENGTH, this.chase);
    const follow = behind + 1.45;
    const eye = bendPoint(this.samples, 0, follow, this.eye);
    const look = bendPoint(this.samples, 0, -14, this.look);
    this.camera.position.set(eye.x, this.height(-follow) + above, eye.z);
    this.camera.lookAt(look.x, this.height(14) + 1.35, look.z);
    renderer.render(this.scene, this.camera);
    if (this.period && intervalMs && this.budget.frame(intervalMs, this.period))
      this.resize(this.size[0], this.size[1], this.size[2]);
  }
  setFramePeriod(ms: number) {
    this.period = ms;
    this.budget.restart();
  }
  pauseBudget() {
    this.period = 0;
  }
  dispose() {
    for (const resource of this.owned) resource.dispose();
    this.owned.length = 0;
    this.scene.clear();
    void this.renderer?.dispose();
    this.renderer = undefined;
  }
}
