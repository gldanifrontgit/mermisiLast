import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  BoxGeometry,
  Object3D,
  PointLight,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { applyDaylight } from '../../core/gfx/daylight';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { makeHouse, makeIsland, makePipe, makeTower, materials, rng } from '../../core/gfx/islands';
import { StrikeBolt } from '../../core/gfx/lightning';
import { PK, ParticleField } from '../../core/gfx/particles';
import { makeStars } from '../../core/gfx/sky';
import { Stage } from '../../core/gfx/stage';
import { Realm } from '../../shared/data/realms';

interface Satellite {
  pivot: Object3D;
  speed: number;
}

export class IslandStage extends Stage {
  private readonly controls: OrbitControls;
  private readonly root = new Group();
  private readonly particles = new ParticleField(1200, { additive: true, perspective: true });
  private readonly bolt = new StrikeBolt(0x6fe4ff);
  private readonly flash = new PointLight(0x7fe6ff, 0, 30, 1.4);
  private readonly rods: Vector3[] = [];
  private readonly spinners: Object3D[] = [];
  private readonly satellites: Satellite[] = [];
  private readonly emitters: { at: Vector3; kind: 'fall' | 'rise' }[] = [];
  private readonly lanterns: PointLight[] = [];
  private readonly sky = new Color();
  private readonly fog = new FogExp2(0x000000, 0.022);
  private readonly hemisphere = new HemisphereLight(0x8a5a6a, 0x140806, 1.1);
  private readonly key = new DirectionalLight(0xff6a50, 2.4);
  private readonly stars = makeStars(500, 180);
  private nextStrike = 1.5;
  private emitAcc = 0;

  constructor(
    host: HTMLElement,
    gfx: GfxContext,
    private readonly realm: Realm,
  ) {
    super(host, gfx, { fov: 42, far: 400 });
    const { palette } = realm;
    this.scene.background = this.sky;
    this.scene.fog = this.fog;
    this.camera.position.set(16, 9, 18);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 38;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.target.set(0, 1.5, 0);
    this.controls.autoRotateSpeed = 0.6;

    this.key.position.set(12, 20, -8);
    const rim = new DirectionalLight(palette.accent, 1.2);
    rim.position.set(-14, 6, 10);
    this.scene.add(this.hemisphere, this.key, rim, this.flash, this.stars);

    const island = makeIsland(7, realm.id.length * 13 + 5, { rock: palette.rock, top: palette.top });
    this.root.add(island);
    this.scene.add(this.root, this.particles.points, this.bolt.group);

    switch (realm.kind) {
      case 'citadel':
        this.buildCitadel();
        break;
      case 'fields':
        this.buildFields();
        break;
      case 'isles':
        this.buildIsles();
        break;
      case 'market':
        this.buildMarket();
        break;
    }
  }

  protected override onResize(_width: number, height: number): void {
    const fov = (42 * Math.PI) / 180;
    this.particles.setScale((this.appliedPixelRatio * height) / (2 * Math.tan(fov / 2)));
  }

  protected override update(dt: number, time: number): void {
    const reduced = this.gfx.reducedMotion();
    const speed = reduced ? 0.2 : 1;
    this.controls.autoRotate = !reduced;
    this.controls.update(dt);
    this.root.position.y = Math.sin(time * 0.5 * speed) * 0.35;

    for (const spinner of this.spinners) {
      spinner.rotation.z += dt * 1.2 * speed;
    }
    for (const s of this.satellites) {
      s.pivot.rotation.y += dt * s.speed * speed;
    }
    this.lanterns.forEach((l, i) => (l.intensity = 6 + Math.sin(time * 6 + i * 2) * 1.5 + Math.random() * 0.8));

    if (this.rods.length && !reduced) {
      this.nextStrike -= dt;
      if (this.nextStrike <= 0) {
        this.nextStrike = 1.6 + Math.random() * 3;
        const a = this.rods[Math.floor(Math.random() * this.rods.length)].clone();
        const b = this.rods[Math.floor(Math.random() * this.rods.length)].clone();
        if (a.distanceTo(b) < 0.5) {
          b.set(a.x + (Math.random() - 0.5) * 12, a.y + 14, a.z + (Math.random() - 0.5) * 12);
        }
        this.bolt.strike(this.root.localToWorld(a), b.y > 12 ? b : this.root.localToWorld(b), 0.05, 0.3);
        this.flash.position.copy(a);
      }
    }
    this.flash.intensity = this.bolt.update(dt) * 60;

    this.emitAcc += dt * (reduced ? 6 : 45);
    while (this.emitAcc >= 1 && this.emitters.length) {
      this.emitAcc -= 1;
      const e = this.emitters[Math.floor(Math.random() * this.emitters.length)];
      const p = this.root.localToWorld(e.at.clone());
      if (e.kind === 'fall') {
        this.particles.spawn({
          kind: PK.Water,
          x: p.x + (Math.random() - 0.5) * 0.4,
          y: p.y,
          z: p.z + (Math.random() - 0.5) * 0.4,
          vx: (Math.random() - 0.5) * 0.3,
          vy: -1,
          life: 2.5,
          size: 0.35,
          endSize: 0.8,
          gravity: -4,
        });
      } else {
        this.particles.spawn({
          kind: PK.Ember,
          x: p.x + (Math.random() - 0.5) * 1.2,
          y: p.y,
          z: p.z + (Math.random() - 0.5) * 1.2,
          vx: (Math.random() - 0.5) * 0.4,
          vy: 1.5 + Math.random() * 1.5,
          life: 2 + Math.random() * 2,
          size: 0.18,
          endSize: 0.04,
        });
      }
    }
    this.particles.update(dt * speed, time);
  }

