import {
  AdditiveBlending,
  AmbientLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Texture,
  Vector3,
} from 'three';
import { Dragon, DEFAULT_DRAGON } from '../../core/gfx/dragon';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { Ribbon, boltPath } from '../../core/gfx/lightning';
import { PK, ParticleField } from '../../core/gfx/particles';
import { createScaleTextures } from '../../core/gfx/scale-maps';
import { Stage } from '../../core/gfx/stage';

interface FrameRect {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

interface Arc {
  ribbon: Ribbon;
  life: number;
  duration: number;
  regen: number;
  start: number;
  span: number;
  jitter: number;
}

type DragonPhase = 'arrive' | 'breathe' | 'leave' | 'gone';

interface DragonActor {
  dragon: Dragon;
  phase: DragonPhase;
  t: number;
  from: Vector3;
  to: Vector3;
  exit: Vector3;
  side: 1 | -1;
  anchor: number;
  sweep: number;
  light: PointLight;
  delay: number;
}

const SLOTS = [
  { ax: -1, ay: 0.25, side: 1 as const, anchor: 0.62 },
  { ax: 1, ay: -0.15, side: -1 as const, anchor: 0.12 },
  { ax: -1, ay: -0.55, side: 1 as const, anchor: 0.7 },
  { ax: 1, ay: 0.6, side: -1 as const, anchor: 0.05 },
];

const DRAGON_COLORS = [0x5a1016, 0x3a1a10, 0x4a0c1e, 0x2e1416];

export class AuthStage extends Stage {
  private frame: FrameRect = { cx: 0, cy: 0, w: 380, h: 480 };
  private charge = 0;
  private displayCharge = 0;
  private readonly plane: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly textures: { map: Texture; normalMap: Texture };
  private readonly chargeLight = new PointLight(0x3fd8ff, 0, 900, 0);
  private readonly moonLight = new PointLight(0xff3020, 1.2, 1200, 0);
  private readonly ambient = new AmbientLight(0x3a1a22, 1.4);
  private readonly pointerLight = new PointLight(0x7fe6ff, 0, 360, 0);
  private pointerTarget = 0;
  private readonly arcs: Arc[] = [];
  private readonly bolts: Ribbon[] = [];
  private readonly fire = new ParticleField(2600, { additive: true, perspective: false });
  private readonly smoke = new ParticleField(900, { additive: false, perspective: false });
  private readonly flash: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly actors: DragonActor[] = [];
  private readonly pool: { dragon: Dragon; light: PointLight }[] = [];
  private arcTimer = 0;
  private flashLevel = 0;
  private boltLife = 0;
  private warmGlow = 0;
  private failPulse = 0;
  private readonly tmp = new Vector3();
  private readonly tmp2 = new Vector3();

