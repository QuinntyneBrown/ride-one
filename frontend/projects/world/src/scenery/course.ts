// A course: a map built in Blender from the class it is modelled after (ADR 0034, L2-166). The Blender pipeline
// (tools/blender/build_course.py) writes the road's centre line and the plan's stages along it beside the map's glb;
// this reads that file and answers where the ride's clock puts the rider on the road. No Three.js here.
import type { SegmentKind } from '@telo/api';

/** One stage of the course: a segment of the class's plan, with the stretch of road it rides. */
export interface CourseStage {
  readonly kind: SegmentKind;
  /** Whole seconds from the plan's start. */
  readonly start: number;
  readonly duration: number;
  /** The target resistance, 1 to 32: what the stretch's gradient is laid from. */
  readonly level: number;
  /** In rpm: with the duration, what the stretch's length is laid from. */
  readonly cadenceAim: number;
  /** Metres from the start line. */
  readonly from: number;
  readonly to: number;
}

/** `<id>.course.json` as the Blender pipeline writes it. */
export interface CourseFile {
  readonly atmosphere?: string;
  readonly scenicLap?: number;
  readonly landscape?: readonly {
    readonly model: string;
    readonly kind: 'bed' | 'tree' | 'fixture';
    /** Metres along, metres right, rise from the unbanked centre, in triplets. */
    readonly sites: readonly number[];
  }[];
  readonly id: string;
  readonly name: string;
  readonly lengthMetres: number;
  readonly durationSeconds: number;
  /** Metres between the centre line's points. */
  readonly step: number;
  /** The point on the start line: the road runs on before it and after the finish. */
  readonly startIndex: number;
  readonly roadHalfWidth: number;
  /** Where the light comes from, a unit vector in the map's axes. */
  readonly sun: readonly [number, number, number];
  readonly stages: readonly CourseStage[];
  /** The centre line, x, y, z a point, in the glb's axes (+Y up), metres. */
  readonly points: readonly number[];
  /** Outward cross-slope in degrees, sampled beside each centre-line point on a banked track. */
  readonly tornantiMetres?: readonly number[];
  readonly bankDegrees?: readonly number[];
  /** The world's sky from the horizon up, as `#rrggbb`; a course without one is drawn in Ibiza's sunset. */
  readonly sky?: readonly string[];
  /** The haze the distance fades into. */
  readonly haze?: string;
  /** The sun's (or the moon's) light. */
  readonly light?: { readonly colour: string; readonly intensity: number };
  /** The fill light from the sky and from the ground. */
  readonly fill?: readonly [string, string];
  /** Whether the sheet round the land is the sea: the app draws it as water. */
  readonly sea?: boolean;
  /** Whether it is night: the land's lights stand in the water. */
  readonly night?: boolean;
  /**
   * Coloured lights that stand still (a neon sign, a bridge's lit cables), five numbers each: x and z in the
   * glb's axes, the colour as one number (0xRRGGBB), the metres it reaches and how strong it is beneath it.
   */
  readonly lights?: readonly number[];
  /** How hard it is raining, from 0, not at all, to 1; a course that names none has no rain. */
  readonly rain?: number;
  /** How wet the ground is, from 0, dry, to 1, standing water everywhere; a course that names none is dry. */
  readonly wet?: number;
  readonly ligurianCoast?: {
    readonly crossings: readonly number[];
    readonly harbours: readonly {
      readonly station: number;
      readonly shore: readonly (readonly [number, number])[];
    }[];
  };
  readonly pacificPark?: {
    readonly wheelCentre: readonly [number, number, number];
    readonly wheelRadius: number;
    readonly track: readonly (readonly [number, number, number])[];
  };
  readonly rifugioFlags?: readonly {
    readonly station: number;
    readonly position: readonly [number, number, number];
    readonly yaw: number;
    readonly pattern: number;
  }[];
  readonly headland?: {
    readonly lookouts: readonly number[];
    readonly surf: readonly (readonly [number, number, number])[];
  };
  /** Thermal soaring paraglider orbits above high mountain passes. */
  readonly gliders?: readonly {
    readonly center: readonly [number, number, number];
    readonly radiusX: number;
    readonly radiusZ: number;
    readonly liftAmplitude: number;
    readonly periodSeconds: number;
  }[];
  /** Aerial reversible cableway spans (e.g. Funivia Sass Pordoi). */
  readonly cableways?: readonly {
    readonly from: readonly [number, number, number];
    readonly to: readonly [number, number, number];
    readonly sag: number;
    readonly traverseSeconds: number;
    readonly dwellSeconds: number;
    readonly yaw?: number;
  }[];
  /** The street lamps that light the ground, where the course has them. */
  readonly lamps?: {
    /** Metres of road between one lamp and the next, on both sides. */
    readonly every: number;
    /** Metres from the start line to a lamp: negative is before it. */
    readonly first: number;
    /** Metres from the road's centre line to the light, either side. */
    readonly across: number;
    /** The light's height above the road, in metres. */
    readonly height: number;
    readonly colour: string;
  };
}

