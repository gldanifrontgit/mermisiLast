import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService } from '../../core/state/game-state.service';
import { ScaleLightDirective } from '../../shared/scale-light.directive';
import { StageFactory, StageHost } from '../../shared/stage-host';
import { ARTIFACTS } from '../../shared/data/artifacts';
import { CREATURES } from '../../shared/data/creatures';
import { ELEMENT_LABEL, REALMS } from '../../shared/data/realms';
import { IslandStage } from './island-stage';

@Component({
  selector: 'app-realm-detail-page',
  imports: [RouterLink, StageHost, ScaleLightDirective],
  templateUrl: './realm-detail-page.html',
  styleUrl: './realm-detail-page.css',
})
export class RealmDetailPage {
  readonly id = input.required<string>();
  protected readonly game = inject(GameStateService);
  protected readonly elementLabel = ELEMENT_LABEL;
  protected readonly travelling = signal(false);

  protected readonly realm = computed(() => REALMS.find((r) => r.id === this.id()) ?? null);
  protected readonly index = computed(() => REALMS.findIndex((r) => r.id === this.id()));
  protected readonly prev = computed(() => REALMS[(this.index() + REALMS.length - 1) % REALMS.length]);
  protected readonly next = computed(() => REALMS[(this.index() + 1) % REALMS.length]);
  protected readonly visited = computed(() => this.game.state().visited.includes(this.id()));
  protected readonly artifact = computed(() => ARTIFACTS.find((a) => a.id === this.realm()?.artifact) ?? null);
  protected readonly denizens = computed(() => {
    const realm = this.realm();
    const discovered = this.game.state().discovered;
    return CREATURES.filter((c) => realm?.denizens.includes(c.id)).map((c) => ({
      ...c,
      known: discovered.includes(c.id),
    }));
  });

  protected readonly scenes = computed<{ id: string; factory: StageFactory }[]>(() => {
    const realm = this.realm();
    return realm ? [{ id: realm.id, factory: (host, gfx) => new IslandStage(host, gfx, realm) }] : [];
  });

  protected travel(): void {
    const realm = this.realm();
    if (!realm || this.travelling()) {
      return;
    }
    this.travelling.set(true);
    setTimeout(() => {
      this.game.visitRealm(realm.id);
      this.travelling.set(false);
    }, 900);
  }
}
