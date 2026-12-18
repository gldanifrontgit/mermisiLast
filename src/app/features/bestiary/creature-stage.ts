import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  Quaternion,
  Texture,
  TorusGeometry,
  Vector3,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { applyDaylight } from '../../core/gfx/daylight';
import { Dragon } from '../../core/gfx/dragon';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { StrikeBolt } from '../../core/gfx/lightning';
import { PK, ParticleField, ParticleKind } from '../../core/gfx/particles';
import { createScaleTextures } from '../../core/gfx/scale-maps';
import { Stage } from '../../core/gfx/stage';
import { Creature } from '../../shared/data/creatures';
import { Element } from '../../shared/data/realms';

const ELEMENT_COLOR: Record<Element, number> = {
  fire: 0xff6a1a,
  storm: 0x3fd8ff,
  frost: 0x9fdcff,
  void: 0x9a5cff,
  stone: 0xd4a640,
  wind: 0xb9e6d3,
};

export class CreatureStage extends Stage {
  private readonly controls: OrbitControls;
  private readonly textures: { map: Texture; normalMap: Texture };
  private readonly additive = new ParticleField(1600, { additive: true, perspective: true });
  private readonly smoke = new ParticleField(300, { additive: false, perspective: true });
  private readonly bolt = new StrikeBolt(0x6fe4ff);
  private readonly rimLight = new PointLight(0xffffff, 30, 30, 1.4);
  private readonly breathLight = new PointLight(0xff6a1a, 0, 18, 1.6);
  private readonly runeRing: Mesh<TorusGeometry, MeshStandardMaterial>;
  private readonly fog = new FogExp2(0x0a0608, 0.035);
  private readonly hemisphere = new HemisphereLight(0x6a3a44, 0x0a0405, 1);
  private readonly key = new DirectionalLight(0xffb090, 2.4);
  private readonly pedestal = new Mesh(
    new CylinderGeometry(2.2, 2.6, 0.6, 32),
    new MeshStandardMaterial({ color: 0x2a2224, roughness: 0.85, metalness: 0.1 }),
  );
  private dragon: Dragon | null = null;
  private element: Element = 'fire';
  private breathTime = 0;
  private boltTimer = 0;
  private readonly tmp = new Vector3();
  private readonly forward = new Vector3();
  private readonly quat = new Quaternion();

