import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';

export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function jitter(geometry: BufferGeometry, amount: number, random: () => number, keepTop = false): void {
  const pos = geometry.attributes['position'];
  const cache = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${x.toFixed(3)}|${y.toFixed(3)}|${z.toFixed(3)}`;
    let offset = cache.get(key);
    if (!offset) {
      offset = [(random() - 0.5) * amount, keepTop && y > 0 ? 0 : (random() - 0.5) * amount, (random() - 0.5) * amount];
      cache.set(key, offset);
    }
    pos.setXYZ(i, x + offset[0], y + offset[1], z + offset[2]);
  }
  geometry.computeVertexNormals();
}

export interface IslandPalette {
  rock: number;
  top: number;
}

export const materials = {
  copper: () => new MeshStandardMaterial({ color: 0xb87333, metalness: 0.9, roughness: 0.32 }),
  stone: (color = 0x3a2f30) => new MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.05, flatShading: true }),
  glow: (color: number, intensity = 2.2) =>
    new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 }),
};

export function makeIsland(radius: number, seed: number, palette: IslandPalette): Group {
  const random = rng(seed);
  const group = new Group();
  const rock = new MeshStandardMaterial({ color: palette.rock, roughness: 0.95, flatShading: true });
  const top = new MeshStandardMaterial({ color: palette.top, roughness: 0.85, flatShading: true });

  const cap = new CylinderGeometry(radius, radius * 0.92, radius * 0.22, 14, 1);
  jitter(cap, radius * 0.08, random, true);
  const capMesh = new Mesh(cap, top);

  const under = new ConeGeometry(radius * 0.95, radius * 2.1, 14, 4);
  under.rotateX(Math.PI);
  jitter(under, radius * 0.28, random);
  const underMesh = new Mesh(under, rock);
  underMesh.position.y = -radius * 1.1;

  group.add(underMesh, capMesh);

  const boulders = 3 + Math.floor(random() * 4);
  for (let i = 0; i < boulders; i++) {
    const g = new IcosahedronGeometry(radius * (0.08 + random() * 0.1), 0);
    jitter(g, radius * 0.04, random);
    const m = new Mesh(g, rock);
    const a = random() * Math.PI * 2;
    const r = radius * (0.5 + random() * 0.4);
    m.position.set(Math.cos(a) * r, radius * 0.12, Math.sin(a) * r);
    group.add(m);
  }
  group.userData['surface'] = radius * 0.11;
  return group;
}

export function makeTower(height: number, radius: number, wall: Material, roof: Material, windows?: Material): Group {
  const group = new Group();
  const body = new Mesh(new CylinderGeometry(radius * 0.88, radius, height, 10), wall);
  body.position.y = height / 2;
  const crown = new Mesh(new CylinderGeometry(radius * 1.12, radius * 1.0, height * 0.06, 10), wall);
  crown.position.y = height;
  const spire = new Mesh(new ConeGeometry(radius * 1.15, height * 0.45, 10), roof);
  spire.position.y = height + height * 0.25;
  group.add(body, crown, spire);
  if (windows) {
    const rows = Math.max(1, Math.floor(height / (radius * 1.4)));
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + r * 0.7;
        const w = new Mesh(new CylinderGeometry(radius * 0.09, radius * 0.09, radius * 0.32, 4), windows);
        const y = height * 0.2 + (r / rows) * height * 0.7;
        w.position.set(Math.cos(a) * radius * 0.9, y, Math.sin(a) * radius * 0.9);
        group.add(w);
      }
    }
  }
  group.userData['top'] = height + height * 0.47;
  return group;
}

export function makePipe(points: Vector3[], radius: number, material: Material): Mesh {
  const curve = new CatmullRomCurve3(points);
  return new Mesh(new TubeGeometry(curve, points.length * 10, radius, 8, false), material);
}

export function makeHouse(size: number, wall: Material, roof: Material): Group {
  const group = new Group();
  const base = new Mesh(new CylinderGeometry(size * 0.7, size * 0.7, size, 4), wall);
  base.rotation.y = Math.PI / 4;
  base.position.y = size / 2;
  const top = new Mesh(new ConeGeometry(size * 0.85, size * 0.8, 4), roof);
  top.rotation.y = Math.PI / 4;
  top.position.y = size + size * 0.4;
  group.add(base, top);
  return group;
}

export function tint(color: number, amount: number): Color {
  return new Color(color).multiplyScalar(amount);
}