/** A course's street lamps, as numbers the ground's material reads. */
export interface CourseLamps {
  readonly every: number;
  readonly first: number;
  readonly across: number;
  readonly height: number;
  readonly colour: number;
}

/** How a course's world is lit and what its sky is, as colours Three.js reads. */
export interface CourseLook {
  readonly sky: readonly number[];
  readonly haze: number;
  readonly light: { readonly colour: number; readonly intensity: number };
  readonly fill: readonly [number, number];
}

/** Ibiza Sunset Strip's sunset: the look of a course file that names none. */
const SUNSET: CourseLook = {
  sky: [0xffc27a, 0xf7a070, 0xe0708a, 0x7a4f9a, 0x2f2a5e],
  haze: 0xf2a77a,
  light: { colour: 0xff9a5a, intensity: 2.6 },
  fill: [0xffd9c0, 0x6a5a7a],
};

/** `#rrggbb` as a number, or null for anything else: the file is data, read as nothing else. */
function colour(value: unknown): number | null {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? parseInt(value.slice(1), 16)
    : null;
}

/** The course's sky, haze and lights; each part it does not name, or names wrongly, is the sunset's. */
export function courseLook(file: CourseFile): CourseLook {
  const sky = Array.isArray(file.sky) ? file.sky.map(colour) : [];
  const fill = Array.isArray(file.fill) ? file.fill.map(colour) : [];
  const light = colour(file.light?.colour);
  const intensity = file.light?.intensity;
  return {
    sky: sky.length >= 2 && sky.every((c) => c !== null) ? (sky as number[]) : SUNSET.sky,
    haze: colour(file.haze) ?? SUNSET.haze,
    light:
      light !== null && isNumber(intensity) && intensity >= 0
        ? { colour: light, intensity }
        : SUNSET.light,
    fill: fill.length === 2 && fill.every((c) => c !== null) ? [fill[0]!, fill[1]!] : SUNSET.fill,
  };
}

/** A coloured light that stands still. */
export interface CourseLight {
  readonly x: number;
  readonly z: number;
  /** 0xRRGGBB. */
  readonly colour: number;
  /** Metres. */
  readonly reach: number;
  /** Against a street lamp's 1 on the ground beneath it. */
  readonly strength: number;
}

/** The course's coloured lights; none where it names none or names them wrongly: the file is data. */
export function courseLights(file: CourseFile): CourseLight[] {
  const flat = file.lights as unknown;
  if (!Array.isArray(flat) || flat.length % 5 !== 0 || !flat.every(isNumber)) return [];
  const lights: CourseLight[] = [];
  for (let i = 0; i < flat.length; i += 5) {
    const [x, z, colour, reach, strength] = flat.slice(i, i + 5) as number[];
    const whole = Number.isInteger(colour) && colour! >= 0 && colour! <= 0xffffff;
    if (!whole || reach! <= 0 || strength! <= 0) return [];
    lights.push({ x: x!, z: z!, colour: colour!, reach: reach!, strength: strength! });
  }
  return lights;
}

/** How hard it rains on the course, from 0 to 1: not at all where it names none or names it wrongly. */
export function courseRain(file: CourseFile): number {
  const rain = file.rain as unknown;
  return isNumber(rain) ? Math.min(Math.max(rain, 0), 1) : 0;
}

