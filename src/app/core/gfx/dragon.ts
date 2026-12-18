import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Texture,
  Vector3,
} from 'three';

export interface DragonSpec {
  body: number;
  belly: number;
  membrane: number;
  glow: number;
  horn: number;
  wings: boolean;
  length: number;
  neckSegments: number;
  tailSegments: number;
  horns: number;
  spikes: boolean;
  bulk: number;
}

export const DEFAULT_DRAGON: DragonSpec = {
  body: 0x5a1016,
  belly: 0xa0602c,
  membrane: 0x3a0c12,
  glow: 0xffb040,
  horn: 0xd9c7a8,
  wings: true,
  length: 1,
  neckSegments: 4,
  tailSegments: 7,
  horns: 2,
  spikes: true,
  bulk: 1,
};

export class Dragon {
  readonly root = new Group();
  readonly mouth = new Object3D();
  flapSpeed = 1;
  flapAmplitude = 1;
  breathing = false;

  private readonly body = new Group();
  private readonly neck: Object3D[] = [];
  private readonly tail: Object3D[] = [];
  private readonly head = new Group();
  private readonly jaw = new Group();
  private readonly wingLeft = new Group();
  private readonly wingRight = new Group();
  private readonly geometries: BufferGeometry[] = [];
  private readonly materials: Material[] = [];
  private readonly silhouetteMaterial = new MeshBasicMaterial({ color: 0x050304 });
  private readonly phase = Math.random() * 10;
  private jawOpen = 0;
  private silhouette = false;

  constructor(
    readonly spec: DragonSpec = DEFAULT_DRAGON,
    normalMap?: Texture,
  ) {
    const scales = new MeshStandardMaterial({
      color: spec.body,
      roughness: 0.42,
      metalness: 0.38,
      normalMap: normalMap ?? null,
    });
    const belly = new MeshStandardMaterial({ color: spec.belly, roughness: 0.6, metalness: 0.2 });
    const membrane = new MeshStandardMaterial({
      color: spec.membrane,
      roughness: 0.75,
      metalness: 0.05,
      side: DoubleSide,
      emissive: new Color(spec.glow).multiplyScalar(0.05),
    });
    const horn = new MeshStandardMaterial({ color: spec.horn, roughness: 0.5, metalness: 0.15 });
    const glow = new MeshStandardMaterial({
      color: spec.glow,
      emissive: spec.glow,
      emissiveIntensity: 2.4,
    });
    this.materials.push(scales, belly, membrane, horn, glow);

    const bulk = spec.bulk;
    const len = spec.length;

    const torso = this.mesh(new SphereGeometry(1, 18, 14), scales);
    torso.scale.set(1.35 * len, 0.62 * bulk, 0.7 * bulk);
    const underside = this.mesh(new SphereGeometry(1, 16, 12), belly);
    underside.scale.set(1.15 * len, 0.45 * bulk, 0.58 * bulk);
    underside.position.set(0.05, -0.2 * bulk, 0);
    this.body.add(torso, underside);
    this.root.add(this.body);

    let parent: Object3D = this.body;
    const neckStart = new Object3D();
    neckStart.position.set(1.15 * len, 0.18 * bulk, 0);
    this.body.add(neckStart);
    parent = neckStart;
    for (let i = 0; i < spec.neckSegments; i++) {
      const joint = new Object3D();
      const r = (0.4 - i * 0.04) * bulk;
      const segment = this.mesh(new SphereGeometry(r, 12, 10), scales);
      segment.scale.set(1.25, 1, 1);
      joint.add(segment);
      joint.position.set(i === 0 ? 0 : 0.34, i === 0 ? 0 : 0.14, 0);
      parent.add(joint);
      this.neck.push(joint);
      parent = joint;
    }

    this.head.position.set(0.42, 0.12, 0);
    parent.add(this.head);
    const skull = this.mesh(new SphereGeometry(0.36 * bulk, 14, 12), scales);
    skull.scale.set(1.25, 0.85, 0.85);
    const snout = this.mesh(new CylinderGeometry(0.13 * bulk, 0.28 * bulk, 0.7, 8), scales);
    snout.rotation.z = -Math.PI / 2;
    snout.position.set(0.5, -0.02, 0);
    this.head.add(skull, snout);

    this.jaw.position.set(0.12, -0.12 * bulk, 0);
    const jawMesh = this.mesh(new CylinderGeometry(0.09 * bulk, 0.2 * bulk, 0.62, 8), belly);
    jawMesh.rotation.z = -Math.PI / 2;
    jawMesh.position.set(0.34, -0.04, 0);
    this.jaw.add(jawMesh);
    this.head.add(this.jaw);

    this.mouth.position.set(0.9, -0.08, 0);
    this.head.add(this.mouth);

    for (const side of [-1, 1]) {
      const eye = this.mesh(new SphereGeometry(0.06 * bulk, 8, 8), glow);
      eye.position.set(0.22, 0.12 * bulk, side * 0.24 * bulk);
      this.head.add(eye);
      for (let h = 0; h < spec.horns; h++) {
        const hornMesh = this.mesh(new ConeGeometry(0.07 * bulk, 0.6 - h * 0.15, 6), horn);
        hornMesh.position.set(-0.18 - h * 0.12, 0.22 * bulk, side * (0.16 + h * 0.06) * bulk);
        hornMesh.rotation.set(side * -0.35, 0, Math.PI / 2 + 0.55 + h * 0.2);
        this.head.add(hornMesh);
      }
    }

    parent = this.body;
    const tailStart = new Object3D();
    tailStart.position.set(-1.2 * len, 0.02, 0);
    this.body.add(tailStart);
    parent = tailStart;
    for (let i = 0; i < spec.tailSegments; i++) {
      const joint = new Object3D();
      const r = Math.max(0.05, (0.36 - i * 0.045) * bulk);
      const segment = this.mesh(new SphereGeometry(r, 10, 8), scales);
      segment.scale.set(1.6, 1, 1);
      joint.add(segment);
      joint.position.set(i === 0 ? 0 : -0.42 * len, 0, 0);
      parent.add(joint);
      this.tail.push(joint);
      parent = joint;
    }
    const tip = this.mesh(new ConeGeometry(0.12 * bulk, 0.4, 4), horn);
    tip.rotation.z = Math.PI / 2;
    tip.position.set(-0.35, 0, 0);
    parent.add(tip);

    if (spec.spikes) {
      for (let i = 0; i < 6; i++) {
        const spike = this.mesh(new ConeGeometry(0.06 * bulk, 0.26, 4), horn);
        spike.position.set(0.9 * len - i * 0.38 * len, 0.6 * bulk - Math.abs(i - 2) * 0.04, 0);
        spike.rotation.z = 0.35;
        this.body.add(spike);
      }
    }

    for (const side of [-1, 1]) {
      const leg = this.mesh(new CylinderGeometry(0.12 * bulk, 0.07 * bulk, 0.55, 6), scales);
      leg.position.set(-0.55 * len, -0.5 * bulk, side * 0.38 * bulk);
      leg.rotation.z = -0.6;
      const foreleg = this.mesh(new CylinderGeometry(0.1 * bulk, 0.06 * bulk, 0.45, 6), scales);
      foreleg.position.set(0.7 * len, -0.48 * bulk, side * 0.32 * bulk);
      foreleg.rotation.z = 0.5;
      this.body.add(leg, foreleg);
    }

    if (spec.wings) {
      this.buildWing(this.wingRight, membrane, horn, 1);
      this.buildWing(this.wingLeft, membrane, horn, -1);
      this.wingRight.position.set(0.45 * len, 0.45 * bulk, 0.25 * bulk);
      this.wingLeft.position.set(0.45 * len, 0.45 * bulk, -0.25 * bulk);
      this.body.add(this.wingLeft, this.wingRight);
    }
  }

