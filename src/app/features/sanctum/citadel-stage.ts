import {
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  BoxGeometry,
  Matrix4,
  Mesh,
  PlaneGeometry,
  PointLight,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { applyDaylight } from '../../core/gfx/daylight';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { makeIsland, makePipe, makeTower, materials, rng } from '../../core/gfx/islands';
import { StrikeBolt } from '../../core/gfx/lightning';
import { PK, ParticleField } from '../../core/gfx/particles';
import { makeBloodMoon, makeLavaPlane, makeSkyDome, makeStars, setSkyPalette } from '../../core/gfx/sky';
import { Stage } from '../../core/gfx/stage';

interface FloatingIsland {
  group: Group;
  baseY: number;
  phase: number;
  spin: number;
}

export class CitadelStage extends Stage {
  private readonly islands: FloatingIsland[] = [];
  private readonly rods: Vector3[] = [];
  private readonly bolts = [new StrikeBolt(0x6fe4ff), new StrikeBolt(0x6fe4ff)];
  private readonly flashLight = new PointLight(0x7fe6ff, 0, 80, 1.2);
  private readonly embers = new ParticleField(500, { additive: true, perspective: true });
  private readonly lava: Mesh<PlaneGeometry, ShaderMaterial>;
  private readonly moonDir = new Vector3(0.45, 0.42, -1);
  private readonly sky = makeSkyDome(300, 0x07040a, 0x2a070c, this.moonDir);
  private readonly stars = makeStars(900, 260);
  private readonly moon = makeBloodMoon(13);
  private readonly fog = new FogExp2(0x12060a, 0.014);
  private readonly hemisphere = new HemisphereLight(0x6a2230, 0x1a0a06, 0.9);
  private readonly moonLight = new DirectionalLight(0xff5040, 2.2);
  private readonly dayLight = new DirectionalLight(0xffe6d2, 0);
  private readonly pointer = new Vector2();
  private readonly look = new Vector3(0, 6, -10);
  private nextStrike = 2;
  private emberAcc = 0;

  constructor(host: HTMLElement, gfx: GfxContext) {
    super(host, gfx, { fov: 48, far: 600, exposure: 1.05 });
    this.camera.position.set(0, 7, 34);
    this.scene.fog = this.fog;

    this.moon.position.copy(this.moonDir.clone().normalize().multiplyScalar(220));
    this.moon.lookAt(this.camera.position);
    this.moonLight.position.copy(this.moonDir).multiplyScalar(50);
    this.dayLight.position.set(-20, 30, 40);
    this.scene.add(this.sky, this.stars, this.moon, this.hemisphere, this.moonLight, this.dayLight);
    const lavaLight = new PointLight(0xff5a1a, 160, 90, 1.6);
    lavaLight.position.set(0, -10, 0);
    this.scene.add(lavaLight, this.flashLight);

    this.lava = makeLavaPlane(260);
    this.lava.position.y = -22;
    this.scene.add(this.lava);

    this.buildCitadel();
    this.buildIslands();

    this.bolts.forEach((b) => this.scene.add(b.group));
    this.scene.add(this.embers.points);

    window.addEventListener('pointermove', this.onPointer, { passive: true });
  }

  protected override onResize(width: number, height: number): void {
    const fov = (48 * Math.PI) / 180;
    this.embers.setScale((this.appliedPixelRatio * height) / (2 * Math.tan(fov / 2)));
    const narrow = width / height < 1;
    this.camera.position.z = narrow ? 52 : 34;
  }

  protected override update(dt: number, time: number): void {
    const reduced = this.gfx.reducedMotion();
    const speed = reduced ? 0.15 : 1;
    const t = time * speed;

    for (const island of this.islands) {
      island.group.position.y = island.baseY + Math.sin(t * 0.5 + island.phase) * 0.8;
      island.group.rotation.y += island.spin * dt * speed;
    }

    const targetX = (reduced ? 0 : this.pointer.x * 3) + Math.sin(t * 0.1) * 1.5;
    const targetY = 7 + (reduced ? 0 : -this.pointer.y * 1.5);
    this.camera.position.x += (targetX - this.camera.position.x) * Math.min(1, dt * 2);
    this.camera.position.y += (targetY - this.camera.position.y) * Math.min(1, dt * 2);
    this.camera.lookAt(this.look);

    this.lava.material.uniforms['uTime'].value = t;

    if (!reduced) {
      this.nextStrike -= dt;
      if (this.nextStrike <= 0) {
        this.nextStrike = 2.5 + Math.random() * 4;
        const a = this.rods[Math.floor(Math.random() * this.rods.length)];
        let b = this.rods[Math.floor(Math.random() * this.rods.length)];
        if (a === b) {
          b = new Vector3(a.x + (Math.random() - 0.5) * 30, a.y + 30, a.z - 20);
        }
        const bolt = this.bolts.find((x) => !x.active) ?? this.bolts[0];
        bolt.strike(a, b, 0.07, 0.35);
        this.flashLight.position.copy(a).lerp(b, 0.5);
      }
    }
    let flash = 0;
    for (const bolt of this.bolts) {
      flash = Math.max(flash, bolt.update(dt));
    }
    this.flashLight.intensity = flash * 120;

    this.emberAcc += dt * (reduced ? 4 : 40);
    while (this.emberAcc >= 1) {
      this.emberAcc -= 1;
      this.embers.spawn({
        kind: PK.Ember,
        x: (Math.random() - 0.5) * 70,
        y: -16 + Math.random() * 4,
        z: -30 + Math.random() * 45,
        vx: (Math.random() - 0.5) * 0.8,
        vy: 2 + Math.random() * 3,
        vz: (Math.random() - 0.5) * 0.8,
        life: 6 + Math.random() * 6,
        size: 0.18 + Math.random() * 0.2,
        endSize: 0.05,
      });
    }
    this.embers.update(dt * speed, time);
  }

  protected override applyTheme(light: boolean): void {
    setSkyPalette(this.sky, light ? 0xdcc3c6 : 0x07040a, light ? 0xfbe6d8 : 0x2a070c, light);
    this.fog.color.set(light ? 0xf3dcd0 : 0x12060a);
    this.fog.density = light ? 0.006 : 0.014;
    this.stars.visible = !light;
    this.moon.setLight(light);
    this.hemisphere.color.set(light ? 0xfff1e8 : 0x6a2230);
    this.hemisphere.groundColor.set(light ? 0xc98f78 : 0x1a0a06);
    this.hemisphere.intensity = light ? 1.7 : 0.9;
    this.moonLight.color.set(light ? 0xff9a78 : 0xff5040);
    this.dayLight.intensity = light ? 1.5 : 0;
    this.lava.material.uniforms['uLight'].value = light ? 1 : 0;
    this.embers.setLight(light);
    this.bolts.forEach((b) => b.setLight(light));
    applyDaylight(this.scene, light);
  }

  protected override onDispose(): void {
    window.removeEventListener('pointermove', this.onPointer);
    this.bolts.forEach((b) => b.dispose());
    this.embers.dispose();
  }

  private readonly onPointer = (event: PointerEvent) => {
    this.pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
  };

  private buildCitadel(): void {
    const citadel = new Group();
    citadel.position.set(0, -6, -28);
    const base = makeIsland(16, 7, { rock: 0x241a1c, top: 0x2e2224 });
    base.scale.set(1, 0.9, 0.8);
    citadel.add(base);

    const wall = materials.stone(0x352a2c);
    const roof = materials.stone(0x4a1418);
    const windows = materials.glow(0xff8a3a, 3);
    const copper = materials.copper();
    const random = rng(42);
    const layout = [
      [0, 0, 22, 2.4],
      [-6, 2, 15, 1.8],
      [6, 1, 17, 1.9],
      [-11, -2, 10, 1.6],
      [11, -1, 11, 1.5],
      [-3, -5, 9, 1.3],
      [4, -6, 8, 1.2],
    ];
    const tops: Vector3[] = [];
    for (const [x, z, h, r] of layout) {
      const tower = makeTower(h, r, wall, roof, windows);
      tower.position.set(x, 1.6, z);
      citadel.add(tower);
      tops.push(new Vector3(x, 1.6 + h * 0.85, z));
    }

    const orb = materials.glow(0x7fe6ff, 4);
    for (const index of [0, 2, 1]) {
      const [x, z, h] = layout[index];
      const rodTop = new Vector3(x, 1.6 + h * 1.47 + 1.4, z);
      const rod = makePipe([new Vector3(x, rodTop.y - 2.2, z), rodTop], 0.08, copper);
      const glow = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), orb);
      glow.position.copy(rodTop);
      glow.rotation.set(0.6, 0.6, 0);
      citadel.add(rod, glow);
      this.rods.push(rodTop.clone().add(citadel.position));
    }

    for (let i = 0; i < tops.length - 1; i++) {
      const a = tops[i].clone().setY(1.6 + 3 + random() * 5);
      const b = tops[i + 1].clone().setY(1.6 + 2 + random() * 5);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 2 + random() * 2;
      mid.z += 2.5;
      citadel.add(makePipe([a, mid, b], 0.32, copper));
    }

    const count = 80;
    const lights = new InstancedMesh(new BoxGeometry(0.25, 0.4, 0.1), windows, count);
    const m = new Matrix4();
    for (let i = 0; i < count; i++) {
      m.makeTranslation((random() - 0.5) * 26, 2 + random() * 6, 4 + random() * 2);
      lights.setMatrixAt(i, m);
    }
    citadel.add(lights);
    this.scene.add(citadel);
  }

  private buildIslands(): void {
    const specs = [
      { x: -30, y: 8, z: -40, r: 5, seed: 11 },
      { x: 30, y: 12, z: -50, r: 6, seed: 23 },
      { x: -18, y: 16, z: -70, r: 3.5, seed: 37 },
      { x: 20, y: -1, z: -10, r: 3, seed: 51 },
      { x: -24, y: -2, z: -6, r: 2.4, seed: 63 },
      { x: 42, y: 22, z: -80, r: 4, seed: 71 },
    ];
    const wall = materials.stone(0x3a2e2e);
    const roof = materials.stone(0x521418);
    const windows = materials.glow(0xffa050, 2.5);
    for (const spec of specs) {
      const group = makeIsland(spec.r, spec.seed, { rock: 0x2a2022, top: 0x3a2a24 });
      if (spec.r > 3.4) {
        const tower = makeTower(spec.r * 1.4, spec.r * 0.18, wall, roof, windows);
        tower.position.set(spec.r * 0.2, spec.r * 0.1, 0);
        group.add(tower);
      }
      group.position.set(spec.x, spec.y, spec.z);
      this.scene.add(group);
      this.islands.push({ group, baseY: spec.y, phase: spec.seed, spin: (spec.seed % 2 ? 1 : -1) * 0.03 });
    }
  }
}
