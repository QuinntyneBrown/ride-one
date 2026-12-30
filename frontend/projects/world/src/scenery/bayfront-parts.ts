import {
  BoxGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three/webgpu';

/** One draw for repeated moving parts. Coordinates are local to the parent landmark.
 * The instance buffer and scratch transforms are reused on every submitted frame. */
export class BayParts {
  readonly mesh;
  private readonly pose = new Object3D();
  private readonly colour = new Color();
  private readonly up = new Vector3(0, 1, 0);
  private readonly axis = new Vector3();

  constructor(
    capacity: number,
    round = false,
    material = new MeshBasicMaterial({ fog: false, side: DoubleSide }),
  ) {
    this.mesh = new InstancedMesh(
      round ? new SphereGeometry(0.5, 8, 5) : new BoxGeometry(),
      material,
      capacity,
    );
    // Compile the coloured instance path even when the actor starts off stage.
    this.mesh.setColorAt(0, this.colour);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  begin() {
    this.mesh.count = 0;
  }

  private part(x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
    this.pose.position.set(x, y, z);
    this.pose.scale.set(w, h, d);
    this.pose.updateMatrix();
    this.mesh.setColorAt(this.mesh.count, this.colour.setHex(tint));
    this.mesh.setMatrixAt(this.mesh.count++, this.pose.matrix);
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    yaw = 0,
    pitch = 0,
  ) {
    this.pose.rotation.set(pitch, yaw, 0, 'YXZ');
    this.part(x, y, z, w, h, d, tint);
  }

  beam(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    w: number,
    tint: number,
  ) {
    const axis = this.axis.set(bx - ax, by - ay, bz - az);
    const height = axis.length();
    this.pose.quaternion.setFromUnitVectors(this.up, axis.normalize());
    this.part((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, w, height, w, tint);
  }

  end() {
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
