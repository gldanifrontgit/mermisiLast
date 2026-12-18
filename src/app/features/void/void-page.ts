import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { StageFactory, StageHost } from '../../shared/stage-host';
import { VoidStage } from './void-stage';

@Component({
  selector: 'app-void-page',
  imports: [RouterLink, StageHost],
  template: `
    <div class="void">
      <app-stage-host [factory]="factory" fallbackLabel="სიცარიელე" />
      <div class="abyss" aria-hidden="true"></div>
      <main class="message">
        <span class="code display" aria-hidden="true">404</span>
        <h1>დაკარგული სიცარიელეში</h1>
        <p>
          ბილიკი <code class="mono">{{ path }}</code> არსად მიდის. კუნძულები გაქრნენ, ჯაჭვები გაწყდა და შენ თავქვე ეშვები
          სისხლიანი მთვარის ქვეშ, სადაც რუკები აღარ მუშაობს.
        </p>
        <div class="actions">
          <a class="btn" [routerLink]="auth.isAuthenticated() ? '/' : '/auth'">
            {{ auth.isAuthenticated() ? 'სავანეში დაბრუნება' : 'ბჭესთან დაბრუნება' }}
          </a>
          <button type="button" class="btn btn-ghost" (click)="back()">‹ უკან</button>
        </div>
      </main>
    </div>
  `,
  styles: `
    .void {
      position: fixed;
      inset: 0;
      display: grid;
      place-items: center;
      background: #050203;
      overflow: hidden;
    }
    app-stage-host {
      position: absolute;
      inset: 0;
    }
    .abyss {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background:
        radial-gradient(circle at 50% 50%, transparent 20%, rgba(5, 2, 3, 0.85) 75%),
        radial-gradient(circle at 50% 55%, rgba(255, 32, 48, 0.18), transparent 40%);
    }
    .message {
      position: relative;
      max-width: 560px;
      padding: 24px;
      text-align: center;
    }
    .code {
      display: block;
      font-size: clamp(96px, 22vw, 200px);
      font-weight: 900;
      line-height: 0.9;
      color: transparent;
      background: linear-gradient(180deg, #ffd0b0, #ff3a2a 45%, #4a0408);
      -webkit-background-clip: text;
      background-clip: text;
      filter: drop-shadow(0 0 30px rgba(255, 40, 30, 0.45));
      animation: drift 6s ease-in-out infinite;
    }
    h1 {
      margin: 8px 0 14px;
      font-size: clamp(24px, 4vw, 34px);
    }
    p {
      color: var(--muted);
      line-height: 1.7;
    }
    code {
      color: var(--cyan-hi);
      word-break: break-all;
    }
    .actions {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 24px;
    }
    :host-context([data-theme='light']) {
      .void {
        background: #f6e4db;
      }
      .abyss {
        background:
          radial-gradient(circle at 50% 50%, rgba(253, 243, 237, 0.82) 12%, transparent 62%),
          radial-gradient(circle at 50% 55%, rgba(226, 112, 92, 0.2), transparent 45%);
      }
      .code {
        background-image: linear-gradient(180deg, #d9694a, #b3221a 50%, #5c1216);
        filter: drop-shadow(0 6px 22px rgba(179, 34, 26, 0.25));
      }
      code {
        color: var(--cyan);
      }
    }
    @keyframes drift {
      50% {
        transform: translateY(-10px) rotate(-1.5deg);
      }
    }
  `,
})
export class VoidPage {
  protected readonly auth = inject(AuthService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  protected readonly path = this.router.url;
  protected readonly factory: StageFactory = (host, gfx) => new VoidStage(host, gfx);

  protected back(): void {
    if (window.history.length > 1) {
      this.location.back();
    } else {
      this.router.navigateByUrl('/');
    }
  }
}
