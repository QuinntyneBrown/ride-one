import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three/webgpu';
import type { Course } from './course';
import { canvasTexture } from './world-kit';

export function frame(course: Course, metres: number) {
  const here = course.place(metres);
  const group = new Group();
  group.position.set(here.x, here.y, here.z);
  group.rotation.y = here.heading + Math.PI / 2;
  return group;
}

function face(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, res = 768) {
  const height = Math.round((res * h) / w);
  const map = canvasTexture(res, height, (g) => {
    g.scale(res / w, height / h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    paint(g);
  });
  return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, side: DoubleSide }));
}

function board(w: number, h: number, title: string, background: string, ink: string, size: number) {
  return face(w, h, (g) => {
    g.fillStyle = background;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.font = '900 ' + size + 'px sans-serif';
    g.fillText(title, w / 2, h * 0.54, w * 0.9);
  });
}

function triskelion() {
  const cloth = face(
    2,
    1,
    (g) => {
      g.fillStyle = '#c41332';
      g.fillRect(0, 0, 2, 1);
      g.translate(1, 0.51);
      g.rotate(-0.19);
      for (let i = 0; i < 3; i++) {
        g.lineJoin = 'round';
        g.lineCap = 'round';
        const leg = new Path2D();
        leg.moveTo(0, 0);
        leg.lineTo(0.178, -0.158);
        leg.lineTo(0.058, -0.359);
        leg.lineTo(0.158, -0.409);
        for (const [colour, width] of [
          ['#4a3932', 0.105],
          ['#f5edcf', 0.084],
          ['#bcc3c5', 0.045],
        ] as const) {
          g.strokeStyle = colour;
          g.lineWidth = width;
          g.stroke(leg);
        }
        g.fillStyle = '#ffcb3c';
        for (const [x, y] of [
          [0.178, -0.158],
          [0.047, -0.349],
          [0.015, -0.382],
        ] as const) {
          g.beginPath();
          g.arc(x, y, 0.032, 0, Math.PI * 2);
          g.fill();
        }
        g.rotate((Math.PI * 2) / 3);
      }
    },
    384,
  );
  cloth.geometry.dispose();
  const geometry = (cloth.geometry = new PlaneGeometry(2, 1, 18, 3));
  geometry.translate(1, 0, 0);
  const pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setY(i, pos.getY(i) - 0.089 * x);
    pos.setZ(i, 0.093 * Math.sin(6.4 * x) * x);
  }
  return cloth;
}

export function roadside(course: Course) {
  const bridge = frame(course, 3920),
    pub = frame(course, 6140),
    crossing = frame(course, 3592),
    cottage = frame(course, 5550),
    brandywell = frame(course, 4380);
  // The banner has one readable face in the rider's direction of travel.
  const banner = face(
    14.65,
    1.34,
    (g) => {
      g.fillStyle = '#151b1d';
      g.fillRect(0, 0, 14.65, 1.34);
      g.fillStyle = '#f4f2dc';
      g.font = '900 .96px sans-serif';
      g.fillText('THE BUNGALOW', 7.325, 0.72, 9.3);
      for (const start of [0.3, 12.55]) {
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i === 0 ? '#50773a' : '#bde535';
          const x = start + i * 0.5;
          g.beginPath();
          g.moveTo(x, 0.16);
          g.lineTo(x + 0.35, 0.16);
          g.lineTo(x + 0.75, 0.67);
          g.lineTo(x + 0.35, 1.18);
          g.lineTo(x, 1.18);
          g.lineTo(x + 0.4, 0.67);
          g.fill();
        }
      }
    },
    1536,
  );
  banner.rotation.y = -Math.PI / 2;
  banner.position.set(-1.315, 6.31, 0);
  bridge.add(banner);
  const station = board(4.4, 0.72, 'BUNGALOW', '#fff3cd', '#273930', 0.59);
  station.position.set(22.6, 2.03, -16.83);
  station.rotation.y = -Math.PI / 2;
  crossing.add(station);
  const cafe = board(6.7, 1.04, 'VICTORY CAFÉ', '#273334', '#fff2ce', 0.92);
  cafe.position.set(3.21, 2.36, 17.6);
  cafe.rotation.y = -Math.PI / 2;
  crossing.add(cafe);

  const hotel = new Group();
  hotel.position.set(0, 0, 19.2);
  hotel.rotation.y = 0.72;
  pub.add(hotel);
  for (const side of [-1, 1]) {
    const sign = face(5.92, 1.63, (g) => {
      g.fillStyle = '#f5efd8';
      g.fillRect(0, 0, 6, 1.64);
      g.fillStyle = '#362722';
      g.font = '900 .79px serif';
      [...'CREG-NY-BAA'].forEach((letter, i) => {
        const x = (i - 5) * 0.484;
        g.save();
        g.translate(2.96 + x, 0.45 + 0.051 * x * x);
        g.rotate(0.1 * x);
        g.fillText(letter, 0, 0, 0.53);
        g.restore();
      });
      g.font = 'bold .37px serif';
      g.fillText(side > 0 ? 'THE RESTAURANT' : 'THE DINING ROOM', 2.96, 1.24, 4.5);
    });
    sign.position.set(side * 8.35, 7.22, -5.109);
    sign.rotation.y = Math.PI;
    hotel.add(sign);
  }
  const mark = board(1.09, 1.35, '34', '#ec8226', '#1d3857', 1.04);
  mark.position.set(-9.6, 2.37, 4.97);
  mark.rotation.y = -Math.PI / 2;
  cottage.add(mark);
  const flag = triskelion();
  flag.position.set(-7.95, 6.4, 5.5);
  cottage.add(flag);
  const name = board(3.7, 0.65, 'BRANDYWELL', '#233331', '#f3e4c8', 0.51);
  name.position.set(-2.92, 1.59, -7.3);
  name.rotation.y = -Math.PI / 2;
  brandywell.add(name);
  const sites = [bridge, crossing, pub, cottage, brandywell];
  return {
    sites,
    update(m: number, time: number) {
      crossing.visible = Math.abs(m - 3592) < 430;
      bridge.visible = Math.abs(m - 3920) < 610;
      pub.visible = Math.abs(m - 6140) < 500;
      cottage.visible = Math.abs(m - 5550) < 370;
      brandywell.visible = Math.abs(m - 4380) < 300;
      flag.rotation.y = -1.06 + 0.16 * Math.sin(3.7 * time) + 0.04 * Math.sin(time * 6.5);
      flag.rotation.z = 0.05 * Math.sin(2.33 * time);
    },
    dispose() {
      for (const site of sites)
        site.traverse((obj) => {
          if (obj instanceof Mesh) {
            obj.geometry.dispose();
            obj.material.map?.dispose();
            obj.material.dispose();
          }
        });
    },
  };
}