  constructor(host: HTMLElement, gfx: GfxContext) {
    super(host, gfx, { camera: 'ortho', alpha: true, exposure: 1.1 });
    this.camera.position.set(0, 0, 600);

    this.textures = createScaleTextures(4, 5);
    const material = new MeshStandardMaterial({
      map: this.textures.map,
      normalMap: this.textures.normalMap,
      roughness: 0.38,
      metalness: 0.6,
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
    });
    material.normalScale.set(1.4, 1.4);
    this.plane = new Mesh(new PlaneGeometry(1, 1), material);
    this.scene.add(this.plane);

    this.scene.add(this.ambient, this.chargeLight, this.moonLight, this.pointerLight);

    for (let i = 0; i < 7; i++) {
      const ribbon = new Ribbon(96, 0x52dcff);
      ribbon.opacity = 0;
      ribbon.mesh.position.z = 20;
      this.scene.add(ribbon.mesh);
      this.arcs.push({ ribbon, life: 1, duration: 0, regen: 0, start: 0, span: 0, jitter: 0 });
    }
    for (let i = 0; i < 5; i++) {
      const ribbon = new Ribbon(160, 0x8fe9ff);
      ribbon.opacity = 0;
      ribbon.mesh.position.z = 40;
      this.scene.add(ribbon.mesh);
      this.bolts.push(ribbon);
    }

    this.fire.points.position.z = 30;
    this.smoke.points.position.z = 25;
    this.scene.add(this.smoke.points, this.fire.points);

    this.flash = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({
        color: 0xd8f8ff,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.flash.position.z = 200;
    this.scene.add(this.flash);

    for (let i = 0; i < SLOTS.length; i++) {
      const dragon = new Dragon({ ...DEFAULT_DRAGON, body: DRAGON_COLORS[i] }, this.textures.normalMap);
      dragon.root.position.set(-99999, 0, 0);
      const light = new PointLight(0xff6a1a, 0, 520, 0);
      this.scene.add(dragon.root, light);
      this.pool.push({ dragon, light });
    }
    this.renderer.compile(this.scene, this.camera);
  }

  setFrame(rect: DOMRect): void {
    this.frame = {
      cx: rect.left + rect.width / 2 - this.width / 2,
      cy: this.height / 2 - (rect.top + rect.height / 2),
      w: rect.width,
      h: rect.height,
    };
    this.plane.position.set(this.frame.cx, this.frame.cy, 0);
    this.plane.scale.set(this.frame.w, this.frame.h, 1);
    this.textures.map.repeat.set(this.frame.w / 84, this.frame.h / 84);
    this.textures.normalMap.repeat.copy(this.textures.map.repeat);
    this.moonLight.position.set(this.frame.cx + this.frame.w * 0.4, this.frame.cy + this.frame.h * 0.7, 260);
  }

  setPointer(clientX: number, clientY: number, active: boolean): void {
    this.pointerLight.position.set(clientX - this.width / 2, this.height / 2 - clientY, 120);
    this.pointerTarget = active ? 1 : 0;
  }

  setCharge(value: number): void {
    this.charge = Math.min(1, Math.max(0, value));
  }

  summon(): void {
    this.clearActors();
    if (this.gfx.reducedMotion()) {
      this.warmGlow = 1;
      return;
    }
    const count = this.width < 640 ? 2 : 4;
    for (let i = 0; i < count; i++) {
      const slot = SLOTS[i];
      const { dragon, light } = this.pool[i];
      dragon.root.visible = true;
      dragon.breathing = false;
      dragon.root.rotation.set(0, 0, 0);
      const size = Math.min(34, Math.max(20, this.width / 52));
      dragon.root.scale.setScalar(size);
      dragon.flapSpeed = 1.1 + Math.random() * 0.3;
      dragon.root.rotation.x = -0.45;
      if (slot.side < 0) {
        dragon.root.rotation.y = Math.PI;
      }
      const margin = size * 4.2;
      const tx = this.frame.cx + slot.ax * (this.frame.w / 2 + margin);
      const ty = this.frame.cy + slot.ay * (this.frame.h / 2);
      const to = new Vector3(
        Math.max(-this.width / 2 + margin * 0.7, Math.min(this.width / 2 - margin * 0.7, tx)),
        ty,
        90,
      );
      const from = new Vector3(slot.ax * (this.width / 2 + 200), ty + (Math.random() - 0.3) * 260, 90);
      const exit = new Vector3(slot.ax * (this.width / 2 + 240), this.height / 2 + 220, 90);
      dragon.root.position.copy(from);
      light.position.set(to.x, to.y, 140);
      light.intensity = 0;
      this.actors.push({
        dragon,
        phase: 'arrive',
        t: 0,
        from,
        to,
        exit,
        side: slot.side,
        anchor: slot.anchor,
        sweep: Math.random() * Math.PI * 2,
        light,
        delay: i * 0.14,
      });
    }
  }

  success(): void {
    this.dismissDragons();
    this.warmGlow = 0;
    if (this.gfx.reducedMotion()) {
      this.flashLevel = 0.45;
      return;
    }
    this.flashLevel = 1;
    this.boltLife = 0.75;
    const corners = [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [0, 1],
    ];
    this.bolts.forEach((bolt, i) => {
      const [sx, sy] = corners[i % corners.length];
      const target = new Vector3(this.frame.cx + (sx * this.frame.w) / 2, this.frame.cy + (sy * this.frame.h) / 2, 0);
      const origin = new Vector3(target.x + (Math.random() - 0.5) * 300, this.height / 2 + 40, 0);
      bolt.setPath(boltPath(origin, target, 90, 6), 9);
      bolt.opacity = 1;
    });
    for (let i = 0; i < 160; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 200 + Math.random() * 500;
      this.fire.spawn({
        kind: PK.Spark,
        x: this.frame.cx + (Math.random() - 0.5) * this.frame.w,
        y: this.frame.cy + (Math.random() - 0.5) * this.frame.h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4 + Math.random() * 0.5,
        size: 7,
        endSize: 1,
        drag: 2.5,
      });
    }
  }

  failure(): void {
    this.dismissDragons();
    this.warmGlow = 0;
    this.failPulse = 1;
    const reduced = this.gfx.reducedMotion();
    const smokeCount = reduced ? 40 : 260;
    for (let i = 0; i < smokeCount; i++) {
      const p = this.perimeterPoint(Math.random());
      this.smoke.spawn({
        kind: PK.Smoke,
        x: p.x + (Math.random() - 0.5) * 30,
        y: p.y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 40,
        vy: 30 + Math.random() * 60,
        life: 1.4 + Math.random() * 1.4,
        size: 40 + Math.random() * 40,
        endSize: 130 + Math.random() * 80,
        drag: 0.6,
      });
    }
    if (reduced) {
      return;
    }
    for (let i = 0; i < 140; i++) {
      const p = this.perimeterPoint(Math.random());
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 280;
      this.fire.spawn({
        kind: i % 3 === 0 ? PK.Spark : PK.Ember,
        x: p.x,
        y: p.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 80,
        life: 0.5 + Math.random() * 0.8,
        size: 6 + Math.random() * 4,
        endSize: 1,
        gravity: -520,
        drag: 0.8,
      });
    }
  }

  reset(): void {
    this.warmGlow = 0;
    this.clearActors();
  }

  protected override applyTheme(light: boolean): void {
    // By day the form panel paints its own pale scales in CSS.
    this.plane.visible = !light;
    this.ambient.color.set(light ? 0xffe9dc : 0x3a1a22);
    this.ambient.intensity = light ? 2.2 : 1.4;
    this.fire.setLight(light);
    this.smoke.setLight(light);
    this.arcs.forEach((a) => a.ribbon.setLight(light));
    this.bolts.forEach((b) => b.setLight(light));
  }

  protected override onResize(): void {
    this.flash.scale.set(this.width, this.height, 1);
    this.fire.setScale(this.appliedPixelRatio);
    this.smoke.setScale(this.appliedPixelRatio);
  }

  protected override update(dt: number, time: number): void {
    const reduced = this.gfx.reducedMotion();
    this.displayCharge += (this.charge - this.displayCharge) * Math.min(1, dt * 4);
    const c = this.displayCharge;

    this.chargeLight.position.set(
      this.frame.cx - this.frame.w * 0.35 + Math.sin(time * 0.7) * this.frame.w * 0.25,
      this.frame.cy + this.frame.h * 0.35,
      220,
    );
    const crackle = reduced ? 0 : Math.max(0, Math.sin(time * 37) * Math.sin(time * 13)) * 0.6;
    this.chargeLight.intensity = 0.25 + c * (2.1 + crackle);
    this.moonLight.intensity = 0.9 + Math.sin(time * 0.5) * 0.15 + this.failPulse * 2;
    this.moonLight.color.setRGB(1, 0.19 + this.failPulse * 0.1, 0.12);
    this.failPulse = Math.max(0, this.failPulse - dt * 1.4);
    this.pointerLight.intensity += (this.pointerTarget * 1.1 - this.pointerLight.intensity) * Math.min(1, dt * 6);

    this.updateArcs(dt, c, reduced);
    this.updateActors(dt, time, reduced);

    this.warmGlow = Math.max(0, this.warmGlow);
    if (reduced && this.warmGlow > 0) {
      this.moonLight.color.setRGB(1, 0.45, 0.15);
      this.moonLight.intensity = 1.6 + this.warmGlow;
    }

    if (this.boltLife > 0) {
      this.boltLife -= dt;
      const k = Math.max(0, this.boltLife / 0.75);
      const flicker = 0.6 + 0.4 * Math.sin(time * 70);
      this.bolts.forEach((b) => (b.opacity = k * flicker));
    } else {
      this.bolts.forEach((b) => (b.opacity = 0));
    }

    this.flashLevel = Math.max(0, this.flashLevel - dt * 2.4);
    this.flash.material.opacity = this.flashLevel * 0.85;
    this.chargeLight.intensity += this.flashLevel * 6;

    this.fire.update(dt, time);
    this.smoke.update(dt, time);
  }

  protected override onDispose(): void {
    this.clearActors();
    this.pool.forEach((p) => p.dragon.dispose());
    this.arcs.forEach((a) => a.ribbon.dispose());
    this.bolts.forEach((b) => b.dispose());
    this.fire.dispose();
    this.smoke.dispose();
    this.textures.map.dispose();
    this.textures.normalMap.dispose();
  }

  private perimeterPoint(s: number, outward = 0): Vector3 {
    const { cx, cy, w, h } = this.frame;
    const perimeter = 2 * (w + h);
    let d = (((s % 1) + 1) % 1) * perimeter;
    const left = cx - w / 2;
    const top = cy + h / 2;
    if (d < w) {
      return this.tmp.set(left + d, top + outward, 0).clone();
    }
    d -= w;
    if (d < h) {
      return this.tmp.set(left + w + outward, top - d, 0).clone();
    }
    d -= h;
    if (d < w) {
      return this.tmp.set(left + w - d, top - h - outward, 0).clone();
    }
    d -= w;
    return this.tmp.set(left - outward, top - h + d, 0).clone();
  }

  private arcPoints(start: number, span: number, jitter: number): Vector3[] {
    const steps = Math.max(8, Math.min(95, Math.round(span * 140)));
    const points: Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const s = start + (span * i) / steps;
      const offset = (Math.random() - 0.35) * jitter;
      points.push(this.perimeterPoint(s, offset));
    }
    return points;
  }

  private updateArcs(dt: number, c: number, reduced: boolean): void {
    if (reduced) {
      this.arcs.forEach((arc, i) => {
        if (i === 0 && c > 0.05) {
          arc.ribbon.setPath(this.arcPoints(0, 1.001, 0), 4 + c * 6, false);
          arc.ribbon.opacity = 0.25 + c * 0.5;
        } else {
          arc.ribbon.opacity = 0;
        }
      });
      return;
    }

    this.arcTimer -= dt;
    const interval = 1.8 - 1.74 * Math.pow(c, 1.3);
    if (this.arcTimer <= 0) {
      this.arcTimer = interval * (0.6 + Math.random() * 0.8);
      const idle = this.arcs.find((a) => a.life >= a.duration);
      if (idle) {
        idle.life = 0;
        idle.duration = 0.12 + Math.random() * 0.2 + c * 0.25;
        idle.start = Math.random();
        idle.span = 0.04 + Math.random() * (0.08 + c * 0.32);
        idle.jitter = 5 + c * 14;
        idle.regen = 0;
      }
    }

    for (const arc of this.arcs) {
      if (arc.life >= arc.duration) {
        arc.ribbon.opacity = 0;
        continue;
      }
      arc.life += dt;
      arc.regen -= dt;
      if (arc.regen <= 0) {
        arc.regen = 0.045;
        arc.start += (Math.random() - 0.3) * 0.02;
        arc.ribbon.setPath(this.arcPoints(arc.start, arc.span, arc.jitter), 7 + c * 9, false);
      }
      const k = arc.life / arc.duration;
      arc.ribbon.opacity = Math.sin(Math.PI * k) * (0.55 + c * 0.6) * (0.7 + Math.random() * 0.3);
    }
  }

  private updateActors(dt: number, time: number, reduced: boolean): void {
    for (const actor of this.actors) {
      if (actor.phase === 'gone') {
        continue;
      }
      actor.dragon.update(dt, time);
      if (actor.delay > 0) {
        actor.delay -= dt;
        continue;
      }
      actor.t += dt;
      const root = actor.dragon.root;

      if (actor.phase === 'arrive') {
        const k = Math.min(1, actor.t / 0.95);
        const e = 1 - Math.pow(1 - k, 3);
        root.position.lerpVectors(actor.from, actor.to, e);
        root.position.y += Math.sin(k * Math.PI) * 60;
        actor.dragon.flapSpeed = 1.6 - e * 0.4;
        if (k >= 1) {
          actor.phase = 'breathe';
          actor.t = 0;
          actor.dragon.breathing = true;
        }
      } else if (actor.phase === 'breathe') {
        root.position.y = actor.to.y + Math.sin(time * 2.4 + actor.anchor * 10) * 8;
        const along = actor.anchor + Math.sin(time * 1.3 + actor.sweep) * 0.05;
        const target = this.perimeterPoint(along);
        target.lerp(this.tmp2.set(this.frame.cx, this.frame.cy, 0), 0.08);
        this.breathe(actor, target, dt, reduced);
        actor.light.position.set(target.x, target.y, 120);
        const flicker = 0.75 + Math.random() * 0.5;
        actor.light.intensity += (2.6 * flicker - actor.light.intensity) * Math.min(1, dt * 10);
      } else if (actor.phase === 'leave') {
        const k = Math.min(1, actor.t / 0.8);
        const e = k * k;
        root.position.lerpVectors(actor.to, actor.exit, e);
        actor.dragon.flapSpeed = 1.8;
        actor.light.intensity = Math.max(0, actor.light.intensity - dt * 8);
        if (k >= 1) {
          actor.phase = 'gone';
          root.visible = false;
        }
      }
    }
  }

  private breathe(actor: DragonActor, target: Vector3, dt: number, reduced: boolean): void {
    const mouth = actor.dragon.mouthWorld(this.tmp2.set(0, 0, 0)).clone();
    const dir = target.clone().sub(mouth);
    const dist = Math.max(1, dir.length());
    dir.divideScalar(dist);
    const rate = reduced ? 0 : 480;
    const count = Math.floor(rate * dt + Math.random());
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.32;
      const cos = Math.cos(spread);
      const sin = Math.sin(spread);
      const vx = dir.x * cos - dir.y * sin;
      const vy = dir.x * sin + dir.y * cos;
      const speed = dist * (1.6 + Math.random() * 0.7);
      this.fire.spawn({
        kind: PK.Fire,
        x: mouth.x,
        y: mouth.y,
        z: 0,
        vx: vx * speed,
        vy: vy * speed + 10,
        life: 0.42 + Math.random() * 0.25,
        size: 14 + Math.random() * 8,
        endSize: 58 + Math.random() * 36,
        drag: 1.4,
        gravity: 60,
      });
    }
    if (Math.random() < dt * 22) {
      this.fire.spawn({
        kind: PK.Ember,
        x: target.x + (Math.random() - 0.5) * 40,
        y: target.y + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 120,
        vy: 40 + Math.random() * 120,
        life: 0.9 + Math.random() * 1.1,
        size: 4 + Math.random() * 3,
        endSize: 1,
        drag: 0.6,
        gravity: 30,
      });
    }
    if (Math.random() < dt * 9) {
      this.smoke.spawn({
        kind: PK.Smoke,
        x: target.x + (Math.random() - 0.5) * 30,
        y: target.y,
        vx: (Math.random() - 0.5) * 30,
        vy: 40 + Math.random() * 40,
        life: 1.2 + Math.random(),
        size: 30,
        endSize: 90,
        drag: 0.4,
      });
    }
  }

  private dismissDragons(): void {
    for (const actor of this.actors) {
      if (actor.phase === 'gone') {
        continue;
      }
      actor.dragon.breathing = false;
      actor.to.copy(actor.dragon.root.position);
      actor.phase = 'leave';
      actor.t = 0;
      actor.delay = 0;
      if (actor.side < 0) {
        actor.dragon.root.rotation.y = 0;
      } else {
        actor.dragon.root.rotation.y = Math.PI;
      }
      actor.exit.set(actor.side > 0 ? -this.width / 2 - 220 : this.width / 2 + 220, actor.to.y + 260, 90);
    }
  }

  private clearActors(): void {
    for (const actor of this.actors) {
      actor.dragon.breathing = false;
      actor.dragon.root.position.set(-99999, 0, 0);
      actor.light.intensity = 0;
    }
    this.actors.length = 0;
  }
}
