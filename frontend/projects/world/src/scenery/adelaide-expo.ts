import {
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
} from 'three/webgpu';
import type { Course, CoursePlace } from './course';

/** One pennant reused across the three widely separated expo approaches in adelaide.py. */
export class AdelaideExpo {
  readonly root = new Group();
  private readonly sites: (CoursePlace & { metres: number })[];
  private readonly post = new Mesh(
    new CylinderGeometry(0.032, 0.045, 3.8, 6),
    new MeshLambertMaterial({ color: 0xbfc2be }),
  );
  private readonly cloth = new Mesh(
    new PlaneGeometry(1.75, 0.95, 12, 1),
    new MeshLambertMaterial({ color: 0xf36e22, side: DoubleSide }),
  );

  constructor(course: Course) {
    this.sites = [365, course.length - 2950, course.length - 180].map((centre) => ({
      metres: centre - 23,
      ...course.place(centre - 23, course.file.roadHalfWidth + 1.4),
    }));
    const geometry = this.cloth.geometry;
    geometry.translate(0.875, 0, 0);
    const points = geometry.attributes['position']!;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i);
      points.setY(i, points.getY(i) * (1 - x / 1.8) - 0.08 * x);
      points.setZ(i, 0.09 * Math.sin(x * 7));
    }
    geometry.computeVertexNormals();
    this.post.position.y = 1.55;
    this.cloth.position.y = 2.94;
    this.root.add(this.post, this.cloth);
  }

  draw(metres: number, time: number): number | null {
    this.root.visible = false;
    for (const site of this.sites) {
      const ahead = site.metres - metres;
      if (ahead < -16 || ahead > 160) continue;
      this.root.visible = true;
      this.root.position.set(site.x, site.y, site.z);
      this.root.rotation.y = site.heading;
      this.cloth.rotation.y = 0.36 + 0.22 * Math.sin(4 * time) + 0.08 * Math.sin(7 * time);
      return this.cloth.rotation.y;
    }
    return null;
  }

  dispose(): void {
    this.root.removeFromParent();
    this.post.geometry.dispose();
    this.post.material.dispose();
    this.cloth.geometry.dispose();
    this.cloth.material.dispose();
  }
}
