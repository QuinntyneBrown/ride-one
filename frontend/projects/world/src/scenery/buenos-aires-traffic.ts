import { portenoSigns, portenoWindows, vehicleMarkings, vehicleShadow } from './avenida-atlas';
import { TrafficLane, trafficStreams } from './avenida-vehicles';
import { IslandCrossing } from './avenida-crossing';
import { roadView } from './road-view';
import {
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
  type Vector3,
} from 'three/webgpu';
import { positionWorld, sin, vertexColor } from 'three/tsl';
import type { Course, CoursePlace } from './course';
const point = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
// Station, half span, forward/right bearing, eye level, aim, chase distance.
const views = [
  [80, 60, 29, 13, 2.23, 2.31, 6.1],
  [3210, 78, 21, -28, 2.08, 2.1, 5.9],
  [6740, 143, 97, 51, 1.891, 7.11, 10.97],
  [9780, 117, 45, -95, 2.03, 3.19, 6.42],
  [13620, 68, 23, 18, 2.03, 2.04, 5.6],
  [17530, 285, 168, -63, 2.09, 3.28, 7.66],
] as const;
function ease(t: number) {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
}
export class BuenosAiresTraffic {
  readonly root = new Group();
  readonly materials = {
    AvenidaPavement: new MeshBasicNodeMaterial({ side: DoubleSide }),
    PortenoFacades: new MeshBasicMaterial({ side: DoubleSide }),
    EvitaSteel: new MeshBasicMaterial({ side: DoubleSide }),
    TeatroColon: new MeshBasicMaterial({ side: DoubleSide }),
    AvenidaTrees: new MeshBasicMaterial({ side: DoubleSide, alphaTest: 0.45 }),
    PortenoBoards: new MeshBasicMaterial({ side: DoubleSide }),
  };
  private readonly p = point();

  private readonly lanes: TrafficLane[];
  private readonly crossing: IslandCrossing;
  private readonly shown = {
    taxiTravel: 0,
    taxiRoll: 0,
    busTravel: 0,
    southboundTravel: 0,
    motoTravel: 0,
    crossingCountdown: null as number | null,
    crossingStride: null as number | null,
  };
  static async load(course: Course) {
    const results = await Promise.allSettled(
      ['facades', 'evita', 'colon', 'trees', 'boards', 'colectivo'].map((k) =>
        new TextureLoader().loadAsync('courses/nuevedejulio-' + k + '.webp'),
      ),
    );
    const imgs = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      error = results.find((r) => r.status === 'rejected');
    if (error) {
      for (const img of imgs) img.dispose();
      throw error.reason;
    }
    return new BuenosAiresTraffic(course, imgs);
  }
  private constructor(
    private readonly course: Course,
    private readonly images: Texture[],
  ) {
    for (const img of images) {
      img.colorSpace = SRGBColorSpace;
      img.flipY = false;
    }
    const [facades, evita, colon, trees, boards, bus] = images;
    this.materials.PortenoFacades.map = portenoWindows(facades!.image as CanvasImageSource);
    this.materials.PortenoFacades.alphaTest = 0.45;
    this.materials.EvitaSteel.map = evita!;
    this.materials.TeatroColon.map = colon!;
    this.materials.AvenidaTrees.map = trees!;
    this.materials.PortenoBoards.map = portenoSigns(
      boards!.image as HTMLImageElement,
      bus!.image as CanvasImageSource,
    );
    this.materials.PortenoBoards.alphaTest = 0.45;
    images.push(this.materials.PortenoFacades.map, this.materials.PortenoBoards.map);

    this.materials.AvenidaPavement.colorNode = vertexColor().rgb.mul(
      sin(positionWorld.x.mul(75).add(positionWorld.z.mul(81)))
        .mul(0.041)
        .add(0.96),
    );

    const markings = vehicleMarkings(),
      shadow = vehicleShadow();
    images.push(markings, shadow);
    this.lanes = trafficStreams.map((stream) => new TrafficLane(stream, markings, shadow));
    for (const stream of this.lanes) this.root.add(...stream.vehicles);
    this.crossing = new IslandCrossing(course);
    this.root.add(this.crossing.walker, this.crossing.signal);
  }

  update(metres: number, time: number) {
    for (const lane of this.lanes) lane.place(this.course, metres, time);
    this.crossing.update(metres, time);
    this.shown.taxiTravel = this.lanes[0]!.station;
    this.shown.taxiRoll = this.lanes[0]!.wheelAngle;
    this.shown.motoTravel = this.lanes[1]!.station;
    this.shown.busTravel = this.lanes[2]!.station;
    this.shown.southboundTravel = this.lanes[3]!.station;
    this.shown.crossingStride = this.crossing.stride;
    this.shown.crossingCountdown = this.crossing.countdown;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    for (const [station, span, forward, right, eye, rise, follow] of views) {
      const delta = Math.abs(metres - station);
      if (delta >= span) continue;
      const p = this.course.place(metres, 0, this.p);
      const s = Math.sin(p.heading),
        c = Math.cos(p.heading);
      const plaza = station === 17530;
      const t = plaza
        ? Math.min(1, (span - delta) / 101)
        : Math.min(1, (span - delta) / (0.8 * span));
      // Let the Obelisco rise into the sky on the approach. As the base
      // passes on the left, look through the railings to the north garden.
      const u = plaza ? ease((metres - 17526) / 193) : 0;
      const lift = plaza ? ease((metres - 17539) / 90) * (1 - ease((metres - 17632) / 46)) : 0;
      const f = forward - 162 * u;
      const r = right + 20 * u;
      roadView(
        camera,
        ahead,
        p,
        p.x - f * s + r * c,
        p.z - f * c - r * s,
        t * t * (3 - 2 * t),
        eye - 1.8 - 0.25 * lift,
        rise + lift * 3.52 + 14 * Math.sin(p.pitch),
        follow + 3.12 * lift - 1.67 * u,
        'alongside',
      );
    }
  }

  report() {
    return this.shown;
  }
  dispose() {
    this.root.clear();
    this.crossing.dispose();
    for (const lane of this.lanes) lane.dispose();
    for (const resource of [...Object.values(this.materials), ...this.images]) resource.dispose();
  }
}
