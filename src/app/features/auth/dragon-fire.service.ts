import { Injectable, inject, signal } from '@angular/core';
import { GfxSettingsService } from '../../core/gfx/gfx-settings.service';
import { AuthStage } from './auth-stage';

export type FirePhase = 'idle' | 'breathing' | 'success' | 'failure';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Injectable()
export class DragonFireService {
  private readonly gfx = inject(GfxSettingsService);
  private stage: AuthStage | null = null;
  private frame: DOMRect | null = null;
  private charge = 0;

  readonly phase = signal<FirePhase>('idle');
  readonly webgl = signal(true);

  attach(stage: AuthStage): void {
    this.stage = stage;
    if (this.frame) {
      stage.setFrame(this.frame);
    }
    stage.setCharge(this.charge);
  }

  detach(stage: AuthStage): void {
    if (this.stage === stage) {
      this.stage = null;
    }
  }

  setFrame(rect: DOMRect): void {
    this.frame = rect;
    this.stage?.setFrame(rect);
  }

  setPointer(x: number, y: number, active: boolean): void {
    this.stage?.setPointer(x, y, active);
  }

  setCharge(value: number): void {
    this.charge = value;
    this.stage?.setCharge(value);
  }

  ignite(): Promise<void> {
    this.phase.set('breathing');
    this.stage?.summon();
    return wait(this.gfx.reducedMotion() ? 250 : 1500);
  }

  async succeed(): Promise<void> {
    this.phase.set('success');
    this.stage?.success();
    await wait(this.gfx.reducedMotion() ? 220 : 780);
  }

  async fail(): Promise<void> {
    this.phase.set('failure');
    this.stage?.failure();
    await wait(this.gfx.reducedMotion() ? 200 : 650);
    this.phase.set('idle');
  }
}