  constructor(host: HTMLElement, gfx: GfxContext) {
    super(host, gfx, { fov: 38, far: 200 });
    this.scene.fog = this.fog;
    this.camera.position.set(7, 3, 9);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 16;
    this.controls.target.set(0, 1.4, 0);
    this.controls.maxPolarAngle = Math.PI * 0.55;
    this.controls.autoRotateSpeed = 0.8;

    this.key.position.set(5, 8, 6);
    this.rimLight.position.set(-5, 3, -4);
    this.scene.add(this.hemisphere, this.key, this.rimLight, this.breathLight);

    this.pedestal.position.y = -0.3;
    this.runeRing = new Mesh(
      new TorusGeometry(2.25, 0.035, 8, 96),
      new MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff6a1a, emissiveIntensity: 2.5 }),
    );
    this.runeRing.rotation.x = Math.PI / 2;
    this.runeRing.position.y = 0.02;
    this.scene.add(this.pedestal, this.runeRing);

    this.textures = createScaleTextures(3, 3);
    this.scene.add(this.smoke.points, this.additive.points, this.bolt.group);
  }

  setCreature(creature: Creature, known: boolean): void {
    this.dragon?.dispose();
    this.element = creature.element;
    this.breathTime = 0;
    this.dragon = new Dragon(creature.spec, this.textures.normalMap);
    this.dragon.root.position.set(0, 1.9, 0);
    this.dragon.root.rotation.y = -0.4;
    this.dragon.flapSpeed = 0.55;
    this.dragon.flapAmplitude = creature.spec.wings ? 0.8 : 0.3;
    this.dragon.setSilhouette(!known);
    this.scene.add(this.dragon.root);
    const color = known ? ELEMENT_COLOR[creature.element] : 0x3a3036;
    this.rimLight.color.setHex(color);
    this.runeRing.material.color.setHex(color);
    this.runeRing.material.emissive.setHex(color);
    this.breathLight.color.setHex(ELEMENT_COLOR[creature.element]);
    this.additive.clear();
    this.smoke.clear();
  }

  breathe(): void {
    this.breathTime = this.gfx.reducedMotion() ? 0.6 : 2.2;
  }

  protected override onResize(width: number, height: number): void {
    const fov = (38 * Math.PI) / 180;
    const scale = (this.appliedPixelRatio * height) / (2 * Math.tan(fov / 2));
    this.additive.setScale(scale);
    this.smoke.setScale(scale);
    this.controls.minDistance = width / height < 0.9 ? 9 : 6;
  }

  protected override update(dt: number, time: number): void {
    const reduced = this.gfx.reducedMotion();
    this.controls.autoRotate = !reduced && this.breathTime <= 0;
    this.controls.update(dt);
    this.runeRing.material.emissiveIntensity = 1.8 + Math.sin(time * 2) * 0.7;

    const dragon = this.dragon;
    if (dragon) {
      dragon.root.position.y = 1.9 + Math.sin(time * 1.2) * (reduced ? 0.02 : 0.12);
      dragon.breathing = this.breathTime > 0;
      dragon.update(reduced ? dt * 0.3 : dt, reduced ? time * 0.3 : time);
      if (this.breathTime > 0) {
        this.breathTime -= dt;
        this.emitBreath(dragon, dt, reduced);
      }
    }
    this.breathLight.intensity += ((this.breathTime > 0 ? 40 : 0) - this.breathLight.intensity) * Math.min(1, dt * 8);
    this.bolt.update(dt);
    this.additive.update(dt, time);
    this.smoke.update(dt, time);
  }

  protected override applyTheme(light: boolean): void {
    this.scene.background = light ? new Color(0xf5e4da) : null;
    this.fog.color.set(light ? 0xf5e4da : 0x0a0608);
    this.fog.density = light ? 0.012 : 0.035;
    this.hemisphere.color.set(light ? 0xfff3ea : 0x6a3a44);
    this.hemisphere.groundColor.set(light ? 0xb98774 : 0x0a0405);
    this.hemisphere.intensity = light ? 2.6 : 1;
    this.key.color.set(light ? 0xffe0c8 : 0xffb090);
    this.key.intensity = light ? 3.2 : 2.4;
    this.additive.setLight(light);
    this.smoke.setLight(light);
    this.bolt.setLight(light);
    applyDaylight(this.pedestal, light);
  }

  protected override onDispose(): void {
    this.dragon?.dispose();
    this.controls.dispose();
    this.additive.dispose();
    this.smoke.dispose();
    this.bolt.dispose();
    this.textures.map.dispose();
    this.textures.normalMap.dispose();
  }

  private emitBreath(dragon: Dragon, dt: number, reduced: boolean): void {
    const mouth = dragon.mouthWorld(this.tmp.set(0, 0, 0));
    this.forward.set(1, 0, 0).applyQuaternion(dragon.mouth.getWorldQuaternion(this.quat));
    this.breathLight.position.copy(mouth).addScaledVector(this.forward, 1.5);

    if (this.element === 'storm' && !reduced) {
      this.boltTimer -= dt;
      if (this.boltTimer <= 0) {
        this.boltTimer = 0.18;
        const end = mouth.clone().addScaledVector(this.forward, 6 + Math.random() * 2);
        end.y -= 1 + Math.random();
        this.bolt.strike(mouth.clone(), end, 0.03, 0.16);
      }
    }

    const kind: ParticleKind = {
      fire: PK.Fire,
      storm: PK.Spark,
      frost: PK.Frost,
      void: PK.Void,
      stone: PK.Ember,
      wind: PK.Frost,
    }[this.element];
    const rate = reduced ? 60 : 380;
    const count = Math.floor(rate * dt + Math.random());
    for (let i = 0; i < count; i++) {
      const spread = 0.28;
      const vx = this.forward.x + (Math.random() - 0.5) * spread;
      const vy = this.forward.y + (Math.random() - 0.5) * spread;
      const vz = this.forward.z + (Math.random() - 0.5) * spread;
      const speed = 5 + Math.random() * 3;
      this.additive.spawn({
        kind,
        x: mouth.x,
        y: mouth.y,
        z: mouth.z,
        vx: vx * speed,
        vy: vy * speed,
        vz: vz * speed,
        life: 0.6 + Math.random() * 0.4,
        size: 0.18,
        endSize: kind === PK.Fire ? 1.4 : 0.7,
        drag: 1.2,
        gravity: kind === PK.Fire ? 1.2 : kind === PK.Ember ? -6 : 0,
      });
    }
    if (this.element === 'stone' || this.element === 'fire') {
      if (Math.random() < dt * 12) {
        this.smoke.spawn({
          kind: PK.Smoke,
          x: mouth.x + this.forward.x * 3,
          y: mouth.y + this.forward.y * 3,
          z: mouth.z + this.forward.z * 3,
          vy: 0.8,
          life: 1.6,
          size: 0.6,
          endSize: 2.2,
        });
      }
    }
  }
}
