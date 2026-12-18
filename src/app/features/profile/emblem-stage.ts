import {
  BoxGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  PointLight,
  Shape,
  Texture,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GfxContext } from '../../core/gfx/gfx-settings.service';
import { disposeObject } from '../../core/gfx/dispose';
import { Stage } from '../../core/gfx/stage';
import { EmblemConfig, ShieldShape } from '../../core/state/game-state.service';
import { ENAMELS, METALS, RUNES } from './emblem-data';

function shieldShape(kind: ShieldShape, scale = 1): Shape {
  const s = new Shape();
  const k = scale;
  if (kind === 'round') {
    s.absarc(0, 0, 1.15 * k, 0, Math.PI * 2, false);
    return s;
  }
  if (kind === 'kite') {
    s.moveTo(0, 1.35 * k);
    s.quadraticCurveTo(0.95 * k, 1.2 * k, 0.9 * k, 0.4 * k);
    s.quadraticCurveTo(0.7 * k, -0.6 * k, 0, -1.5 * k);
    s.quadraticCurveTo(-0.7 * k, -0.6 * k, -0.9 * k, 0.4 * k);
    s.quadraticCurveTo(-0.95 * k, 1.2 * k, 0, 1.35 * k);
    return s;
  }
  s.moveTo(-1.05 * k, 1.15 * k);
  s.lineTo(1.05 * k, 1.15 * k);
  s.lineTo(1.05 * k, 0.15 * k);
  s.quadraticCurveTo(1.0 * k, -0.85 * k, 0, -1.35 * k);
  s.quadraticCurveTo(-1.0 * k, -0.85 * k, -1.05 * k, 0.15 * k);
  s.lineTo(-1.05 * k, 1.15 * k);
  return s;
}

export class EmblemStage extends Stage {
  private readonly envTexture: Texture;
  private readonly pivot = new Group();
  private emblem: Group | null = null;
  private runeMaterial: MeshStandardMaterial | null = null;
  private dragging = false;
  private lastX = 0;
  private spin = 0;
  private spinVelocity = 0;

  constructor(host: HTMLElement, gfx: GfxContext, config: EmblemConfig) {
    super(host, gfx, { fov: 32, alpha: true, exposure: 1.1 });
    this.camera.position.set(0, 0, 7.2);
    const pmrem = new PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.55;

    const key = new DirectionalLight(0xff8a60, 2.2);
    key.position.set(3, 4, 5);
    const rim = new PointLight(0x3fd8ff, 18, 20, 1.5);
    rim.position.set(-3, -1, 3);
    this.scene.add(key, rim, this.pivot);

    const canvas = this.renderer.domElement;
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onUp);
    this.setConfig(config);
  }

  setConfig(config: EmblemConfig): void {
    if (this.emblem) {
      this.pivot.remove(this.emblem);
      disposeObject(this.emblem);
    }
    const metalDef = METALS.find((m) => m.id === config.metal) ?? METALS[0];
    const enamelDef = ENAMELS.find((e) => e.id === config.enamel) ?? ENAMELS[0];
    const runeDef = RUNES.find((r) => r.id === config.rune) ?? RUNES[0];

    const metal = new MeshStandardMaterial({
      color: metalDef.color,
      metalness: metalDef.metalness,
      roughness: metalDef.roughness,
    });
    const enamel = new MeshStandardMaterial({ color: enamelDef.color, roughness: 0.28, metalness: 0.15 });
    this.runeMaterial = new MeshStandardMaterial({
      color: metalDef.id === 'obsidian' ? 0xd4a640 : metalDef.color,
      metalness: 1,
      roughness: 0.25,
      emissive: 0x3fd8ff,
      emissiveIntensity: 0.2,
    });

    const group = new Group();
    const rim = new Mesh(
      new ExtrudeGeometry(shieldShape(config.shape), {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.07,
        bevelSegments: 4,
        curveSegments: 32,
      }),
      metal,
    );
    rim.position.z = -0.2;
    const field = new Mesh(
      new ExtrudeGeometry(shieldShape(config.shape, 0.84), {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 3,
        curveSegments: 32,
      }),
      enamel,
    );
    field.position.z = 0.02;
    group.add(rim, field);

    const offsetY = config.shape === 'kite' ? 0.05 : 0;
    for (const [x1, y1, x2, y2] of runeDef.segments) {
      const length = Math.hypot(x2 - x1, y2 - y1);
      const bar = new Mesh(new BoxGeometry(0.11, length + 0.1, 0.1), this.runeMaterial);
      bar.position.set(((x1 + x2) / 2) * 0.9, (-(y1 + y2) / 2) * 0.9 + offsetY, 0.18);
      bar.rotation.z = Math.atan2(x2 - x1, -(y2 - y1)) * -1;
      bar.scale.y = 0.9;
      group.add(bar);
    }
    this.emblem = group;
    this.pivot.add(group);
    if (!this.isRunning) {
      this.renderFrame();
    }
  }

  protected override applyTheme(light: boolean): void {
    this.scene.environmentIntensity = light ? 0.95 : 0.55;
  }

  protected override onResize(width: number, height: number): void {
    const aspect = width / height;
    this.camera.position.z = aspect < 0.8 ? 9 : 7.2;
  }

  protected override update(dt: number, time: number): void {
    const reduced = this.gfx.reducedMotion();
    if (!this.dragging) {
      this.spinVelocity *= Math.max(0, 1 - dt * 2.5);
      this.spin += this.spinVelocity * dt;
      this.spin += (0 - this.spin) * Math.min(1, dt * (Math.abs(this.spinVelocity) < 0.3 ? 1.5 : 0));
    }
    const sway = reduced ? 0 : Math.sin(time * 0.8) * 0.25;
    this.pivot.rotation.y = this.spin + sway;
    this.pivot.rotation.x = reduced ? 0 : Math.sin(time * 0.6) * 0.08;
    this.pivot.position.y = reduced ? 0 : Math.sin(time * 1.1) * 0.05;
    if (this.runeMaterial) {
      this.runeMaterial.emissiveIntensity = 0.2 + (reduced ? 0 : (Math.sin(time * 2) * 0.5 + 0.5) * 0.5);
    }
  }

  protected override onDispose(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.envTexture.dispose();
  }

  private readonly onDown = (event: PointerEvent) => {
    this.dragging = true;
    this.lastX = event.clientX;
  };

  private readonly onMove = (event: PointerEvent) => {
    if (!this.dragging) {
      return;
    }
    const dx = event.clientX - this.lastX;
    this.lastX = event.clientX;
    this.spin += dx * 0.012;
    this.spinVelocity = dx * 0.6;
  };

  private readonly onUp = () => {
    this.dragging = false;
  };
}