/** How wet the course's ground is, from 0 to 1: dry where it names none or names it wrongly; the file is data. */
export function courseWet(file: CourseFile): number {
  const wet = file.wet as unknown;
  return isNumber(wet) ? Math.min(Math.max(wet, 0), 1) : 0;
}

export interface CourseGliderOrbit {
  readonly center: readonly [number, number, number];
  readonly radiusX: number;
  readonly radiusZ: number;
  readonly liftAmplitude: number;
  readonly periodSeconds: number;
}

/** Reads validated paraglider thermal orbits from the course file; malformed entries yield []. */
export function courseGliders(file: CourseFile): CourseGliderOrbit[] {
  const list = file.gliders as unknown;
  if (!Array.isArray(list)) return [];
  const out: CourseGliderOrbit[] = [];
  for (const raw of list) {
    const g = raw as Partial<CourseGliderOrbit> | null;
    if (!g || typeof g !== 'object') return [];
    if (
      !Array.isArray(g.center) ||
      g.center.length !== 3 ||
      !g.center.every(isNumber) ||
      !isNumber(g.radiusX) ||
      g.radiusX <= 0 ||
      !isNumber(g.radiusZ) ||
      g.radiusZ <= 0 ||
      !isNumber(g.liftAmplitude) ||
      !isNumber(g.periodSeconds) ||
      g.periodSeconds <= 0
    ) {
      return [];
    }
    out.push({
      center: [g.center[0]!, g.center[1]!, g.center[2]!],
      radiusX: g.radiusX,
      radiusZ: g.radiusZ,
      liftAmplitude: g.liftAmplitude,
      periodSeconds: g.periodSeconds,
    });
  }
  return out;
}

export interface CourseCableway {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly sag: number;
  readonly traverseSeconds: number;
  readonly dwellSeconds: number;
  readonly yaw: number;
}

/** Reads validated aerial cableway spans from the course file; malformed entries yield []. */
export function courseCableways(file: CourseFile): CourseCableway[] {
  const list = file.cableways as unknown;
  if (!Array.isArray(list)) return [];
  const out: CourseCableway[] = [];
  for (const raw of list) {
    const c = raw as Partial<CourseCableway> | null;
    if (!c || typeof c !== 'object') return [];
    if (
      !Array.isArray(c.from) ||
      c.from.length !== 3 ||
      !c.from.every(isNumber) ||
      !Array.isArray(c.to) ||
      c.to.length !== 3 ||
      !c.to.every(isNumber) ||
      !isNumber(c.sag) ||
      !isNumber(c.traverseSeconds) ||
      c.traverseSeconds <= 0 ||
      !isNumber(c.dwellSeconds) ||
      c.dwellSeconds < 0
    ) {
      return [];
    }
    out.push({
      from: [c.from[0]!, c.from[1]!, c.from[2]!],
      to: [c.to[0]!, c.to[1]!, c.to[2]!],
      sag: c.sag,
      traverseSeconds: c.traverseSeconds,
      dwellSeconds: c.dwellSeconds,
      yaw: isNumber(c.yaw) ? c.yaw : 0,
    });
  }
  return out;
}

/** The course's street lamps, or null where it names none or names them wrongly: the file is data. */
export function courseLamps(file: CourseFile): CourseLamps | null {
  const lamps = file.lamps as Partial<NonNullable<CourseFile['lamps']>> | undefined;
  if (!lamps || typeof lamps !== 'object') return null;
  const { every, first, across, height } = lamps;
  const tint = colour(lamps.colour);
  if (!isNumber(every) || !isNumber(first) || !isNumber(across) || !isNumber(height)) return null;
  if (every <= 0 || height <= 0 || tint === null) return null;
  return { every, first, across, height, colour: tint };
}

/** A place on the road, in the map's axes. */
export interface CoursePlace {
  x: number;
  y: number;
  z: number;
  /** The road's direction as a rotation about +Y, in radians: 0 faces -Z, as the cyclist kit's rider does. */
  heading: number;
  /** Outward cross-slope in radians on a banked track. */
  bank?: number;
  /** The road's slope, in radians: positive climbs. */
  pitch: number;
}

