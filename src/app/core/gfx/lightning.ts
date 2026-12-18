import {
  AdditiveBlending,
  DoubleSide,
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
} from 'three';

export function boltPath(from: Vector3, to: Vector3, displacement: number, depth = 5): Vector3[] {
  let points = [from.clone(), to.clone()];
  let offset = displacement;
  for (let level = 0; level < depth; level++) {
    const next: Vector3[] = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const shift = (Math.random() * 2 - 1) * offset;
      mid.x += (-dy / len) * shift;
      mid.y += (dx / len) * shift;
      mid.z += (Math.random() * 2 - 1) * offset * 0.5;
      next.push(mid, b);
    }
    points = next;
    offset *= 0.55;
  }
  return points;
}

const ribbonVertex = `
  attribute float aSide;
  attribute float aAlong;
  varying float vSide;
  varying float vAlong;
  void main() {
    vSide = aSide;
    vAlong = aAlong;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ribbonFragment = `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uLight;
  varying float vSide;
  varying float vAlong;
  void main() {
    float d = abs(vSide);
    float core = smoothstep(0.32, 0.0, d);
    float glow = pow(1.0 - d, 2.2) * 0.55;
    float fade = smoothstep(0.0, 0.06, vAlong) * smoothstep(1.0, 0.9, vAlong);
    vec3 base = mix(uColor, pow(uColor, vec3(2.4)) * 0.85, uLight);
    vec3 col = mix(base, vec3(1.0), core * mix(0.85, 0.35, uLight));
    gl_FragColor = vec4(col, (core + glow) * uOpacity * fade);
  }
`;

export class Ribbon {
  readonly mesh: Mesh;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly positions: Float32Array;

  constructor(
    private readonly maxPoints: number,
    color: Color | number,
  ) {
    this.positions = new Float32Array(maxPoints * 2 * 3);
    const side = new Float32Array(maxPoints * 2);
    const along = new Float32Array(maxPoints * 2);
    const index: number[] = [];
    for (let i = 0; i < maxPoints; i++) {
      side[i * 2] = -1;
      side[i * 2 + 1] = 1;
      if (i < maxPoints - 1) {
        const a = i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    this.geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('aSide', new BufferAttribute(side, 1));
    this.geometry.setAttribute('aAlong', new BufferAttribute(along, 1));
    this.geometry.setIndex(index);
    this.geometry.setDrawRange(0, 0);

    this.material = new ShaderMaterial({
      vertexShader: ribbonVertex,
      fragmentShader: ribbonFragment,
      uniforms: {
        uColor: { value: new Color(color) },
        uOpacity: { value: 1 },
        uLight: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
  }

  set opacity(value: number) {
    this.material.uniforms['uOpacity'].value = value;
    this.mesh.visible = value > 0.001;
  }

  get opacity(): number {
    return this.material.uniforms['uOpacity'].value;
  }

  setColor(color: Color | number): void {
    (this.material.uniforms['uColor'].value as Color).set(color);
  }

  setLight(light: boolean): void {
    this.material.uniforms['uLight'].value = light ? 1 : 0;
    this.material.blending = light ? NormalBlending : AdditiveBlending;
  }

  setPath(points: Vector3[], width: number, taper = true): void {
    const count = Math.min(points.length, this.maxPoints);
    if (count < 2) {
      this.geometry.setDrawRange(0, 0);
      return;
    }
    const along = this.geometry.attributes['aAlong'].array as Float32Array;
    for (let i = 0; i < count; i++) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(count - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const k = i / (count - 1);
      const w = (taper ? width * (1 - 0.7 * k) : width) * 0.5;
      const p = points[i];
      const o = i * 6;
      this.positions[o] = p.x - nx * w;
      this.positions[o + 1] = p.y - ny * w;
      this.positions[o + 2] = p.z;
      this.positions[o + 3] = p.x + nx * w;
      this.positions[o + 4] = p.y + ny * w;
      this.positions[o + 5] = p.z;
      along[i * 2] = k;
      along[i * 2 + 1] = k;
    }
    this.geometry.attributes['position'].needsUpdate = true;
    this.geometry.attributes['aAlong'].needsUpdate = true;
    this.geometry.setDrawRange(0, (count - 1) * 6);
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export class StrikeBolt {
  readonly group = new Group();
  private core: Mesh | null = null;
  private glow: Mesh | null = null;
  private readonly coreMaterial: MeshBasicMaterial;
  private readonly glowMaterial: MeshBasicMaterial;
  private life = 0;
  private duration = 0.25;

  constructor(private readonly color: Color | number = 0x7fe6ff) {
    this.coreMaterial = new MeshBasicMaterial({
      color: 0xf2fdff,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.glowMaterial = new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.35,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.group.visible = false;
  }

  setLight(light: boolean): void {
    this.coreMaterial.color.set(light ? 0x1d7fa6 : 0xf2fdff);
    this.glowMaterial.color.set(light ? 0x3aa9d0 : this.color);
    for (const material of [this.coreMaterial, this.glowMaterial]) {
      material.blending = light ? NormalBlending : AdditiveBlending;
    }
  }

  get active(): boolean {
    return this.group.visible;
  }

  strike(from: Vector3, to: Vector3, radius: number, duration = 0.28): void {
    this.clearMeshes();
    const points = boltPath(from, to, from.distanceTo(to) * 0.18, 4);
    const curve = new CatmullRomCurve3(points, false, 'catmullrom', 0.1);
    const segments = points.length * 2;
    this.core = new Mesh(new TubeGeometry(curve, segments, radius, 5, false), this.coreMaterial);
    this.glow = new Mesh(new TubeGeometry(curve, segments, radius * 4, 6, false), this.glowMaterial);
    this.group.add(this.glow, this.core);
    this.group.visible = true;
    this.life = 0;
    this.duration = duration;
  }

  update(dt: number): number {
    if (!this.group.visible) {
      return 0;
    }
    this.life += dt;
    const t = this.life / this.duration;
    if (t >= 1) {
      this.group.visible = false;
      this.clearMeshes();
      return 0;
    }
    const flicker = 0.55 + 0.45 * Math.sin(this.life * 90);
    const intensity = (1 - t) * flicker;
    this.coreMaterial.opacity = intensity;
    this.glowMaterial.opacity = 0.35 * intensity;
    return intensity;
  }

  dispose(): void {
    this.clearMeshes();
    this.coreMaterial.dispose();
    this.glowMaterial.dispose();
  }

  private clearMeshes(): void {
    for (const mesh of [this.core, this.glow]) {
      if (mesh) {
        mesh.geometry.dispose();
        this.group.remove(mesh);
      }
    }
    this.core = null;
    this.glow = null;
  }
}
