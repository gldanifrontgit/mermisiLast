import { Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthError, AuthService } from '../../core/auth/auth.service';
import { GfxSettingsService, GraphicsQuality, MotionPreference } from '../../core/gfx/gfx-settings.service';
import { EmblemConfig, GameStateService } from '../../core/state/game-state.service';
import { ToastService } from '../../core/state/toast.service';
import { ScaleLightDirective } from '../../shared/scale-light.directive';
import { StageFactory, StageHost } from '../../shared/stage-host';
import { ARTIFACTS, Artifact, GLYPH_PATHS } from '../../shared/data/artifacts';
import { RARITY_LABEL } from '../../shared/data/creatures';
import { ENAMELS, METALS, RUNES, SHAPES, hex } from './emblem-data';
import { EmblemStage } from './emblem-stage';
import { Stage } from '../../core/gfx/stage';

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const next = group.get('next')?.value;
  const confirm = group.get('confirm')?.value;
  return next && confirm && next !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule, StageHost, ScaleLightDirective],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  protected readonly game = inject(GameStateService);
  protected readonly gfx = inject(GfxSettingsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly shapes = SHAPES;
  protected readonly metals = METALS;
  protected readonly enamels = ENAMELS;
  protected readonly runes = RUNES;
  protected readonly hex = hex;
  protected readonly glyphs = GLYPH_PATHS;
  protected readonly rarityLabel = RARITY_LABEL;

  protected readonly draft = signal<EmblemConfig>({ ...this.game.state().emblem });
  protected readonly dirty = computed(() => JSON.stringify(this.draft()) !== JSON.stringify(this.game.state().emblem));
  protected readonly selected = signal<Artifact | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly passwordBusy = signal(false);
  private stage: EmblemStage | null = null;

  protected readonly factory: StageFactory = (host, gfx) => new EmblemStage(host, gfx, this.draft());

  protected readonly inventory = computed(() => {
    const owned = this.game.state().inventory;
    return ARTIFACTS.map((a) => ({ ...a, owned: owned.includes(a.id) }));
  });

  protected readonly settings = this.fb.group({
    displayName: [this.auth.user()?.displayName ?? '', [Validators.required, Validators.minLength(3), Validators.maxLength(24)]],
    motion: [this.gfx.motion() as MotionPreference],
    quality: [this.gfx.quality() as GraphicsQuality],
  });

  protected readonly password = this.fb.group(
    {
      current: ['', Validators.required],
      next: ['', [Validators.required, Validators.minLength(8)]],
      confirm: ['', Validators.required],
    },
    { validators: matchPasswords },
  );

  protected onStage(stage: Stage): void {
    this.stage = stage as EmblemStage;
  }

  protected patch(change: Partial<EmblemConfig>): void {
    this.draft.update((d) => ({ ...d, ...change }));
    this.stage?.setConfig(this.draft());
  }

  protected saveEmblem(): void {
    this.game.setEmblem(this.draft());
    this.toast.show('გერბი შენახულია', 'ციტადელის მატიანემ ახალი ნიშანი ჩაიწერა', 'fire');
  }

  protected resetEmblem(): void {
    this.draft.set({ ...this.game.state().emblem });
    this.stage?.setConfig(this.draft());
  }

  protected saveSettings(): void {
    if (this.settings.invalid) {
      this.settings.markAllAsTouched();
      return;
    }
    const { displayName, motion, quality } = this.settings.getRawValue();
    this.auth.updateDisplayName(displayName);
    this.gfx.motion.set(motion);
    this.gfx.quality.set(quality);
    this.settings.markAsPristine();
    this.toast.show('პარამეტრები შენახულია', undefined, 'storm');
  }

  protected async changePassword(): Promise<void> {
    if (this.password.invalid) {
      this.password.markAllAsTouched();
      return;
    }
    this.passwordBusy.set(true);
    this.passwordError.set(null);
    const { current, next } = this.password.getRawValue();
    try {
      await this.auth.changePassword(current, next);
      this.password.reset();
      this.toast.show('პაროლი შეიცვალა', undefined, 'storm');
    } catch (error) {
      this.passwordError.set(error instanceof AuthError ? error.message : 'პაროლის შეცვლა ვერ მოხერხდა');
    } finally {
      this.passwordBusy.set(false);
    }
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth']);
  }

  protected invalid(control: AbstractControl | null): boolean {
    return !!control && control.invalid && (control.touched || control.dirty);
  }
}
