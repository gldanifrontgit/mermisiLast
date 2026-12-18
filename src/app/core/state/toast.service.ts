import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  title: string;
  text?: string;
  tone: 'storm' | 'fire' | 'void' | 'neutral';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private counter = 0;
  readonly toasts = signal<Toast[]>([]);

  show(title: string, text?: string, tone: Toast['tone'] = 'neutral', duration = 4200): void {
    const toast: Toast = { id: ++this.counter, title, text, tone };
    this.toasts.update((list) => [...list.slice(-3), toast]);
    setTimeout(() => this.dismiss(toast.id), duration);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
