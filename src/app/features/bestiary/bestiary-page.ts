import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GameStateService } from '../../core/state/game-state.service';
import { Stage } from '../../core/gfx/stage';
import { ScaleLightDirective } from '../../shared/scale-light.directive';
import { StageFactory, StageHost } from '../../shared/stage-host';
import { CREATURES, CreatureStats, RARITY_LABEL, STAT_LABEL } from '../../shared/data/creatures';
import { ELEMENT_LABEL, Element, REALMS } from '../../shared/data/realms';
import { CreatureStage } from './creature-stage';

const BREATH_LABEL: Record<Element, string> = {
  fire: 'ცეცხლის ფრქვევა',
  storm: 'ელვის გამოშვება',
  frost: 'ყინვის სუნთქვა',
  void: 'სიცარიელის ჩურჩული',
  stone: 'ნაპერწკლების ფრქვევა',
  wind: 'ქარის სუნთქვა',
};

@Component({
  selector: 'app-bestiary-page',
  imports: [RouterLink, StageHost, ScaleLightDirective],
  templateUrl: './bestiary-page.html',
  styleUrl: './bestiary-page.css',
})
export class BestiaryPage {
  readonly c = input<string>();
  protected readonly game = inject(GameStateService);
  private readonly router = inject(Router);

  protected readonly creatures = CREATURES;
  protected readonly elementLabel = ELEMENT_LABEL;
  protected readonly rarityLabel = RARITY_LABEL;
  protected readonly statKeys = Object.keys(STAT_LABEL) as (keyof CreatureStats)[];
  protected readonly statLabel = STAT_LABEL;
  protected readonly factory: StageFactory = (host, gfx) => new CreatureStage(host, gfx);
  protected readonly stage = signal<CreatureStage | null>(null);
  protected readonly filter = signal<Element | 'all'>('all');

  protected readonly elements = [...new Set(CREATURES.map((c) => c.element))];
  protected readonly selectedId = computed(() => (CREATURES.some((x) => x.id === this.c()) ? this.c()! : CREATURES[0].id));
  protected readonly creature = computed(() => CREATURES.find((x) => x.id === this.selectedId())!);
  protected readonly known = computed(() => this.game.state().discovered.includes(this.selectedId()));
  protected readonly habitat = computed(() => REALMS.find((r) => r.id === this.creature().habitat));
  protected readonly breathLabel = computed(() => BREATH_LABEL[this.creature().element]);
  protected readonly visible = computed(() =>
    CREATURES.filter((x) => this.filter() === 'all' || x.element === this.filter()),
  );
  protected readonly progress = computed(() => `${this.game.state().discovered.length}/${CREATURES.length}`);

  protected readonly radar = computed(() => {
    const stats = this.creature().stats;
    const known = this.known();
    const n = this.statKeys.length;
    const point = (i: number, r: number) => {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`;
    };
    return {
      rings: [0.25, 0.5, 0.75, 1].map((k) => this.statKeys.map((_, i) => point(i, 78 * k)).join(' ')),
      axes: this.statKeys.map((key, i) => {
        const [x, y] = point(i, 94).split(',').map(Number);
        return { key, x, y, value: known ? stats[key] : null, end: point(i, 78) };
      }),
      shape: this.statKeys.map((key, i) => point(i, known ? (stats[key] / 100) * 78 : 18)).join(' '),
    };
  });

  constructor() {
    effect(() => {
      const stage = this.stage();
      const creature = this.creature();
      const known = this.known();
      stage?.setCreature(creature, known);
    });
  }

  protected onReady(stage: Stage): void {
    this.stage.set(stage as CreatureStage);
  }

  protected select(id: string): void {
    this.router.navigate([], { queryParams: { c: id }, replaceUrl: true });
  }

  protected isKnown(id: string): boolean {
    return this.game.state().discovered.includes(id);
  }

  protected breathe(): void {
    this.stage()?.breathe();
  }
}
