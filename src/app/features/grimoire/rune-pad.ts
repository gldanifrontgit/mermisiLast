import { Component, DestroyRef, ElementRef, afterNextRender, effect, inject, input, output, viewChild } from '@angular/core';
import { Point } from '../../shared/data/spells';

export interface StrokeEvent {
  points: Point[];
  clientX: number;
  clientY: number;
}

@Component({
  selector: 'app-rune-pad',
  template: `
    <canvas
      #canvas
      (pointerdown)="down($event)"
      (pointermove)="move($event)"
      (pointerup)="up($event)"
      (pointercancel)="cancel()"
      role="img"
      [attr.aria-label]="label()"
    ></canvas>
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
      aspect-ratio: 1;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
      touch-action: none;
      cursor: crosshair;
      border-radius: 50%;
    }
  `,
})
export class RunePad {
  readonly guide = input<Point[]>([]);
  readonly color = input('#7fe6ff');
  readonly disabled = input(false);
  readonly label = input('რუნის დასახატი არე');
  readonly stroke = output<StrokeEvent>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private points: Point[] = [];
  private drawing = false;
  private fade = 0;
  private frame = 0;
  private ctx: CanvasRenderingContext2D | null = null;
  private size = 300;
  private dpr = 1;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      this.ctx = canvas.getContext('2d');
      const observer = new ResizeObserver(() => this.resize());
      observer.observe(canvas);
      this.resize();
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => cancelAnimationFrame(this.frame));
    effect(() => {
      this.guide();
      this.color();
      this.points = [];
      this.paint();
    });
  }

  clear(): void {
    this.points = [];
    this.paint();
  }

  protected down(event: PointerEvent): void {
    if (this.disabled()) {
      return;
    }
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.drawing = true;
    this.fade = 0;
    cancelAnimationFrame(this.frame);
    this.points = [this.local(event)];
    this.paint();
  }

  protected move(event: PointerEvent): void {
    if (!this.drawing) {
      return;
    }
    const coalesced = event.getCoalescedEvents?.() ?? [];
    for (const e of coalesced.length ? coalesced : [event]) {
      this.points.push(this.local(e));
    }
    this.paint();
  }

  protected up(event: PointerEvent): void {
    if (!this.drawing) {
      return;
    }
    this.drawing = false;
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    this.stroke.emit({
      points: this.points.map((p) => ({ ...p })),
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    });
    this.fadeOut();
  }

  protected cancel(): void {
    this.drawing = false;
    this.clear();
  }

  private fadeOut(): void {
    const start = performance.now();
    const step = (now: number) => {
      this.fade = Math.min(1, (now - start) / 900);
      this.paint();
      if (this.fade < 1) {
        this.frame = requestAnimationFrame(step);
      } else {
        this.points = [];
        this.fade = 0;
        this.paint();
      }
    };
    this.frame = requestAnimationFrame(step);
  }

  private local(event: PointerEvent): Point {
    const rect = this.canvas().nativeElement.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * this.size, y: ((event.clientY - rect.top) / rect.height) * this.size };
  }

  private resize(): void {
    const canvas = this.canvas().nativeElement;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.size = canvas.clientWidth || 300;
    canvas.width = Math.round(this.size * this.dpr);
    canvas.height = Math.round(this.size * this.dpr);
    this.paint();
  }

  private paint(): void {
    const ctx = this.ctx;
    if (!ctx) {
      return;
    }
    const s = this.size;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, s, s);

    const guide = this.guide();
    if (guide.length > 1) {
      ctx.save();
      ctx.setLineDash([6, 10]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(232, 160, 106, 0.28)';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      guide.forEach((p, i) => {
        const x = s / 2 + p.x * s * 0.3;
        const y = s / 2 + p.y * s * 0.3;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      const first = guide[0];
      ctx.fillStyle = 'rgba(232, 160, 106, 0.55)';
      ctx.beginPath();
      ctx.arc(s / 2 + first.x * s * 0.3, s / 2 + first.y * s * 0.3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.points.length > 1) {
      ctx.save();
      ctx.globalAlpha = 1 - this.fade;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = this.color();
      ctx.shadowBlur = 18;
      ctx.strokeStyle = this.color();
      ctx.lineWidth = 6;
      this.trace(ctx);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      this.trace(ctx);
      ctx.restore();
    }
  }

  private trace(ctx: CanvasRenderingContext2D): void {
    ctx.beginPath();
    this.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
}
