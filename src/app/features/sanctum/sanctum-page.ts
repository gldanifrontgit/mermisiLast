import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { GameStateService } from '../../core/state/game-state.service';
import { ScaleLightDirective } from '../../shared/scale-light.directive';
import { StageFactory, StageHost } from '../../shared/stage-host';
import { CREATURES } from '../../shared/data/creatures';
import { moonPhase, omenOfTheDay } from '../../shared/data/omens';
import { REALMS } from '../../shared/data/realms';
import { SPELLS } from '../../shared/data/spells';
import { CitadelStage } from './citadel-stage';

@Component({
  selector: 'app-sanctum-page',
  imports: [RouterLink, StageHost, ScaleLightDirective],
  templateUrl: './sanctum-page.html',
  styleUrl: './sanctum-page.css',
})
export class SanctumPage {
  protected readonly auth = inject(AuthService);
  protected readonly game = inject(GameStateService);
  protected readonly factory: StageFactory = (host, gfx) => new CitadelStage(host, gfx);
  protected readonly omen = omenOfTheDay();
  protected readonly moon = moonPhase();
  protected readonly xpPercent = computed(() => Math.round(this.game.levelProgress() * 100));

  protected readonly greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 5) return 'ღამე ღრმაა';
    if (hour < 12) return 'დილა მშვიდობისა';
    if (hour < 18) return 'მოგესალმები';
    return 'საღამო მშვიდობისა';
  });

  protected readonly stats = computed(() => {
    const s = this.game.state();
    const mastered = SPELLS.filter((sp) => (s.spellCasts[sp.id] ?? 0) > 0).length;
    return [
      { label: 'არსებები', value: `${s.discovered.length}/${CREATURES.length}` },
      { label: 'შელოცვები', value: `${mastered}/${SPELLS.length}` },
      { label: 'სამეფოები', value: `${s.visited.length}/${REALMS.length}` },
      { label: 'არტეფაქტები', value: `${s.inventory.length}` },
    ];
  });

  protected readonly portals = [
    { path: '/realms', title: 'სამეფოები', text: 'ოთხი ოლქი მთვარის ქვეშ', rune: 'M12 3l8 5v8l-8 5-8-5V8z', tone: 'storm' },
    { path: '/bestiary', title: 'ბესტიარი', text: 'დრაკონები და არსებები', rune: 'M4 14c4-1 6-6 8-10 2 4 4 9 8 10-3 0-5 2-8 6-3-4-5-6-8-6z', tone: 'fire' },
    { path: '/grimoire', title: 'გრიმუარი', text: 'რუნები და შელოცვები', rune: 'M13 2L6 13h5l-1 9 7-11h-5z', tone: 'storm' },
    { path: '/chronicles', title: 'ქრონიკები', text: 'ლეგენდები და მოვლენები', rune: 'M6 3h10l2 3v15H6zM9 9h6M9 13h6M9 17h4', tone: 'fire' },
    { path: '/profile', title: 'პროფილი', text: 'გერბი და ინვენტარი', rune: 'M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6z', tone: 'void' },
  ];
}
