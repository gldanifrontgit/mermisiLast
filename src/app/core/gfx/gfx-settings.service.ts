import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { ThemeService } from '../theme/theme.service';

export type MotionPreference = 'system' | 'reduce' | 'full';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GfxContext {
  reducedMotion: () => boolean;
  pixelRatio: () => number;
  quality: () => GraphicsQuality;
  light: () => boolean;
}

const STORAGE_KEY = 'sanguis.gfx';

interface StoredGfx {
  motion: MotionPreference;
  quality: GraphicsQuality;
}

function readStored(): StoredGfx {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredGfx>;
      return {
        motion: parsed.motion ?? 'system',
        quality: parsed.quality ?? 'high',
      };
    }
  } catch {
    return { motion: 'system', quality: 'high' };
  }
  return { motion: 'system', quality: 'high' };
}

@Injectable({ providedIn: 'root' })
export class GfxSettingsService {
  private readonly theme = inject(ThemeService);
  private readonly media = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly systemReduced = signal(this.media.matches);
  private readonly stored = readStored();

  readonly motion = signal<MotionPreference>(this.stored.motion);
  readonly quality = signal<GraphicsQuality>(this.stored.quality);

  readonly reducedMotion = computed(
    () => this.motion() === 'reduce' || (this.motion() === 'system' && this.systemReduced()),
  );

  readonly pixelRatio = computed(() => {
    const cap = { low: 1, medium: 1.5, high: 2 }[this.quality()];
    return Math.min(window.devicePixelRatio || 1, cap);
  });

  readonly context: GfxContext = {
    reducedMotion: () => this.reducedMotion(),
    pixelRatio: () => this.pixelRatio(),
    quality: () => this.quality(),
    light: () => this.theme.isLight(),
  };

  constructor() {
    const onChange = (event: MediaQueryListEvent) => this.systemReduced.set(event.matches);
    this.media.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.media.removeEventListener('change', onChange));

    effect(() => {
      const value: StoredGfx = { motion: this.motion(), quality: this.quality() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    });

    effect(() => {
      document.documentElement.classList.toggle('reduce-motion', this.reducedMotion());
    });
  }
}
