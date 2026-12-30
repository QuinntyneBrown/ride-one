import { ChurchClock, StreetBlade, ParkFountain } from './broadway-city';
import { StreetFlag } from './broadway-fleet';
import { roadView } from './road-view';
import {
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  TextureLoader,
  Group,
  type Texture,
  type InstancedMesh,
  type Vector3,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';
import { BroadwayBus } from './broadway-bus';
import { KnicksStreet } from './world-knicks';

const place = (): CoursePlace => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 });
const courtyard = (station: number) =>
  Math.abs(station - 98) < 61 ||
  Math.abs(station - 2687) < 86 ||
  Math.abs(station - 5300) < 86 ||
  station > 6618;

// Each approach eases onto a constant bearing and back. A moving vehicle
// can pass the camera without pulling the view around behind the rider.
const BROADWAY_VIEWS = [
  { station: 80, before: 48, after: 23, lateral: -7.4, lift: 0.5, rise: 1.8, distance: 5.56 },
  { station: 1420, before: 39, after: 31, lateral: 2.2, lift: 0.24, rise: 1.67, distance: 5.4 },
  { station: 2650, before: 64, after: 52, lateral: -4.7, lift: 0.1, rise: 3.8, distance: 6.76 },
  { station: 3880, before: 54, after: 32, lateral: -2.85, lift: 0.28, rise: 1.97, distance: 5.43 },
  { station: 5270, before: 66, after: 50, lateral: 5.28, lift: 0.77, rise: 3.51, distance: 7.56 },
  { station: 6690, before: 108, after: 70, lateral: -1.12, lift: 0.77, rise: 3.62, distance: 7.63 },
];

