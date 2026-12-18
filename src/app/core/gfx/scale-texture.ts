export interface ScaleTiles {
  size: number;
  albedo: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  shadedUrl: string;
  rimUrl: string;
}

const SIZE = 128;
const COLS = 4;
const ROWS = 8;

let cache: ScaleTiles | null = null;

function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function wrap(value: number, size: number): number {
  return ((((value + size / 2) % size) + size) % size) - size / 2;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function makeCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D, ImageData] {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx, ctx.createImageData(SIZE, SIZE)];
}

function generate(): ScaleTiles {
  const sw = SIZE / COLS;
  const step = SIZE / ROWS;
  const radius = sw * 0.64;
  const height = new Float32Array(SIZE * SIZE);
  const scaleId = new Float32Array(SIZE * SIZE);
  const edgeV = new Float32Array(SIZE * SIZE);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let bestDy = -Infinity;
      let bestH = 0;
      let bestId = 0;
      let bestV = 0;
      for (let r = 0; r < ROWS; r++) {
        const cy = r * step + step * 0.5;
        const offset = (r % 2) * (sw / 2);
        for (let c = 0; c < COLS; c++) {
          const cx = c * sw + offset + sw / 2;
          const dx = wrap(x + 0.5 - cx, SIZE);
          const dy = wrap(y + 0.5 - cy, SIZE);
          const d = Math.hypot(dx, dy * 0.92);
          if (d < radius && dy > bestDy) {
            bestDy = dy;
            const u = dx / radius;
            const v = dy / radius;
            const dome = smoothstep(0, 0.32, 1 - d / radius);
            const ridge = 0.22 * Math.max(0, 1 - Math.abs(u) * 3.2) * smoothstep(-0.3, 0.9, v);
            bestH = dome * (0.72 + 0.28 * (1 - Math.max(0, v))) + ridge * dome;
            bestId = hash(r, c);
            bestV = v;
          }
        }
      }
      const i = y * SIZE + x;
      height[i] = bestH;
      scaleId[i] = bestId;
      edgeV[i] = bestV;
    }
  }

  const sample = (x: number, y: number) =>
    height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];

  const [albedo, albedoCtx, albedoData] = makeCanvas();
  const [normal, normalCtx, normalData] = makeCanvas();
  const [shaded, shadedCtx, shadedData] = makeCanvas();
  const [rim, rimCtx, rimData] = makeCanvas();

  const light = normalize3(-0.45, 0.6, 0.66);
  const strength = 3.2;
  const palette = [
    [0.36, 0.05, 0.07],
    [0.3, 0.13, 0.07],
    [0.15, 0.06, 0.07],
    [0.42, 0.09, 0.06],
  ];

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const h = height[i];
      const nx = -(sample(x + 1, y) - sample(x - 1, y)) * strength;
      const ny = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const [px, py, pz] = normalize3(nx, ny, 1);

      const tint = palette[Math.floor(scaleId[i] * palette.length) % palette.length];
      const edge = smoothstep(0.45, 1.0, edgeV[i]);
      const ar = tint[0] + 0.32 * edge;
      const ag = tint[1] + 0.17 * edge;
      const ab = tint[2] + 0.08 * edge;

      const diff = Math.max(0, px * light[0] + py * light[1] + pz * light[2]);
      const hx = light[0];
      const hy = light[1];
      const hz = light[2] + 1;
      const hl = Math.hypot(hx, hy, hz);
      const spec = Math.pow(Math.max(0, (px * hx + py * hy + pz * hz) / hl), 28);
      const gap = 0.25 + 0.75 * smoothstep(0, 0.22, h);

      const o = i * 4;
      albedoData.data[o] = to8(ar);
      albedoData.data[o + 1] = to8(ag);
      albedoData.data[o + 2] = to8(ab);
      albedoData.data[o + 3] = 255;

      normalData.data[o] = to8(px * 0.5 + 0.5);
      normalData.data[o + 1] = to8(py * 0.5 + 0.5);
      normalData.data[o + 2] = to8(pz * 0.5 + 0.5);
      normalData.data[o + 3] = 255;

      shadedData.data[o] = to8((ar * (0.3 + 1.1 * diff) + spec * 0.85) * gap);
      shadedData.data[o + 1] = to8((ag * (0.3 + 1.1 * diff) + spec * 0.55) * gap);
      shadedData.data[o + 2] = to8((ab * (0.3 + 1.1 * diff) + spec * 0.35) * gap);
      shadedData.data[o + 3] = 255;

      const slope = Math.pow(1 - pz, 0.7);
      const rimAlpha = Math.min(1, slope * 2.2 + spec * 0.9) * smoothstep(0.02, 0.2, h);
      rimData.data[o] = to8(0.55 + 0.45 * spec);
      rimData.data[o + 1] = to8(0.88 + 0.12 * spec);
      rimData.data[o + 2] = 255;
      rimData.data[o + 3] = to8(rimAlpha);
    }
  }

  albedoCtx.putImageData(albedoData, 0, 0);
  normalCtx.putImageData(normalData, 0, 0);
  shadedCtx.putImageData(shadedData, 0, 0);
  rimCtx.putImageData(rimData, 0, 0);

  return {
    size: SIZE,
    albedo,
    normal,
    shadedUrl: shaded.toDataURL('image/png'),
    rimUrl: rim.toDataURL('image/png'),
  };
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

function to8(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v * 255)));
}

export function getScaleTiles(): ScaleTiles {
  cache ??= generate();
  return cache;
}

export function applyScaleTheme(): void {
  const tiles = getScaleTiles();
  const root = document.documentElement.style;
  root.setProperty('--scale-shaded', `url("${tiles.shadedUrl}")`);
  root.setProperty('--scale-rim', `url("${tiles.rimUrl}")`);
}