  protected override applyTheme(light: boolean): void {
    const { palette } = this.realm;
    this.sky.set(light ? 0xf8e6dc : palette.sky);
    this.fog.color.set(light ? 0xf8e6dc : palette.fog);
    this.fog.density = light ? 0.012 : 0.022;
    this.stars.visible = !light;
    this.hemisphere.color.set(light ? 0xfff3ea : 0x8a5a6a);
    this.hemisphere.groundColor.set(light ? 0xc08a74 : 0x140806);
    this.hemisphere.intensity = light ? 1.9 : 1.1;
    this.key.color.set(light ? 0xffd2b4 : 0xff6a50);
    this.particles.setLight(light);
    this.bolt.setLight(light);
    applyDaylight(this.root, light);
  }

  protected override onDispose(): void {
    this.controls.dispose();
    this.particles.dispose();
    this.bolt.dispose();
  }

  private buildCitadel(): void {
    const wall = materials.stone(0x3a2e30);
    const roof = materials.stone(0x4a1418);
    const windows = materials.glow(0xff9a40, 3);
    const copper = materials.copper();
    const orb = materials.glow(0x7fe6ff, 4);
    const spots: [number, number, number, number][] = [
      [0, 0, 7, 1.1],
      [-2.8, 1.2, 5, 0.8],
      [2.6, -0.8, 5.5, 0.85],
      [1, 3, 3.6, 0.6],
      [-1.4, -3, 3.2, 0.6],
    ];
    const tops: Vector3[] = [];
    for (const [x, z, h, r] of spots) {
      const tower = makeTower(h, r, wall, roof, windows);
      tower.position.set(x, 0.75, z);
      this.root.add(tower);
      tops.push(new Vector3(x, 0.75 + h * 0.7, z));
      const rodTop = new Vector3(x, 0.75 + h * 1.47 + 0.9, z);
      if (h > 4.5) {
        this.root.add(makePipe([new Vector3(x, rodTop.y - 1.4, z), rodTop], 0.05, copper));
        const glow = new Mesh(new SphereGeometry(0.2, 10, 8), orb);
        glow.position.copy(rodTop);
        this.root.add(glow);
        this.rods.push(rodTop);
      }
    }
    for (let i = 1; i < tops.length; i++) {
      const mid = tops[0].clone().lerp(tops[i], 0.5);
      mid.y -= 1.2;
      this.root.add(makePipe([tops[0], mid, tops[i]], 0.14, copper));
    }
    this.emitters.push({ at: new Vector3(0, 0.6, 5.5), kind: 'rise' });
  }