const KINDS: readonly string[] = ['warm-up', 'work', 'recover', 'steady', 'cool-down'];

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** The course file, or an error naming what is wrong with it: the file is data, read as nothing else. */
export function parseCourse(value: unknown): CourseFile {
  const file = value as Partial<CourseFile> | null;
  if (!file || typeof file !== 'object') throw new Error('The course file is not an object.');
  if (typeof file.id !== 'string' || typeof file.name !== 'string') {
    throw new Error('The course file names no course.');
  }
  for (const key of [
    'lengthMetres',
    'durationSeconds',
    'step',
    'startIndex',
    'roadHalfWidth',
  ] as const) {
    if (!isNumber(file[key]) || file[key] < 0)
      throw new Error(`The course's ${key} is not a number.`);
  }
  if (!file.step || !file.lengthMetres) throw new Error('The course has no length.');
  const { points, stages, sun } = file;
  if (!Array.isArray(points) || points.length % 3 !== 0 || !points.every(isNumber)) {
    throw new Error("The course's centre line is not a list of points.");
  }
  if (
    file.bankDegrees !== undefined &&
    (!Array.isArray(file.bankDegrees) ||
      file.bankDegrees.length !== points.length / 3 ||
      !file.bankDegrees.every((value) => isNumber(value) && Math.abs(value) < 90))
  ) {
    throw new Error('The course’s banking does not match its centre line.');
  }
  if (file.tornantiMetres !== undefined) {
    const stations = file.tornantiMetres;
    const finish = file.lengthMetres;
    if (
      !Array.isArray(stations) ||
      !stations.every(
        (d, index) =>
          isNumber(d) && d >= 0 && d <= finish && (index === 0 || stations[index - 1]! < d),
      )
    )
      throw new Error('The numbered hairpins must follow the road in order.');
  }
  const needed = file.startIndex! + Math.ceil(file.lengthMetres / file.step) + 1;
  if (points.length / 3 < needed)
    throw new Error("The course's centre line ends before its finish.");
  if (!Array.isArray(sun) || sun.length !== 3 || !sun.every(isNumber)) {
    throw new Error("The course's sun has no direction.");
  }
  if (!Array.isArray(stages) || stages.length === 0) throw new Error('The course has no stages.');
  for (const stage of stages as readonly Partial<CourseStage>[]) {
    const numbers = [
      stage.start,
      stage.duration,
      stage.level,
      stage.cadenceAim,
      stage.from,
      stage.to,
    ];
    if (!KINDS.includes(stage.kind ?? '') || !numbers.every(isNumber) || stage.to! < stage.from!) {
      throw new Error('A stage of the course is malformed.');
    }
  }
  if (file.scenicLap !== undefined && (!isNumber(file.scenicLap) || file.scenicLap <= 0))
    throw Error('Invalid scenery lap');
  if (file.landscape !== undefined) {
    if (
      !Array.isArray(file.landscape) ||
      file.landscape.length > 12 ||
      !file.landscape.every((layer) => {
        if (
          !layer ||
          typeof layer.model !== 'string' ||
          !['bed', 'tree', 'fixture'].includes(layer.kind) ||
          !Array.isArray(layer.sites) ||
          layer.sites.length % 3
        )
          return false;
        let last = -Infinity;
        for (let i = 0; i < layer.sites.length; i += 3) {
          const at = layer.sites[i],
            lane = layer.sites[i + 1],
            height = layer.sites[i + 2];
          if (
            !isNumber(at) ||
            !isNumber(lane) ||
            !isNumber(height) ||
            at < last ||
            at < 0 ||
            at > file.lengthMetres! ||
            Math.abs(lane) <= file.roadHalfWidth!
          )
            return false;
          last = at;
        }
        return true;
      })
    )
      throw Error('Invalid course landscape');
  }
  return file as CourseFile;
}

// Metres above the route centre line, as built by each Blender road builder.
// These are rendering offsets only. The workout still follows the original profile.
type Paving = number | ((distanceFromCentre: number) => number);

