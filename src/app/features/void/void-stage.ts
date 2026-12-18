import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DodecahedronGeometry,
  FogExp2,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshStandardMaterial,
  NormalBlending,
  PointLight,
  Quaternion,
  Vector3,
} from 'three';
import { applyDaylight } from '../../core/gfx/daylight';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { Stage } from '../../core/gfx/stage';

const ROCKS = 160;
const STREAKS = 500;
const DEPTH = 120;

export class VoidStage extends Stage {
  private readonly rocks: InstancedMesh;
  private readonly rockState: { pos: Vector3; axis: Vector3; angle: number; spin: number; scale: number }[] = [];
  private readonly streakPositions: Float32Array;
  private readonly streakSpeeds: Float32Array;
  private readonly streaks: LineSegments<BufferGeometry, LineBasicMaterial>;
  private readonly backdrop = new Color(0x050203);
  private readonly fog = new FogExp2(0x050203, 0.022);
  private readonly hemisphere = new HemisphereLight(0x402030, 0x000000, 0.6);
  private readonly glow = new PointLight(0xff2030, 60, 80, 1.2);
  private readonly matrix = new Matrix4();
  private readonly quat = new Quaternion();
  private readonly scaleVec = new Vector3();
  private pointerX = 0;
  private pointerY = 0;

  constructor(host: HTMLElement, gfx: GfxContext) {
    super(host, gfx, { fov: 70, far: 220 });
    this.scene.background = this.backdrop;
    this.scene.fog = this.fog;
    this.camera.position.set(0, 0, 0);
    this.camera.lookAt(0, -1, 0);
    this.camera.up.set(0, 0, -1);
    this.camera.lookAt(0, -1, 0);

    this.scene.add(this.hemisphere);
    this.glow.position.set(0, -60, 0);
    this.scene.add(this.glow);

    this.rocks = new InstancedMesh(
      new DodecahedronGeometry(1, 0),
      new MeshStandardMaterial({ color: 0x2a2024, roughness: 0.95, flatShading: true }),
      ROCKS,
    );
    for (let i = 0; i < ROCKS; i++) {
      const state = {
        pos: new Vector3(),
        axis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.5,
        scale: 0.3 + Math.random() ** 2 * 2.6,
      };
      this.placeRock(state, -Math.random() * DEPTH);
      this.rockState.push(state);
    }
    this.scene.add(this.rocks);

    this.streakPositions = new Float32Array(STREAKS * 6);
    this.streakSpeeds = new Float32Array(STREAKS);
    for (let i = 0; i < STREAKS; i++) {
      this.placeStreak(i, -Math.random() * DEPTH);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.streakPositions, 3));
    this.streaks = new LineSegments(
      geometry,
      new LineBasicMaterial({ color: 0xffb0a0, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }),
    );
    this.scene.add(this.streaks);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
  }

  protected override update(dt: number, time: number): void {
    const speed = this.gfx.reducedMotion() ? 4 : 26;
    for (let i = 0; i < ROCKS; i++) {
      const s = this.rockState[i];
      s.pos.y += speed * dt * (0.6 + s.scale * 0.15);
      s.angle += s.spin * dt;
      if (s.pos.y > 6) {
        this.placeRock(s, -DEPTH);
      }
      this.quat.setFromAxisAngle(s.axis, s.angle);
      this.scaleVec.setScalar(s.scale);
      this.matrix.compose(s.pos, this.quat, this.scaleVec);
      this.rocks.setMatrixAt(i, this.matrix);
    }
    this.rocks.instanceMatrix.needsUpdate = true;

    const p = this.streakPositions;
    const stretch = this.gfx.reducedMotion() ? 0.3 : 1;
    for (let i = 0; i < STREAKS; i++) {
      const k = i * 6;
      const v = this.streakSpeeds[i] * speed * 1.6;
      p[k + 1] += v * dt;
      if (p[k + 1] > 4) {
        this.placeStreak(i, -DEPTH);
      }
      p[k + 4] = p[k + 1] - v * 0.08 * stretch;
    }
    this.streaks.geometry.attributes['position'].needsUpdate = true;

    this.glow.intensity = 50 + Math.sin(time * 1.3) * 18;
    this.camera.position.x += (this.pointerX * 3 - this.camera.position.x) * Math.min(1, dt * 2);
    this.camera.position.z += (this.pointerY * 3 - this.camera.position.z) * Math.min(1, dt * 2);
    this.camera.rotation.z = Math.sin(time * 0.2) * 0.3 + time * 0.05;
  }

  protected override applyTheme(light: boolean): void {
    this.backdrop.set(light ? 0xf6e4db : 0x050203);
    this.fog.color.copy(this.backdrop);
    this.hemisphere.color.set(light ? 0xfff1e8 : 0x402030);
    this.hemisphere.groundColor.set(light ? 0xc98f78 : 0x000000);
    this.hemisphere.intensity = light ? 2.2 : 0.6;
    this.streaks.material.color.set(light ? 0xc0584a : 0xffb0a0);
    this.streaks.material.blending = light ? NormalBlending : AdditiveBlending;
    applyDaylight(this.rocks, light);
  }

  protected override onDispose(): void {
    window.removeEventListener('pointermove', this.onPointer);
  }

  private placeRock(state: { pos: Vector3 }, y: number): void {
    const angle = Math.random() * Math.PI * 2;
    const radius = 6 + Math.random() * 30;
    state.pos.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  }

  private placeStreak(i: number, y: number): void {
    const angle = Math.random() * Math.PI * 2;
    const radius = 3 + Math.random() * 40;
    const k = i * 6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    this.streakPositions[k] = x;
    this.streakPositions[k + 1] = y;
    this.streakPositions[k + 2] = z;
    this.streakPositions[k + 3] = x;
    this.streakPositions[k + 4] = y - 1;
    this.streakPositions[k + 5] = z;
    this.streakSpeeds[i] = 0.6 + Math.random() * 1.2;
  }

  private readonly onPointer = (event: PointerEvent) => {
    this.pointerX = event.clientX / window.innerWidth - 0.5;
    this.pointerY = event.clientY / window.innerHeight - 0.5;
  };
}
