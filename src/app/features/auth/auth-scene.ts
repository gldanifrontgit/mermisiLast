import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { GfxSettingsService } from '../../core/gfx/gfx-settings.service';
import { mountStage } from '../../core/gfx/stage';
import { AuthStage } from './auth-stage';
import { DragonFireService } from './dragon-fire.service';

@Component({
  selector: 'app-auth-scene',
  template: `
    <div class="stage-host" #host aria-hidden="true"></div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 1;
      pointer-events: none;
    }
  `,
})
export class AuthScene {
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly fire = inject(DragonFireService);
  private readonly gfx = inject(GfxSettingsService);
  protected readonly failed = signal(false);

  constructor() {
    let stage: AuthStage | null = null;
    afterNextRender(() => {
      stage = mountStage(
        () => new AuthStage(this.host().nativeElement, this.gfx.context),
        () => {
          this.failed.set(true);
          this.fire.webgl.set(false);
        },
      );
      if (stage) {
        stage.onContextLost = () => {
          this.failed.set(true);
          this.fire.webgl.set(false);
        };
        stage.onContextRestored = () => {
          this.failed.set(false);
          this.fire.webgl.set(true);
        };
        this.fire.attach(stage);
        stage.start();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      if (stage) {
        this.fire.detach(stage);
        stage.dispose();
      }
    });
  }
}