function crown(centre: number, edge: number, width: number, flat = 0) {
  const slope = (centre - edge) / (width - flat);
  return (distance: number) => centre - slope * Math.max(0, Math.min(distance, width) - flat);
}

const alpineRoad = crown(0.095, 0.006, 4.1);
const paving = new Map<string, Paving>([
  ['edinburgh', crown(0.09, -0.03, 7.45)],
  ['engadin', (distance) => 0.07 - 0.006 * distance],
  ['etna', crown(0.092, 0.034, 5.38, 0.075)],
  ['fens', crown(0.065, 0.015, 2.28)],
  ['fishhill', crown(0.095, 0.012, 4.3)],
  ['fuji', crown(0.095, 0.006, 5.2)],
  ['furka', alpineRoad],
  ['galibier', alpineRoad],
  ['gardena', alpineRoad],
  ['grandcanyon', 0.01],
  ['granite', crown(0.065, 0.01, 3.05)],
  // The two shoulders of the centre strip sit at 26% of the half-width.
  ['koppenberg', 0.0344],
  // Bay Street's pavers are level across the entire road.
  ['junkanoo', () => 0],
  ['iten', 0.037],
  ['hardknott', crown(0.014, -0.019, 2.7, 1.32)],
  ['hoover', 0.015],
  ['kwaremont', (distance) => (distance < 2.71 ? 0.09 * (1 - (distance / 3.05) ** 2) : -0.035)],
  ['napa', 0.025],
  ['mountwashington', 0.025],
  ['monaco', 0.008],
  // The crossing and road paint are flush. A flat profile uses the same
  // tyre clearance as other measured surfaces, even at zero elevation.
  ['maunakea', () => 0],
  // Paving lies exactly at road level. Keep the wheel in contact through the switchbacks.
  ['machupicchu', () => 0],
  // Louise is paved on the centre line. A numeric zero means an unknown surface.
  ['lakelouise', () => 0],
  ['nottinghill', 0.072],
  ['overseas', 0.039],
  ['okinawa', 0.03],
  ['pamplona', 0.06],
  ['penllech', 0.038],
  ['pikeplace', 0.063],
  ['playground', 0.057],
  ['poggio', 0.055],
  ['prague', 0.08],
  ['prairie', 0.06],
  ['prospect', 0.06],
  ['provence', 0.065],
  ['pueblos', 0.064],
  ['quebec', 0.14],
  ['redoute', 0.08],
  ['rome', 0.12],
  ['route66', 0.094],
  ['saguaro', 0.1],
  ['sambadrome', 0.1],
  ['santamonica', 0.08],
  ['seapoint', 0.12],
  ['sella', crown(0.11, 0.06, 3.85)],
  ['serpentine', 0.09],
  ['sevensisters', 0.095],
  ['sfhills', 0.1],
  ['victoria', 0.05],
  ['westminster', 0.05],
  ['wicklow', 0.056],
  ['winnats', 0.051],
  ['winterlude', 0.041],
  ['yosemite', 0.055],
]);

/** The road of a course, asked by the ride's clock and by metres along it. */
export class Course {
  readonly length: number;
  readonly duration: number;
  readonly stages: readonly CourseStage[];
  readonly pavement: Paving;
  private readonly points: readonly number[];
  private readonly count: number;

  constructor(readonly file: CourseFile) {
    this.pavement = paving.get(file.id) ?? 0;
    this.length = file.lengthMetres;
    this.duration = file.durationSeconds;
    this.stages = file.stages;
    this.points = file.points;
    this.count = file.points.length / 3;
  }

  /** The stage the clock is in; the last one from the finish on. */
  stageAt(seconds: number): CourseStage {
    const stage = this.stages.find((s) => seconds < s.start + s.duration);
    return stage ?? this.stages[this.stages.length - 1]!;
  }

  /**
   * Metres from the start line at `seconds` of the ride's clock: each stage's stretch is ridden evenly over the
   * stage, so every hill arrives with the resistance it was laid from. Past the finish the rider rolls on at the
   * last stage's pace, down the run-out.
   */
  metresAt(seconds: number): number {
    const t = Math.max(seconds, 0);
    const stage = this.stageAt(t);
    const pace = stage.duration > 0 ? (stage.to - stage.from) / stage.duration : 0;
    return Math.min(stage.from + (t - stage.start) * pace, this.end);
  }

