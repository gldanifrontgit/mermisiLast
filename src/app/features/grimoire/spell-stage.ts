import { AdditiveBlending, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { Ribbon, boltPath } from '../../core/gfx/lightning';
import { PK, ParticleField } from '../../core/gfx/particles';
import { Stage } from '../../core/gfx/stage';
import { SpellEffect } from '../../shared/data/spells';

interface Swirl {
  life: number;
  duration: number;
  inward: boolean;
}

export class SpellStage extends Stage {
  private readonly additive = new ParticleField(3000, { additive: true, perspective: false });
  private readonly smoke = new ParticleField(400, { additive: false, perspective: false });
  private readonly bolts: Ribbon[] = [];
  private readonly ring = new Ribbon(130, 0xb57bff);
  private readonly flash: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly origin = new Vector3();
  private boltLife = 0;
  private ringLife = 0;
  private flashLevel = 0;
  private flashDark = false;
  private swirl: Swirl | null = null;
  private idle = 0;

  constructor(host: HTMLElement, gfx: GfxContext) {
    super(host, gfx, { camera: 'ortho', alpha: true, antialias: false });
    this.camera.position.z = 500;
    for (let i = 0; i < 6; i++) {
      const r = new Ribbon(130, 0x7fe6ff);
      r.opacity = 0;
      this.bolts.push(r);
      this.scene.add(r.mesh);
    }
    this.ring.opacity = 0;
    this.flash = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
    );
    this.flash.position.z = 100;
    this.scene.add(this.ring.mesh, this.smoke.points, this.additive.points, this.flash);
  }

  cast(effect: SpellEffect, clientX: number, clientY: number): void {
    this.origin.set(clientX - this.width / 2, this.height / 2 - clientY, 0);
    const reduced = this.gfx.reducedMotion();
    const scale = reduced ? 0.25 : 1;
    this.idle = 0;
    switch (effect) {
      case 'storm':
        this.storm(reduced);
        break;
      case 'fire':
        this.burst(PK.Fire, 520 * scale, 380, 0.9, 30, 110, 140);
        this.burst(PK.Ember, 120 * scale, 260, 1.6, 6, 1, -260);
        this.flashLevel = reduced ? 0 : 0.25;
        this.flashDark = false;
        this.flash.material.color.setHex(0xffa060);
        break;
      case 'frost':
        this.burst(PK.Frost, 420 * scale, 300, 1.1, 8, 26, 0, 1.6);
        this.burst(PK.Spark, 80 * scale, 420, 0.6, 6, 1, 0, 2.5);
        this.ringPulse(0x9fdcff, 140, reduced);
        break;
      case 'summon':
        this.ringPulse(0xb57bff, 120, reduced);
        this.swirl = { life: 0, duration: reduced ? 0.6 : 1.8, inward: false };
        break;
      case 'void':
        this.swirl = { life: 0, duration: reduced ? 0.6 : 1.6, inward: true };
        this.flashLevel = reduced ? 0 : 0.6;
        this.flashDark = true;
        this.flash.material.color.setHex(0x40108a);
        break;
    }
    this.start();
  }

  protected override applyTheme(light: boolean): void {
    this.additive.setLight(light);
    this.smoke.setLight(light);
    this.ring.setLight(light);
    this.bolts.forEach((b) => b.setLight(light));
  }

  protected override onResize(): void {
    this.flash.scale.set(this.width, this.height, 1);
    this.additive.setScale(this.appliedPixelRatio);
    this.smoke.setScale(this.appliedPixelRatio);
  }

  protected override update(dt: number, time: number): void {
    if (this.boltLife > 0) {
      this.boltLife -= dt;
      const k = Math.max(0, this.boltLife / 0.7);
      const flicker = 0.6 + 0.4 * Math.sin(time * 80);
      this.bolts.forEach((b) => (b.opacity = b.opacity > 0 ? k * flicker : 0));
      if (this.boltLife <= 0) {
        this.bolts.forEach((b) => (b.opacity = 0));
      }
    }

    if (this.ringLife > 0) {
      this.ringLife -= dt;
      const k = 1 - Math.max(0, this.ringLife) / 1.4;
      const radius = 40 + k * 140;
      const points: Vector3[] = [];
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2 + time * 2;
        const wobble = Math.sin(a * 7 + time * 10) * 4;
        points.push(new Vector3(this.origin.x + Math.cos(a) * (radius + wobble), this.origin.y + Math.sin(a) * (radius + wobble), 0));
      }
      this.ring.setPath(points, 10, false);
      this.ring.opacity = Math.sin(Math.PI * k);
      if (this.ringLife <= 0) {
        this.ring.opacity = 0;
      }
    }

    if (this.swirl) {
      const s = this.swirl;
      s.life += dt;
      const count = Math.floor(dt * 260);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = s.inward ? 220 + Math.random() * 120 : 20 + Math.random() * 30;
        const x = this.origin.x + Math.cos(a) * r;
        const y = this.origin.y + Math.sin(a) * r;
        const tangent = s.inward ? 1.2 : 2.2;
        const radial = s.inward ? -r * 2.2 : 120 + Math.random() * 80;
        this.additive.spawn({
          kind: PK.Void,
          x,
          y,
          vx: Math.cos(a) * radial - Math.sin(a) * radial * 0.2 * tangent,
          vy: Math.sin(a) * radial + Math.cos(a) * radial * 0.2 * tangent,
          life: 0.45 + Math.random() * 0.3,
          size: 10,
          endSize: 2,
          drag: s.inward ? 0 : 1.5,
        });
      }
      if (s.life >= s.duration) {
        if (s.inward) {
          this.burst(PK.Void, 260, 520, 0.7, 14, 2, 0, 2);
          this.flashLevel = 0.5;
        }
        this.swirl = null;
      }
    }

    this.flashLevel = Math.max(0, this.flashLevel - dt * 2);
    this.flash.material.opacity = this.flashLevel * (this.flashDark ? 0.5 : 0.45);

    this.additive.update(dt, time);
    this.smoke.update(dt, time);

    const busy =
      this.additive.activeCount > 0 ||
      this.smoke.activeCount > 0 ||
      this.boltLife > 0 ||
      this.ringLife > 0 ||
      this.swirl !== null ||
      this.flashLevel > 0;
    this.idle = busy ? 0 : this.idle + dt;
    if (this.idle > 0.3) {
      this.stop();
      this.renderer.clear();
    }
  }

  protected override onDispose(): void {
    this.additive.dispose();
    this.smoke.dispose();
    this.bolts.forEach((b) => b.dispose());
    this.ring.dispose();
  }

  private storm(reduced: boolean): void {
    if (reduced) {
      this.burst(PK.Spark, 80, 260, 0.6, 6, 1, 0, 2);
      return;
    }
    this.bolts.forEach((bolt, i) => {
      const from = new Vector3(this.origin.x + (Math.random() - 0.5) * 500, this.height / 2 + 30, 0);
      const to = this.origin.clone().add(new Vector3((Math.random() - 0.5) * 60 * (i > 2 ? 3 : 1), (Math.random() - 0.5) * 40, 0));
      bolt.setPath(boltPath(from, to, 90, 6), i < 3 ? 10 : 5);
      bolt.opacity = 1;
    });
    this.boltLife = 0.7;
    this.flashLevel = 0.6;
    this.flashDark = false;
    this.flash.material.color.setHex(0x9fe8ff);
    this.burst(PK.Spark, 220, 520, 0.7, 7, 1, -200, 2.2);
  }

  private ringPulse(color: number, smokeCount: number, reduced: boolean): void {
    this.ring.setColor(color);
    this.ringLife = 1.4;
    if (!reduced) {
      for (let i = 0; i < smokeCount * 0.3; i++) {
        const a = Math.random() * Math.PI * 2;
        this.smoke.spawn({
          kind: PK.Smoke,
          x: this.origin.x + Math.cos(a) * 60,
          y: this.origin.y + Math.sin(a) * 60,
          vx: Math.cos(a) * 60,
          vy: Math.sin(a) * 60 + 30,
          life: 1.4,
          size: 40,
          endSize: 120,
          drag: 1,
        });
      }
    }
  }

  private burst(
    kind: (typeof PK)[keyof typeof PK],
    count: number,
    speed: number,
    life: number,
    size: number,
    endSize: number,
    gravity = 0,
    drag = 1.2,
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.additive.spawn({
        kind,
        x: this.origin.x,
        y: this.origin.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: life * (0.6 + Math.random() * 0.6),
        size,
        endSize,
        gravity,
        drag,
      });
    }
  }
}
