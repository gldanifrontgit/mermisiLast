import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { GfxContext, GfxSettingsService } from '../core/gfx/gfx-settings.service';
import { Stage, mountStage } from '../core/gfx/stage';

export type StageFactory<T extends Stage = Stage> = (host: HTMLElement, gfx: GfxContext) => T;

@Component({
  selector: 'app-stage-host',
  template: `
    <div class="stage-host" #host></div>
    @if (failed()) {
      <div class="stage-fallback" role="img" [attr.aria-label]="fallbackLabel()"></div>
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
    }
  `,
})
export class StageHost {
  readonly factory = input.required<StageFactory>();
  readonly fallbackLabel = input('ვიზუალური ეფექტი მიუწვდომელია');
  readonly ready = output<Stage>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly gfx = inject(GfxSettingsService);
  protected readonly failed = signal(false);

  constructor() {
    let stage: Stage | null = null;
    let visibility: IntersectionObserver | null = null;
    afterNextRender(() => {
      const element = this.host().nativeElement;
      stage = mountStage(
        () => this.factory()(element, this.gfx.context),
        () => this.failed.set(true),
      );
      if (!stage) {
        return;
      }
      stage.onContextLost = () => this.failed.set(true);
      stage.onContextRestored = () => this.failed.set(false);
      const active = stage;
      visibility = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? active.start() : active.stop()),
        { threshold: 0 },
      );
      visibility.observe(element);
      this.ready.emit(stage);
    });
    inject(DestroyRef).onDestroy(() => {
      visibility?.disconnect();
      stage?.dispose();
    });
  }
}
