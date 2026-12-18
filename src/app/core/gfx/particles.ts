import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  ShaderMaterial,
} from 'three';

export const PK = {
  Fire: 0,
  Ember: 1,
  Spark: 2,
  Smoke: 3,
  Frost: 4,
  Void: 5,
  Water: 6,
} as const;

export type ParticleKind = (typeof PK)[keyof typeof PK];

export interface SpawnParams {
  kind: ParticleKind;
  x: number;
  y: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  life: number;
  size: number;
  endSize?: number;
  drag?: number;
  gravity?: number;
}

const vertexShader = `
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3 aColor;
  uniform float uScale;
  uniform float uPerspective;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float s = aSize * uScale;
    gl_PointSize = uPerspective > 0.5 ? s / max(-mv.z, 0.001) : s;
  }
`;

const fragmentShader = `
  uniform float uGamma;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(pow(vColor, vec3(uGamma)), a * a * vAlpha);
  }
`;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class ParticleField {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly position: Float32Array;
  private readonly color: Float32Array;
  private readonly alpha: Float32Array;
  private readonly size: Float32Array;
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly size0: Float32Array;
  private readonly size1: Float32Array;
  private readonly kind: Uint8Array;
  private readonly drag: Float32Array;
  private readonly gravity: Float32Array;
  private readonly seed: Float32Array;
  private cursor = 0;
  private alive = 0;
  private light = false;

  constructor(
    private readonly capacity: number,
    private readonly options: { additive: boolean; perspective: boolean },
  ) {
    this.position = new Float32Array(capacity * 3);
    this.color = new Float32Array(capacity * 3);
    this.alpha = new Float32Array(capacity);
    this.size = new Float32Array(capacity);
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity).fill(1);
    this.maxLife = new Float32Array(capacity).fill(1);
    this.size0 = new Float32Array(capacity);
    this.size1 = new Float32Array(capacity);
    this.kind = new Uint8Array(capacity);
    this.drag = new Float32Array(capacity);
    this.gravity = new Float32Array(capacity);
    this.seed = new Float32Array(capacity).map(() => Math.random() * 100);

    this.geometry.setAttribute('position', new BufferAttribute(this.position, 3));
    this.geometry.setAttribute('aColor', new BufferAttribute(this.color, 3));
    this.geometry.setAttribute('aAlpha', new BufferAttribute(this.alpha, 1));
    this.geometry.setAttribute('aSize', new BufferAttribute(this.size, 1));

    this.material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uScale: { value: 1 },
        uPerspective: { value: options.perspective ? 1 : 0 },
        uGamma: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: options.additive ? AdditiveBlending : NormalBlending,
    });

    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  get activeCount(): number {
    return this.alive;
  }

  setScale(scale: number): void {
    this.material.uniforms['uScale'].value = scale;
  }

  /** Added light vanishes on a pale sky, so by day glowing particles are painted on in deeper colours. */
  setLight(light: boolean): void {
    this.light = light;
    if (this.options.additive) {
      this.material.blending = light ? NormalBlending : AdditiveBlending;
      this.material.uniforms['uGamma'].value = light ? 2.2 : 1;
    }
  }

  spawn(p: SpawnParams): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    const o = i * 3;
    this.position[o] = p.x;
    this.position[o + 1] = p.y;
    this.position[o + 2] = p.z ?? 0;
    this.vel[o] = p.vx ?? 0;
    this.vel[o + 1] = p.vy ?? 0;
    this.vel[o + 2] = p.vz ?? 0;
    this.life[i] = 0;
    this.maxLife[i] = Math.max(0.01, p.life);
    this.size0[i] = p.size;
    this.size1[i] = p.endSize ?? p.size;
    this.kind[i] = p.kind;
    this.drag[i] = p.drag ?? 0;
    this.gravity[i] = p.gravity ?? 0;
  }

  clear(): void {
    this.life.fill(1);
    this.maxLife.fill(1);
    this.alpha.fill(0);
    this.size.fill(0);
    this.alive = 0;
    this.markDirty();
  }

  update(dt: number, time: number): void {
    let alive = 0;
    for (let i = 0; i < this.capacity; i++) {
      const max = this.maxLife[i];
      if (this.life[i] >= max) {
        if (this.alpha[i] !== 0) {
          this.alpha[i] = 0;
          this.size[i] = 0;
        }
        continue;
      }
      alive++;
      this.life[i] += dt;
      const t = Math.min(1, this.life[i] / max);
      const o = i * 3;
      const damp = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[o] *= damp;
      this.vel[o + 1] = this.vel[o + 1] * damp + this.gravity[i] * dt;
      this.vel[o + 2] *= damp;
      this.position[o] += this.vel[o] * dt;
      this.position[o + 1] += this.vel[o + 1] * dt;
      this.position[o + 2] += this.vel[o + 2] * dt;
      this.size[i] = lerp(this.size0[i], this.size1[i], t);
      this.paint(i, t, time);
    }
    this.alive = alive;
    this.markDirty();
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }

  private paint(i: number, t: number, time: number): void {
    const o = i * 3;
    const c = this.color;
    let a = 1;
    switch (this.kind[i]) {
      case PK.Fire: {
        if (t < 0.18) {
          const k = t / 0.18;
          c[o] = 1;
          c[o + 1] = lerp(0.95, 0.72, k);
          c[o + 2] = lerp(0.78, 0.25, k);
        } else if (t < 0.55) {
          const k = (t - 0.18) / 0.37;
          c[o] = 1;
          c[o + 1] = lerp(0.72, 0.34, k);
          c[o + 2] = lerp(0.25, 0.05, k);
        } else {
          const k = (t - 0.55) / 0.45;
          c[o] = lerp(1, 0.45, k);
          c[o + 1] = lerp(0.34, 0.04, k);
          c[o + 2] = lerp(0.05, 0.02, k);
        }
        a = Math.pow(1 - t, 1.3) * 0.85;
        break;
      }
      case PK.Ember: {
        const flicker = 0.65 + 0.35 * Math.sin(time * 22 + this.seed[i]);
        c[o] = 1;
        c[o + 1] = lerp(0.62, 0.3, t);
        c[o + 2] = lerp(0.2, 0.05, t);
        a = (1 - t) * flicker;
        break;
      }
      case PK.Spark: {
        c[o] = lerp(0.75, 0.25, t);
        c[o + 1] = lerp(0.95, 0.6, t);
        c[o + 2] = 1;
        a = 1 - t;
        break;
      }
      case PK.Smoke: {
        c[o] = this.light ? 0.5 : 0.075;
        c[o + 1] = this.light ? 0.41 : 0.06;
        c[o + 2] = this.light ? 0.4 : 0.065;
        a = Math.sin(Math.PI * t) * (this.light ? 0.4 : 0.6);
        break;
      }
      case PK.Frost: {
        c[o] = lerp(0.9, 0.35, t);
        c[o + 1] = lerp(0.98, 0.62, t);
        c[o + 2] = 1;
        a = (1 - t) * 0.9;
        break;
      }
      case PK.Void: {
        c[o] = lerp(0.85, 0.32, t);
        c[o + 1] = lerp(0.55, 0.05, t);
        c[o + 2] = lerp(1, 0.55, t);
        a = Math.sin(Math.PI * Math.min(1, t * 1.4)) * 0.9;
        break;
      }
      case PK.Water: {
        c[o] = lerp(0.6, 0.25, t);
        c[o + 1] = lerp(0.85, 0.45, t);
        c[o + 2] = lerp(1, 0.7, t);
        a = (1 - t) * 0.6;
        break;
      }
    }
    this.alpha[i] = a;
  }

  private markDirty(): void {
    const attrs = this.geometry.attributes;
    attrs['position'].needsUpdate = true;
    attrs['aColor'].needsUpdate = true;
    attrs['aAlpha'].needsUpdate = true;
    attrs['aSize'].needsUpdate = true;
  }
}
