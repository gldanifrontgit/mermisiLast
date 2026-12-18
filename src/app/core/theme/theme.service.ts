import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

// index.html reads the same key before first paint; keep the two in step.
const STORAGE_KEY = 'sanguis.theme';

function readStored(): Theme | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === 'dark' || raw === 'light' ? raw : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media = window.matchMedia('(prefers-color-scheme: light)');
  private readonly systemLight = signal(this.media.matches);
  private readonly chosen = signal<Theme | null>(readStored());

  readonly theme = computed<Theme>(() => this.chosen() ?? (this.systemLight() ? 'light' : 'dark'));
  readonly isLight = computed(() => this.theme() === 'light');

  constructor() {
    const onChange = (event: MediaQueryListEvent) => this.systemLight.set(event.matches);
    this.media.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.media.removeEventListener('change', onChange));

    effect(() => {
      document.documentElement.dataset['theme'] = this.theme();
    });
  }

  toggle(): void {
    const next: Theme = this.isLight() ? 'dark' : 'light';
    this.chosen.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      return;
    }
  }
}
