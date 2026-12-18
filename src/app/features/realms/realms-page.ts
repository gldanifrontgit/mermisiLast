import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService } from '../../core/state/game-state.service';
import { ScaleLightDirective } from '../../shared/scale-light.directive';
import { ELEMENT_LABEL, Element, REALMS, RealmKind } from '../../shared/data/realms';

type SortKey = 'danger-asc' | 'danger-desc' | 'name';

@Component({
  selector: 'app-realms-page',
  imports: [RouterLink, ScaleLightDirective],
  templateUrl: './realms-page.html',
  styleUrl: './realms-page.css',
})
export class RealmsPage {
  protected readonly game = inject(GameStateService);
  protected readonly elementLabel = ELEMENT_LABEL;
  protected readonly elements = [...new Set(REALMS.map((r) => r.element))];
  protected readonly filter = signal<Element | 'all'>('all');
  protected readonly sort = signal<SortKey>('danger-asc');

  protected readonly realms = computed(() => {
    const list = REALMS.filter((r) => this.filter() === 'all' || r.element === this.filter());
    const sorted = [...list];
    switch (this.sort()) {
      case 'danger-asc':
        sorted.sort((a, b) => a.danger - b.danger);
        break;
      case 'danger-desc':
        sorted.sort((a, b) => b.danger - a.danger);
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'ka'));
        break;
    }
    return sorted;
  });

  protected readonly silhouettes: Record<RealmKind, string> = {
    citadel: 'M0 100V70h10V40l5-12 5 12v30h10V50l6-20 6 20v20h8V20l7-20 7 20v50h8V45l5-15 5 15v25h10V55l4-10 4 10v15h12v30z',
    fields: 'M0 100V78q20-8 40-2t40-4 40 2 40-6V100zM120 78l12-30 12 30zM20 74h10v-8l-5-5-5 5zM50 72h12v-9l-6-6-6 6z',
    isles: 'M30 50h40l-8 16-12 14-12-14zM110 30h30l-6 12-9 10-9-10zM20 85h24l-4 8-8 6-8-6zM70 66l40-24',
    market: 'M0 100V72l16-14 16 14v28zM40 100V64l22-16 22 16v36zM96 100V70l18-14 18 14v30zM140 100V76l10-8 10 8v24z',
  };

  protected dangerMarks(level: number): boolean[] {
    return Array.from({ length: 5 }, (_, i) => i < level);
  }

  protected onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as SortKey);
  }
}