  private buildFields(): void {
    const random = rng(9);
    const crops = [0x6a2a10, 0x8a3a12, 0x4a2a14, 0x7a1a14];
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        if (Math.hypot(x, z) > 3.6 || (Math.abs(x) < 1.5 && Math.abs(z) < 1.5)) {
          continue;
        }
        const plot = new Mesh(
          new BoxGeometry(1.3, 0.12, 1.3),
          new MeshStandardMaterial({ color: crops[Math.floor(random() * crops.length)], roughness: 1, flatShading: true }),
        );
        plot.position.set(x * 1.45, 0.8, z * 1.45);
        this.root.add(plot);
      }
    }
    const wall = materials.stone(0x5a4a3e);
    const roof = materials.stone(0x6a1a12);
    for (let i = 0; i < 6; i++) {
      const house = makeHouse(0.7 + random() * 0.3, wall, roof);
      const a = (i / 6) * Math.PI * 2 + 0.3;
      house.position.set(Math.cos(a) * 1.1, 0.75, Math.sin(a) * 1.1);
      house.rotation.y = random() * Math.PI;
      this.root.add(house);
    }
    const mill = new Group();
    const tower = new Mesh(new CylinderGeometry(0.35, 0.55, 3, 8), wall);
    tower.position.y = 1.5;
    const hub = new Group();
    hub.position.set(0, 2.8, 0.55);
    for (let i = 0; i < 4; i++) {
      const blade = new Mesh(new BoxGeometry(0.22, 2.2, 0.04), materials.stone(0x8a6a4a));
      blade.position.y = 1.1;
      const arm = new Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(blade);
      hub.add(arm);
    }
    mill.add(tower, hub);
    mill.position.set(4.2, 0.75, -2.5);
    this.root.add(mill);
    this.spinners.push(hub);
    const volcano = new Mesh(new ConeGeometry(2, 2.6, 9), materials.stone(0x2a1a16));
    volcano.position.set(-4, 2, 3);
    const crater = new Mesh(new CylinderGeometry(0.5, 0.5, 0.1, 9), materials.glow(0xff5a1a, 4));
    crater.position.set(-4, 3.3, 3);
    this.root.add(volcano, crater);
    this.emitters.push({ at: new Vector3(-4, 3.4, 3), kind: 'rise' });
    const glow = new PointLight(0xff5a1a, 20, 12, 1.5);
    glow.position.set(-4, 4, 3);
    this.root.add(glow);
  }

  private buildIsles(): void {
    const wall = materials.stone(0x4a4448);
    const roof = materials.stone(0x2a3a4a);
    const chain = new MeshStandardMaterial({ color: 0x6a6a72, metalness: 0.85, roughness: 0.4 });
    const tower = makeTower(4, 0.7, wall, roof, materials.glow(0x9fdcff, 2.5));
    tower.position.set(0, 0.75, 0);
    this.root.add(tower);
    for (let i = 0; i < 4; i++) {
      const pivot = new Object3D();
      pivot.rotation.y = (i / 4) * Math.PI * 2;
      const islet = makeIsland(1.6 + (i % 2) * 0.6, 100 + i * 7, { rock: 0x2a2a30, top: 0x2d3b34 });
      islet.position.set(11 + (i % 2) * 2, (i % 3) * 1.5 - 1, 0);
      pivot.add(islet);
      for (let k = 1; k < 9; k++) {
        const link = new Mesh(new TorusGeometry(0.16, 0.05, 6, 10), chain);
        link.position.set(5.8 + k * 0.62, islet.position.y * (k / 9) + 0.5, 0);
        link.rotation.set(0, k % 2 ? Math.PI / 2 : 0, Math.PI / 2);
        pivot.add(link);
      }
      this.root.add(pivot);
      this.satellites.push({ pivot, speed: 0.05 + i * 0.01 });
    }
    for (const a of [0.4, 2.2, 4.1]) {
      this.emitters.push({ at: new Vector3(Math.cos(a) * 6.6, 0.5, Math.sin(a) * 6.6), kind: 'fall' });
    }
  }

  private buildMarket(): void {
    const random = rng(5);
    const awnings = [0x8b0a12, 0xb8732a, 0x2a4a6a, 0x5a1a4a, 0xa0501a];
    const post = materials.stone(0x3a2a20);
    for (let i = 0; i < 9; i++) {
      const stall = new Group();
      const counter = new Mesh(new BoxGeometry(1.2, 0.5, 0.7), post);
      counter.position.y = 0.25;
      const cloth = new Mesh(
        new ConeGeometry(1.0, 0.6, 4),
        new MeshStandardMaterial({ color: awnings[i % awnings.length], roughness: 0.8, flatShading: true }),
      );
      cloth.position.y = 1.45;
      cloth.rotation.y = Math.PI / 4;
      const pole = new Mesh(new CylinderGeometry(0.04, 0.04, 1.2, 5), post);
      pole.position.y = 0.6;
      stall.add(counter, cloth, pole);
      const a = (i / 9) * Math.PI * 2;
      const r = 3.6 + random() * 1.4;
      stall.position.set(Math.cos(a) * r, 0.75, Math.sin(a) * r);
      stall.lookAt(0, 0.75, 0);
      this.root.add(stall);
    }
    const pit = new Mesh(new CylinderGeometry(1, 1.2, 0.4, 12), materials.stone(0x2a2020));
    pit.position.y = 0.95;
    const coals = new Mesh(new CylinderGeometry(0.85, 0.85, 0.1, 12), materials.glow(0xff6a1a, 4));
    coals.position.y = 1.18;
    this.root.add(pit, coals);
    this.emitters.push({ at: new Vector3(0, 1.3, 0), kind: 'rise' });
    const lanternMat = materials.glow(0xffb040, 4);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const lantern = new Mesh(new SphereGeometry(0.18, 10, 8), lanternMat);
      lantern.position.set(Math.cos(a) * 2.2, 2.6, Math.sin(a) * 2.2);
      const light = new PointLight(0xffa040, 6, 9, 1.6);
      light.position.copy(lantern.position);
      this.root.add(lantern, light);
      this.lanterns.push(light);
    }
  }
}
