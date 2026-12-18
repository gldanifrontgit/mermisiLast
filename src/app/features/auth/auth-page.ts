import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { AbstractControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { merge } from 'rxjs';
import { AuthError, AuthService } from '../../core/auth/auth.service';
import { safeReturnUrl } from '../../core/auth/auth.guards';
import { ThemeSwitch } from '../../shared/theme-switch';
import { AuthScene } from './auth-scene';
import { DragonFireService } from './dragon-fire.service';

type Mode = 'login' | 'register';

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirm')?.value;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, AuthScene, ThemeSwitch],
  providers: [DragonFireService],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.css',
})
export class AuthPage {
  readonly returnUrl = input<string>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly fire = inject(DragonFireService);
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');

  protected readonly mode = signal<Mode>('login');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly shaking = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly charge = signal(0);
  protected readonly chargePercent = computed(() => Math.round(this.charge() * 100));

  protected readonly login = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    remember: [true],
  });

  protected readonly register = this.fb.group(
    {
      displayName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(24)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm: ['', [Validators.required]],
      oath: [false, [Validators.requiredTrue]],
    },
    { validators: matchPasswords },
  );

  protected readonly status = computed(() => {
    switch (this.fire.phase()) {
      case 'breathing':
        return 'მცველი დრაკონები ამოწმებენ შენს სახელს…';
      case 'success':
        return 'ბჭე გაიღო';
      case 'failure':
        return 'ბჭე დახურული რჩება';
      default:
        return this.charge() >= 1 ? 'ელვა მზადაა · ბჭე გელოდება' : `ელვის მუხტი · ${this.chargePercent()}%`;
    }
  });

  constructor() {
    merge(this.login.valueChanges, this.register.valueChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.recomputeCharge());

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.frame().nativeElement;
      const sync = () => this.fire.setFrame(element.getBoundingClientRect());
      const observer = new ResizeObserver(sync);
      observer.observe(element);
      window.addEventListener('resize', sync, { passive: true });
      window.addEventListener('scroll', sync, { passive: true, capture: true });
      sync();
      destroyRef.onDestroy(() => {
        observer.disconnect();
        window.removeEventListener('resize', sync);
        window.removeEventListener('scroll', sync, { capture: true });
      });
    });
  }

  protected setMode(mode: Mode): void {
    if (this.busy() || this.mode() === mode) {
      return;
    }
    this.mode.set(mode);
    this.error.set(null);
    this.recomputeCharge();
  }

  protected onPointer(event: PointerEvent, active: boolean): void {
    this.fire.setPointer(event.clientX, event.clientY, active);
  }

  protected invalid(form: FormGroup, name: string): boolean {
    const control = form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  protected async submitLogin(): Promise<void> {
    if (this.busy()) {
      return;
    }
    if (this.login.invalid) {
      this.login.markAllAsTouched();
      this.shake();
      return;
    }
    const { email, password, remember } = this.login.getRawValue();
    await this.run(this.login, () => this.auth.login(email, password, remember));
  }

  protected async submitRegister(): Promise<void> {
    if (this.busy()) {
      return;
    }
    if (this.register.invalid) {
      this.register.markAllAsTouched();
      this.shake();
      return;
    }
    const { displayName, email, password } = this.register.getRawValue();
    await this.run(this.register, () => this.auth.register(displayName, email, password));
  }

  private async run(form: FormGroup, action: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    form.disable({ emitEvent: false });
    const [, result] = await Promise.allSettled([this.fire.ignite(), action()]);
    if (result.status === 'fulfilled') {
      await this.fire.succeed();
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()), { replaceUrl: true });
      return;
    }
    await this.fire.fail();
    const reason = result.reason;
    this.error.set(reason instanceof AuthError ? reason.message : 'ციტადელის სული დუმს. სცადე თავიდან.');
    form.enable({ emitEvent: false });
    form.get('password')?.reset('', { emitEvent: false });
    this.recomputeCharge();
    this.busy.set(false);
    this.shake();
  }

  private recomputeCharge(): void {
    const form: FormGroup = this.mode() === 'login' ? this.login : this.register;
    const names = this.mode() === 'login' ? ['email', 'password'] : ['displayName', 'email', 'password', 'confirm', 'oath'];
    let valid = 0;
    for (const name of names) {
      const control = form.get(name);
      if (control?.valid && control.value) {
        valid++;
      }
    }
    if (this.mode() === 'register' && form.hasError('mismatch')) {
      valid = Math.max(0, valid - 1);
    }
    const value = valid / names.length;
    this.charge.set(value);
    this.fire.setCharge(value);
  }

  private shake(): void {
    this.shaking.set(false);
    requestAnimationFrame(() => {
      this.shaking.set(true);
      setTimeout(() => this.shaking.set(false), 500);
    });
  }
}
