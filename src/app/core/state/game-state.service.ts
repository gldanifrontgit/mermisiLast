import { Injectable, computed, effect, inject, linkedSignal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { ToastService } from './toast.service';
import { ARTIFACTS, STARTING_ARTIFACTS } from '../../shared/data/artifacts';
import { CREATURES, STARTING_CREATURES } from '../../shared/data/creatures';
import { REALMS } from '../../shared/data/realms';
import { SPELLS } from '../../shared/data/spells';

export type ShieldShape = 'heater' | 'round' | 'kite';
export type MetalKind = 'iron' | 'copper' | 'gold' | 'obsidian';

export interface EmblemConfig {
  shape: ShieldShape;
  metal: MetalKind;
  enamel: string;
  rune: string;
}

export interface GameData {
  xp: number;
  essence: number;
  activeTitle: string;
  emblem: EmblemConfig;
  inventory: string[];
  discovered: string[];
  spellCasts: Record<string, number>;
  visited: string[];
}

export interface TitleDef {
  id: string;
  name: string;
  requirement: string;
  unlocked: (data: GameData) => boolean;
}

export const TITLES: TitleDef[] = [
  { id: 'novice', name: 'ციტადელის მოსწავლე', requirement: 'ყველას აქვს', unlocked: () => true },
  {
    id: 'stormcaller',
    name: 'ქარიშხლის მხმობელი',
    requirement: 'ელვის შუბი 3-ჯერ გამოიყენე',
    unlocked: (d) => (d.spellCasts['fulgur'] ?? 0) >= 3,
  },
  {
    id: 'wanderer',
    name: 'მოხეტიალე',
    requirement: 'იმოგზაურე ოთხივე სამეფოში',
    unlocked: (d) => REALMS.every((r) => d.visited.includes(r.id)),
  },
  {
    id: 'dragon-friend',
    name: 'დრაკონთა მეგობარი',
    requirement: 'აღმოაჩინე 5 არსება',
    unlocked: (d) => d.discovered.length >= 5,
  },
  {
    id: 'archmage',
    name: 'არქიმაგი',
    requirement: 'გრიმუარის ყველა შელოცვა გამოიყენე',
    unlocked: (d) => SPELLS.every((s) => (d.spellCasts[s.id] ?? 0) > 0),
  },
];

const XP_PER_LEVEL = 150;

function freshData(): GameData {
  return {
    xp: 40,
    essence: 120,
    activeTitle: 'novice',
    emblem: { shape: 'heater', metal: 'copper', enamel: 'blood', rune: 'ember' },
    inventory: [...STARTING_ARTIFACTS],
    discovered: [...STARTING_CREATURES],
    spellCasts: {},
    visited: [],
  };
}

function storageKey(userId: string): string {
  return `sanguis.state.${userId}`;
}

function load(userId: string | undefined): GameData {
  if (!userId) {
    return freshData();
  }
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? { ...freshData(), ...(JSON.parse(raw) as Partial<GameData>) } : freshData();
  } catch {
    return freshData();
  }
}

@Injectable({ providedIn: 'root' })
export class GameStateService {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly data = linkedSignal(() => load(this.auth.user()?.id));

  readonly state = this.data.asReadonly();
  readonly level = computed(() => 1 + Math.floor(this.data().xp / XP_PER_LEVEL));
  readonly levelProgress = computed(() => (this.data().xp % XP_PER_LEVEL) / XP_PER_LEVEL);
  readonly titles = computed(() => TITLES.map((t) => ({ ...t, isUnlocked: t.unlocked(this.data()) })));
  readonly activeTitle = computed(() => {
    const current = this.titles().find((t) => t.id === this.data().activeTitle && t.isUnlocked);
    return current?.name ?? TITLES[0].name;
  });
  readonly unlockedSpells = computed(() => {
    const casts = this.data().spellCasts;
    return SPELLS.filter((_, i) => i === 0 || (casts[SPELLS[i - 1].id] ?? 0) > 0).map((s) => s.id);
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      const data = this.data();
      if (user) {
        localStorage.setItem(storageKey(user.id), JSON.stringify(data));
      }
    });
  }

  setEmblem(emblem: EmblemConfig): void {
    this.data.update((d) => ({ ...d, emblem }));
  }

  setTitle(id: string): void {
    this.data.update((d) => ({ ...d, activeTitle: id }));
  }

  visitRealm(realmId: string): boolean {
    const realm = REALMS.find((r) => r.id === realmId);
    if (!realm || this.data().visited.includes(realmId)) {
      this.gain(5, 2);
      return false;
    }
    this.data.update((d) => ({ ...d, visited: [...d.visited, realmId] }));
    this.gain(40, 15);
    this.grant(realm.artifact);
    return true;
  }

  recordCast(spellId: string): void {
    const before = this.unlockedSpells().length;
    this.data.update((d) => ({
      ...d,
      spellCasts: { ...d.spellCasts, [spellId]: (d.spellCasts[spellId] ?? 0) + 1 },
    }));
    this.gain(10, 5);
    if (spellId === 'umbra') {
      this.grant('moon-eye');
    }
    if (this.unlockedSpells().length > before) {
      const next = SPELLS[this.unlockedSpells().length - 1];
      this.toast.show('გრიმუარის ახალი გვერდი', `${next.name} (${next.incantation}) გაიხსნა`, 'storm');
    }
  }

  discoverRandom(): string | null {
    const hidden = CREATURES.filter((c) => !this.data().discovered.includes(c.id));
    if (!hidden.length) {
      this.gain(10, 10);
      return null;
    }
    const creature = hidden[Math.floor(Math.random() * hidden.length)];
    this.data.update((d) => ({ ...d, discovered: [...d.discovered, creature.id] }));
    this.gain(50, 25);
    this.toast.show('ახალი არსება ბესტიარში', creature.name, 'void');
    if (this.data().discovered.length === CREATURES.length) {
      this.grant('wyrm-crown');
    }
    return creature.id;
  }

  private gain(xp: number, essence: number): void {
    const levelBefore = this.level();
    this.data.update((d) => ({ ...d, xp: d.xp + xp, essence: d.essence + essence }));
    if (this.level() > levelBefore) {
      this.toast.show(`დონე ${this.level()}`, 'ციტადელი შენს ძალას ცნობს', 'fire');
    }
  }

  private grant(artifactId: string): void {
    if (this.data().inventory.includes(artifactId)) {
      return;
    }
    const artifact = ARTIFACTS.find((a) => a.id === artifactId);
    this.data.update((d) => ({ ...d, inventory: [...d.inventory, artifactId] }));
    if (artifact) {
      this.toast.show('ახალი არტეფაქტი', artifact.name, 'fire');
    }
  }
}
