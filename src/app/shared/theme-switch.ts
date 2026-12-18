import { Component, inject } from '@angular/core';
import { ThemeService } from '../core/theme/theme.service';

@Component({
  selector: 'app-theme-switch',
  template: `
    <button
      type="button"
      role="switch"
      class="switch"
      aria-label="ღია თემა"
      [attr.aria-checked]="theme.isLight()"
      [title]="theme.isLight() ? 'სისხლიანი მთვარის ღამე' : 'განთიადი ციტადელზე'"
      (click)="theme.toggle()"
    >
      <svg class="spires" viewBox="0 0 60 14" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 14V9l5-1 2-6 2 6 7 2 4-2 2-8 2 8 8 3 8-3 2-7 2 7 6 1 2-5 2 5 6 1v4z" />
      </svg>
      <span class="orb" aria-hidden="true"></span>
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }

    .switch {
      position: relative;
      width: 60px;
      height: 32px;
      padding: 0;
      overflow: hidden;
      border: 1px solid rgb(var(--copper-rgb) / 0.6);
      border-radius: 999px;
      background: linear-gradient(180deg, #12060b, #3a0b10);
      box-shadow: inset 0 1px 4px rgb(var(--shadow-rgb) / calc(0.6 * var(--shadow-k)));
      cursor: pointer;
      transition: border-color 0.25s ease;
    }

    .switch:hover {
      border-color: var(--copper-hi);
    }

    .switch[aria-checked='true'] {
      background: linear-gradient(180deg, #f0d3cb, #fff0e0);
    }

    .spires {
      position: absolute;
      left: 0;
      bottom: 0;
      width: 100%;
      height: 12px;
      fill: #050304;
    }

    .switch[aria-checked='true'] .spires {
      fill: #bd7f78;
    }

    .orb {
      position: absolute;
      top: 4px;
      left: 4px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background:
        radial-gradient(circle at 64% 60%, rgba(90, 0, 0, 0.55) 0 13%, transparent 15%),
        radial-gradient(circle at 36% 68%, rgba(90, 0, 0, 0.45) 0 8%, transparent 10%),
        radial-gradient(circle at 38% 32%, #ff7a5c, #b3100f 75%);
      box-shadow: 0 0 10px rgba(255, 60, 36, 0.75);
      transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .switch[aria-checked='true'] .orb {
      transform: translateX(28px);
      background: radial-gradient(circle at 38% 32%, #ffd9a0, #e08a3c 55%, #c2571f);
      box-shadow:
        0 0 0 3px rgba(224, 138, 60, 0.28),
        0 0 12px rgba(224, 120, 50, 0.6);
    }
  `,
})
export class ThemeSwitch {
  protected readonly theme = inject(ThemeService);
}