export class BroadwayRace {
  readonly root = new Group();
  private readonly cityFlag = new StreetFlag();
  private readonly chapelClock = new ChurchClock();
  private readonly fulton = new StreetBlade('Fulton St');
  private readonly champions = new StreetBlade('Champions Way', true);
  private readonly pennant = new StreetFlag(true);
  private readonly fountain = new ParkFountain();
  private readonly clock = new ChurchClock();
  private readonly wallStreet = new StreetBlade('Wall St');
  private readonly bus = new BroadwayBus();
  private readonly fans = new MeshBasicMaterial({
    side: DoubleSide,
    alphaTest: 0.47,
    color: 0xe6d9cc,
  });
  private readonly churches = new MeshBasicMaterial({ side: DoubleSide, color: 0xe7dacc });
  private readonly bronze = new MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.38,
    roughness: 0.35,
    emissive: 0x282018,
  });
  readonly materials = {
    BroadwayFans: this.fans,
    BroadwayChurches: this.churches,
    ChargingBull: this.bronze,
  };
  private readonly drawn = {
    paradeFloatStation: null as number | null,
    tickerHeight: null as number | null,
    paradeBusStation: null as number | null,
    paradeTime: 0,
    parkSpray: null as number | null,
    fultonPennant: null as number | null,
    trinityClockHand: null as number | null,
    busWave: null as number | null,
    floatWheelAngle: null as number | null,
    bowlingGreenFlag: null as number | null,
  };
  static async load(course: Course) {
    const race = new BroadwayRace(course);
    try {
      for (const [material, key] of [
        [race.fans, 'fans'],
        [race.churches, 'churches'],
      ] as const) {
        const map = await new TextureLoader().loadAsync('courses/knicks-' + key + '.webp');
        map.flipY = false;
        map.colorSpace = SRGBColorSpace;
        material.map = map;
        race.owned.add(map);
      }
      return race;
    } catch (error) {
      race.dispose();
      throw error;
    }
  }
  private readonly owned = new Set<{ dispose(): void }>();
  private readonly resources: { dispose(): void }[] = [];
  private readonly street = new KnicksStreet(<T extends Texture>(texture: T) => {
    this.owned.add(texture);
    return texture;
  }, this.resources);
  private readonly points = Array.from({ length: 75 }, (_, i) => ({
    metres: (i - 6) * 5,
    height: 0,
  }));
  private readonly origin = place();
  private readonly sample = place();
  private metres = 0;
  private readonly heightAt = (ahead: number) =>
    this.course.place(this.metres + ahead, 0, this.sample).y - this.origin.y;
  private constructor(private readonly course: Course) {
    this.street.build(course.file.roadHalfWidth, this.points.length);
    this.root.add(
      this.street.group,
      this.bus.root,
      this.cityFlag.mesh,
      this.clock.root,
      this.wallStreet.mesh,
      this.chapelClock.root,
      this.fulton.mesh,
      this.champions.mesh,
      this.pennant.mesh,
      this.fountain.mesh,
    );
    this.chapelClock.root.rotation.y = 0.94 - Math.PI / 2;
    this.chapelClock.root.scale.setScalar(0.68);
    this.pennant.mesh.scale.setScalar(0.84);
    this.pennant.mesh.rotation.y = 0.12;
    this.bus.root.traverse((object) => {
      const mesh = object as InstancedMesh;
      if (mesh.isInstancedMesh) this.owned.add(mesh);
    });
    this.street.group.traverse((object) => {
      const mesh = object as InstancedMesh;
      if (mesh.isInstancedMesh) this.owned.add(mesh);
    });
    for (const item of this.resources) this.owned.add(item);
  }
  update(metres: number, time: number) {
    this.metres = metres;
    const origin = this.course.place(metres, 0, this.origin);
    this.root.position.set(origin.x, origin.y, origin.z);
    this.root.rotation.y = origin.heading;
    for (const p of this.points) p.height = this.heightAt(p.metres);
    const flag = this.cityFlag.mesh;
    flag.visible = metres < 133;
    this.drawn.bowlingGreenFlag = null;
    if (flag.visible) {
      flag.position.set(-12.5, this.heightAt(98.4 - metres) + 5.75, metres - 98.4);
      this.drawn.bowlingGreenFlag = this.cityFlag.wave(time);
    }
    this.street.lay(this.points, metres);
    this.street.setTime(time);
    this.street.place(metres, this.heightAt, 7094 - metres, courtyard);
    this.bus.update(metres, time, this.heightAt);
    this.drawn.paradeBusStation = this.bus.station;
    this.drawn.busWave = this.bus.wave;
    this.clock.root.visible = Math.abs(metres - 2687) < 246;
    this.wallStreet.mesh.visible = this.clock.root.visible;
    this.drawn.trinityClockHand = null;
    if (this.clock.root.visible) {
      // Local tower face is 3.61 m from the centre, with the dial just in front.
      const d = 2687 - Math.sin(0.88) * 3.9;
      this.clock.root.position.set(
        -22.4 + Math.cos(0.88) * 3.9,
        this.heightAt(d - metres) + 13.71,
        metres - d,
      );
      this.drawn.trinityClockHand = this.clock.move(time);
      this.wallStreet.mesh.position.set(
        -6.99,
        this.heightAt(2660 - metres) + 4.73,
        metres - 2659.83,
      );
    }
    this.placePark(metres, time);
    this.drawn.paradeTime = time;
  }
  private placePark(metres: number, time: number) {
    this.drawn.fultonPennant = null;
    const chapelVisible = Math.abs(5300 - metres) < 245;
    this.pennant.mesh.visible =
      this.fulton.mesh.visible =
      this.champions.mesh.visible =
      this.chapelClock.root.visible =
        chapelVisible;
    if (chapelVisible) {
      const height = this.heightAt(5289 - metres);
      this.fulton.mesh.position.set(7.07, height + 4, metres - 5288.83);
      this.champions.mesh.position.set(7.07, height + 4.82, metres - 5288.83);
      this.pennant.mesh.position.set(8.51, height + 6.03, metres - 5289);
      this.drawn.fultonPennant = this.pennant.wave(time);
      const d = 5300 + Math.sin(0.94) * 11.98;
      this.chapelClock.root.position.set(
        23 + Math.cos(0.94) * 11.98,
        this.heightAt(d - metres) + 21.22,
        metres - d,
      );
      this.chapelClock.move(time);
    }
    this.drawn.parkSpray = null;
    const fountain = this.fountain.mesh;
    fountain.visible = metres > 6550 && metres < 6745;
    if (fountain.visible) {
      fountain.position.set(-15.45, this.heightAt(6710 - metres), metres - 6710);
      this.drawn.parkSpray = this.fountain.step(time);
    }
  }
  report() {
    this.street.paradePose(this.metres, this.drawn);
    return this.drawn;
  }
  sightline(metres: number, camera: Vector3, ahead: CoursePlace) {
    const at = this.course.place(metres, 0, this.origin);
    for (const view of BROADWAY_VIEWS) {
      const delta = metres - view.station;
      const t = 1 - Math.abs(delta) / (delta < 0 ? view.before : view.after);
      if (t <= 0) continue;
      const share = t * t * (3 - 2 * t);
      const target = this.course.place(metres + 14, view.lateral, this.sample);
      const grade = Math.tan(at.pitch);
      roadView(
        camera,
        ahead,
        at,
        target.x,
        target.z,
        share,
        view.lift - view.distance * grade,
        view.rise + 14 * grade,
        view.distance,
      );
      break;
    }
  }
  dispose() {
    this.cityFlag.dispose();
    for (const item of this.owned) item.dispose();
    this.owned.clear();
    this.fountain.dispose();
    this.chapelClock.dispose();
    this.fulton.dispose();
    this.champions.dispose();
    this.pennant.dispose();
    this.bus.dispose();
    this.clock.dispose();
    this.wallStreet.dispose();
    this.fans.dispose();
    this.churches.dispose();
    this.bronze.dispose();
  }
}
