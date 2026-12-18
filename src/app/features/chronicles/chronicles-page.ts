import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ScaleLightDirective } from '../../shared/scale-light.directive';
import { CHRONICLES, CHRONICLE_TYPE_LABEL, Chronicle, ChronicleType } from '../../shared/data/chronicles';
import { moonPhase } from '../../shared/data/omens';

type Sort = 'new' | 'old';

const MONTHS = [
  'იანვარი',
  'თებერვალი',
  'მარტი',
  'აპრილი',
  'მაისი',
  'ივნისი',
  'ივლისი',
  'აგვისტო',
  'სექტემბერი',
  'ოქტომბერი',
  'ნოემბერი',
  'დეკემბერი',
];

@Component({
  selector: 'app-chronicles-page',
  imports: [ScaleLightDirective],
  templateUrl: './chronicles-page.html',
  styleUrl: './chronicles-page.css',
  host: { '(document:keydown.escape)': 'close()' },
})
export class ChroniclesPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly drawer = viewChild<ElementRef<HTMLElement>>('drawer');
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private searchTimer = 0;

  protected readonly typeLabel = CHRONICLE_TYPE_LABEL;
  protected readonly types = Object.keys(CHRONICLE_TYPE_LABEL) as ChronicleType[];
  protected readonly tags = [...new Set(CHRONICLES.flatMap((c) => c.tags))].sort((a, b) => a.localeCompare(b, 'ka'));

  protected readonly query = computed(() => this.params().get('q') ?? '');
  protected readonly type = computed(() => (this.params().get('type') as ChronicleType | null) ?? null);
  protected readonly tag = computed(() => this.params().get('tag'));
  protected readonly sort = computed<Sort>(() => (this.params().get('sort') === 'old' ? 'old' : 'new'));
  protected readonly openId = computed(() => this.params().get('entry'));
  protected readonly searchText = signal(this.params().get('q') ?? '');

  protected readonly entries = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = CHRONICLES.filter(
      (c) =>
        (!this.type() || c.type === this.type()) &&
        (!this.tag() || c.tags.includes(this.tag()!)) &&
        (!q || c.title.toLowerCase().includes(q) || c.excerpt.toLowerCase().includes(q) || c.tags.some((t) => t.includes(q))),
    );
    return list.sort((a, b) => (this.sort() === 'new' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  });

  protected readonly open = computed(() => CHRONICLES.find((c) => c.id === this.openId()) ?? null);

  constructor() {
    effect(() => {
      if (this.open()) {
        queueMicrotask(() => this.drawer()?.nativeElement.focus());
      }
    });
  }

  protected phaseOf(entry: Chronicle): number {
    return moonPhase(new Date(entry.date)).index;
  }

  protected formatDate(iso: string): string {
    const date = new Date(iso);
    return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${date.getFullYear()}`;
  }

  protected onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchText.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.update({ q: value || null }), 250);
  }

  protected setType(type: ChronicleType | null): void {
    this.update({ type: this.type() === type ? null : type });
  }

  protected onTag(event: Event): void {
    this.update({ tag: (event.target as HTMLSelectElement).value || null });
  }

  protected onSort(event: Event): void {
    this.update({ sort: (event.target as HTMLSelectElement).value === 'old' ? 'old' : null });
  }

  protected reset(): void {
    this.searchText.set('');
    this.update({ q: null, type: null, tag: null, sort: null });
  }

  protected show(entry: Chronicle): void {
    this.update({ entry: entry.id });
  }

  protected close(): void {
    if (this.openId()) {
      this.update({ entry: null });
    }
  }

  private update(params: Record<string, string | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
