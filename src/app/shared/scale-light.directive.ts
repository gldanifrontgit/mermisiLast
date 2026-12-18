import { Directive, ElementRef, inject } from '@angular/core';

@Directive({
  selector: '[appScaleLight]',
  host: {
    class: 'scale-panel',
    '(pointermove)': 'track($event)',
    '(pointerenter)': 'track($event)',
    '(pointerleave)': 'release()',
    '(focusin)': 'focus()',
    '(focusout)': 'release()',
  },
})
export class ScaleLightDirective {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private frame = 0;

  track(event: PointerEvent): void {
    const x = event.clientX;
    const y = event.clientY;
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      const host = this.el.nativeElement;
      const rect = host.getBoundingClientRect();
      host.style.setProperty('--mx', `${x - rect.left}px`);
      host.style.setProperty('--my', `${y - rect.top}px`);
      host.style.setProperty('--lit', '1');
    });
  }

  focus(): void {
    const host = this.el.nativeElement;
    if (host.style.getPropertyValue('--lit') !== '1') {
      host.style.setProperty('--mx', '50%');
      host.style.setProperty('--my', '30%');
      host.style.setProperty('--lit', '0.75');
    }
  }

  release(): void {
    cancelAnimationFrame(this.frame);
    const host = this.el.nativeElement;
    if (host.contains(document.activeElement) && document.activeElement !== document.body) {
      host.style.setProperty('--lit', '0.6');
      return;
    }
    host.style.setProperty('--lit', '0');
  }
}