  mouthWorld(target: Vector3): Vector3 {
    return this.mouth.getWorldPosition(target);
  }

  setSilhouette(on: boolean): void {
    if (on === this.silhouette) {
      return;
    }
    this.silhouette = on;
    this.root.traverse((node) => {
      const mesh = node as Mesh;
      if (!mesh.isMesh) {
        return;
      }
      if (on) {
        mesh.userData['material'] = mesh.material;
        mesh.material = this.silhouetteMaterial;
      } else if (mesh.userData['material']) {
        mesh.material = mesh.userData['material'];
      }
    });
  }

  update(dt: number, time: number): void {
    const t = time * this.flapSpeed + this.phase;
    const flap = Math.sin(t * 6) * 0.85 * this.flapAmplitude;
    this.wingRight.rotation.x = -flap - 0.15;
    this.wingLeft.rotation.x = flap + 0.15;
    this.body.position.y = -Math.sin(t * 6 + 0.6) * 0.12 * this.flapAmplitude;

    this.neck.forEach((joint, i) => {
      joint.rotation.z = (this.breathing ? 0.02 : 0.12) + Math.sin(time * 1.6 + this.phase + i * 0.6) * 0.06;
      joint.rotation.y = Math.sin(time * 1.1 + this.phase + i) * 0.05;
    });
    this.head.rotation.z = this.breathing ? -0.28 : -0.18 + Math.sin(time * 1.3 + this.phase) * 0.05;

    this.tail.forEach((joint, i) => {
      joint.rotation.y = Math.sin(time * 2.2 + this.phase - i * 0.55) * 0.16;
      joint.rotation.z = Math.sin(time * 1.7 + this.phase - i * 0.5) * 0.06 - 0.03;
    });

    const target = this.breathing ? 0.42 + Math.sin(time * 30) * 0.04 : 0.04;
    this.jawOpen += (target - this.jawOpen) * Math.min(1, dt * 12);
    this.jaw.rotation.z = -this.jawOpen;
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.silhouetteMaterial.dispose();
    this.root.removeFromParent();
  }

  private mesh(geometry: BufferGeometry, material: Material): Mesh {
    this.geometries.push(geometry);
    return new Mesh(geometry, material);
  }

  private buildWing(group: Group, membrane: Material, bone: Material, side: number): void {
    const shape = new Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.55, 0.85);
    shape.lineTo(0.15, 2.2);
    shape.quadraticCurveTo(-0.25, 1.75, -0.55, 1.75);
    shape.quadraticCurveTo(-0.75, 1.3, -1.05, 1.2);
    shape.quadraticCurveTo(-1.1, 0.6, -1.3, 0.3);
    shape.lineTo(0, 0);
    const geometry = new ShapeGeometry(shape, 6);
    geometry.rotateX(Math.PI / 2);
    const surface = this.mesh(geometry, membrane);

    const boneA = this.mesh(new CylinderGeometry(0.035, 0.05, 1.02, 5), bone);
    boneA.position.set(0.27, 0, 0.42);
    boneA.rotation.set(Math.PI / 2, 0, 0);
    boneA.rotation.z = -0.57;
    const boneB = this.mesh(new CylinderGeometry(0.025, 0.035, 1.42, 5), bone);
    boneB.position.set(0.35, 0, 1.52);
    boneB.rotation.set(Math.PI / 2, 0, 0.29);

    const holder = new Group();
    holder.add(surface, boneA, boneB);
    if (side < 0) {
      holder.scale.z = -1;
    }
    group.add(holder);
  }
}
