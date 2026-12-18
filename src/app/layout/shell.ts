import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { GameStateService } from '../core/state/game-state.service';
import { ToastService } from '../core/state/toast.service';
import { ThemeSwitch } from '../shared/theme-switch';
import { moonPhase } from '../shared/data/omens';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ThemeSwitch],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly game = inject(GameStateService);
  protected readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly moon = moonPhase();
  protected readonly links = [
    { path: '/', label: 'სავანე', exact: true },
    { path: '/realms', label: 'სამეფოები', exact: false },
    { path: '/bestiary', label: 'ბესტიარი', exact: false },
    { path: '/grimoire', label: 'გრიმუარი', exact: false },
    { path: '/chronicles', label: 'ქრონიკები', exact: false },
    { path: '/profile', label: 'პროფილი', exact: false },
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth']);
  }
}