  /** The last metre of road, past the finish line. */
  get end(): number {
    return (this.count - 1 - this.file.startIndex) * this.file.step;
  }

  /** Surface for the bike and its shadow, independent of the ride's gradient. */
  pavedPlace(metres: number, lane: number, into: CoursePlace): CoursePlace {
    const p = this.place(metres, lane, into);
    p.y += typeof this.pavement === 'number' ? this.pavement : this.pavement(Math.abs(lane));
    if (this.file.id === 'hardknott') {
      // Match the quadratic vertical curves in hardknott.py. The sampled
      // centre line still determines the workout grade and the race clock.
      const { step, startIndex } = this.file;
      const sample = metres / step + startIndex;
      const i = Math.round(sample);
      if (i > 0 && i < this.count - 1) {
        const k = i * 3 + 1;
        const riseIn = this.points[k]! - this.points[k - 3]!;
        const riseOut = this.points[k + 3]! - this.points[k]!;
        const t = sample - i;
        p.y += 0.5 * (riseOut - riseIn) * (0.5 - Math.abs(t)) ** 2;
        p.pitch = Math.atan2(riseIn + (riseOut - riseIn) * (t + 0.5), step);
      }
    }
    if (this.file.id === 'winnats') {
      // The tops of the two 3.7 m cattle grids are 81 mm above the tarmac.
      const gap = Math.min(Math.abs(metres - 4853), Math.abs(metres - 7878));
      const blend = Math.min(1, Math.max(0, (2.5 - gap) / 0.8));
      p.y += 0.081 * blend * blend * (3 - 2 * blend);
    }
    if (this.file.id === 'quebec') {
      const d = metres % 6612.5;
      // Terrasse Dufferin's timber deck is 7 cm above the setts on both laps.
      if (d >= 4490 && d < 4892) p.y += 0.07;
    }
    return p;
  }

  /** The gradient at `metres`, in percent: positive climbs. */
  gradeAt(metres: number): number {
    return Math.tan(this.place(metres).pitch) * 100;
  }

  /**
   * The place `metres` from the start line and `lane` metres right of the centre line, written into `into` so a
   * frame allocates nothing.
   */
  place(
    metres: number,
    lane = 0,
    into: CoursePlace = { x: 0, y: 0, z: 0, heading: 0, pitch: 0 },
  ): CoursePlace {
    const { step, startIndex } = this.file;
    const at = Math.min(Math.max(metres / step + startIndex, 0), this.count - 1);
    const i = Math.min(Math.floor(at), this.count - 2);
    const t = at - i;
    const p = this.points;
    const a = i * 3;
    const b = a + 3;
    // The direction eases from one point's to the next's, so the camera turns without steps.
    const before = Math.max(i - 1, 0) * 3;
    const after = Math.min(i + 2, this.count - 1) * 3;
    const tx = (p[b]! - p[before]!) * (1 - t) + (p[after]! - p[a]!) * t;
    const ty = (p[b + 1]! - p[before + 1]!) * (1 - t) + (p[after + 1]! - p[a + 1]!) * t;
    const tz = (p[b + 2]! - p[before + 2]!) * (1 - t) + (p[after + 2]! - p[a + 2]!) * t;
    const flat = Math.hypot(tx, tz) || 1;
    // Right of the road's direction, with +Y up.
    into.x = p[a]! + (p[b]! - p[a]!) * t + (-tz / flat) * lane;
    into.y = p[a + 1]! + (p[b + 1]! - p[a + 1]!) * t;
    into.z = p[a + 2]! + (p[b + 2]! - p[a + 2]!) * t + (tx / flat) * lane;
    const banks = this.file.bankDegrees;
    if (banks) {
      into.bank = ((banks[i]! + (banks[i + 1]! - banks[i]!) * t) * Math.PI) / 180;
      into.y += lane * Math.tan(into.bank);
    } else {
      into.bank = undefined;
    }
    into.heading = Math.atan2(-tx, -tz);
    into.pitch = Math.atan2(ty, flat);
    return into;
  }
}
