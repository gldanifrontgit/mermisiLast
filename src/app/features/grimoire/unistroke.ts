import { Point } from '../../shared/data/spells';

const SAMPLES = 64;
const SQUARE = 250;
const HALF_DIAGONAL = 0.5 * Math.sqrt(2 * SQUARE * SQUARE);
const ANGLE_RANGE = (45 * Math.PI) / 180;
const ANGLE_PRECISION = (2 * Math.PI) / 180;
const PHI = 0.5 * (-1 + Math.sqrt(5));

interface Template {
  id: string;
  points: Point[];
}

export interface Recognition {
  id: string;
  score: number;
}

function pathLength(points: Point[]): number {
  let d = 0;
  for (let i = 1; i < points.length; i++) {
    d += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return d;
}

function resample(input: Point[], n: number): Point[] {
  const points = input.map((p) => ({ ...p }));
  const interval = pathLength(points) / (n - 1);
  let acc = 0;
  const out: Point[] = [{ ...points[0] }];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const d = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    if (acc + d >= interval && d > 0) {
      const t = (interval - acc) / d;
      const q = { x: prev.x + t * (cur.x - prev.x), y: prev.y + t * (cur.y - prev.y) };
      out.push(q);
      points.splice(i, 0, q);
      acc = 0;
    } else {
      acc += d;
    }
  }
  while (out.length < n) {
    out.push({ ...points[points.length - 1] });
  }
  return out.slice(0, n);
}

function centroid(points: Point[]): Point {
  const c = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: c.x / points.length, y: c.y / points.length };
}

function rotateBy(points: Point[], angle: number): Point[] {
  const c = centroid(points);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return points.map((p) => ({
    x: (p.x - c.x) * cos - (p.y - c.y) * sin + c.x,
    y: (p.x - c.x) * sin + (p.y - c.y) * cos + c.y,
  }));
}

function scaleTo(points: Point[], size: number): Point[] {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs) || 1;
  const h = Math.max(...ys) - Math.min(...ys) || 1;
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return points.map((p) => ({ x: ((p.x - minX) * size) / w, y: ((p.y - minY) * size) / h }));
}

function translateToOrigin(points: Point[]): Point[] {
  const c = centroid(points);
  return points.map((p) => ({ x: p.x - c.x, y: p.y - c.y }));
}

function normalize(points: Point[]): Point[] {
  let p = resample(points, SAMPLES);
  const c = centroid(p);
  const angle = Math.atan2(c.y - p[0].y, c.x - p[0].x);
  p = rotateBy(p, -angle);
  p = scaleTo(p, SQUARE);
  return translateToOrigin(p);
}

function pathDistance(a: Point[], b: Point[]): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) {
    d += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  }
  return d / a.length;
}

function distanceAtAngle(points: Point[], template: Point[], angle: number): number {
  return pathDistance(rotateBy(points, angle), template);
}

function distanceAtBestAngle(points: Point[], template: Point[]): number {
  let a = -ANGLE_RANGE;
  let b = ANGLE_RANGE;
  let x1 = PHI * a + (1 - PHI) * b;
  let f1 = distanceAtAngle(points, template, x1);
  let x2 = (1 - PHI) * a + PHI * b;
  let f2 = distanceAtAngle(points, template, x2);
  while (Math.abs(b - a) > ANGLE_PRECISION) {
    if (f1 < f2) {
      b = x2;
      x2 = x1;
      f2 = f1;
      x1 = PHI * a + (1 - PHI) * b;
      f1 = distanceAtAngle(points, template, x1);
    } else {
      a = x1;
      x1 = x2;
      f1 = f2;
      x2 = (1 - PHI) * a + PHI * b;
      f2 = distanceAtAngle(points, template, x2);
    }
  }
  return Math.min(f1, f2);
}

function variants(points: Point[], closed: boolean): Point[][] {
  const result: Point[][] = [points, [...points].reverse()];
  if (closed) {
    const ring = points.slice(0, -1);
    const steps = 4;
    for (let k = 1; k < steps; k++) {
      const shift = Math.round((ring.length * k) / steps);
      const rotated = [...ring.slice(shift), ...ring.slice(0, shift)];
      rotated.push(rotated[0]);
      result.push(rotated, [...rotated].reverse());
    }
  }
  return result;
}

function densify(points: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      out.push({
        x: points[i].x + (points[i + 1].x - points[i].x) * t,
        y: points[i].y + (points[i + 1].y - points[i].y) * t,
      });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export class UnistrokeRecognizer {
  private readonly templates: Template[] = [];

  add(id: string, glyph: Point[], closed: boolean): void {
    for (const v of variants(densify(glyph), closed)) {
      this.templates.push({ id, points: normalize(v) });
    }
  }

  recognize(stroke: Point[], allowed?: string[]): Recognition | null {
    if (stroke.length < 8 || pathLength(stroke) < 40) {
      return null;
    }
    const candidate = normalize(stroke);
    let best: Recognition | null = null;
    for (const t of this.templates) {
      if (allowed && !allowed.includes(t.id)) {
        continue;
      }
      const d = distanceAtBestAngle(candidate, t.points);
      const score = 1 - d / HALF_DIAGONAL;
      if (!best || score > best.score) {
        best = { id: t.id, score };
      }
    }
    return best;
  }
}
