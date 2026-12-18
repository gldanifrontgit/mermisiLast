import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameStateService } from '../../core/state/game-state.service';
import { Stage } from '../../core/gfx/stage';
import { StageFactory, StageHost } from '../../shared/stage-host';
import { CREATURES } from '../../shared/data/creatures';
import { ELEMENT_LABEL, Element } from '../../shared/data/realms';
import { SPELLS, Spell } from '../../shared/data/spells';
import { RunePad, StrokeEvent } from './rune-pad';
import { SpellStage } from './spell-stage';
import { UnistrokeRecognizer } from './unistroke';

const THRESHOLD = 0.76;

const ELEMENT_STROKE: Record<Element, string> = {
  storm: '#7fe6ff',
  fire: '#ff8a3a',
  frost: '#bfeaff',
  void: '#c08cff',
  stone: '#e0b04a',
  wind: '#b9e6d3',
};

interface CastResult {
  ok: boolean;
  text: string;
  creatureId?: string;
}

@Component({
  selector: 'app-grimoire-page',
  imports: [RouterLink, StageHost, RunePad],
  templateUrl: './grimoire-page.html',
  styleUrl: './grimoire-page.css',
})
export class GrimoirePage {
  protected readonly game = inject(GameStateService);
  protected readonly spells = SPELLS;
  protected readonly elementLabel = ELEMENT_LABEL;
  protected readonly index = signal(0);
  protected readonly turning = signal<'next' | 'prev' | null>(null);
  protected readonly result = signal<CastResult | null>(null);
  protected readonly factory: StageFactory = (host, gfx) => new SpellStage(host, gfx);
  private stage: SpellStage | null = null;
  private readonly recognizer = new UnistrokeRecognizer();
  private turnTimer = 0;

  protected readonly spell = computed(() => SPELLS[this.index()]);
  protected readonly unlocked = computed(() => this.game.unlockedSpells());
  protected readonly isUnlocked = computed(() => this.unlocked().includes(this.spell().id));
  protected readonly casts = computed(() => this.game.state().spellCasts[this.spell().id] ?? 0);
  protected readonly strokeColor = computed(() => ELEMENT_STROKE[this.spell().element]);
  protected readonly previous = computed(() => (this.index() > 0 ? SPELLS[this.index() - 1] : null));
  protected readonly glyphPath = computed(() => this.toPath(this.spell().glyph));

  constructor() {
    for (const spell of SPELLS) {
      this.recognizer.add(spell.id, spell.glyph, spell.closed);
    }
  }

  protected onStage(stage: Stage): void {
    this.stage = stage as SpellStage;
  }

  protected go(index: number): void {
    if (index === this.index() || index < 0 || index >= SPELLS.length) {
      return;
    }
    this.turning.set(index > this.index() ? 'next' : 'prev');
    this.index.set(index);
    this.result.set(null);
    clearTimeout(this.turnTimer);
    this.turnTimer = window.setTimeout(() => this.turning.set(null), 700);
  }

  protected onStroke(event: StrokeEvent): void {
    const match = this.recognizer.recognize(event.points);
    if (!match || match.score < THRESHOLD) {
      const pct = match ? Math.max(0, Math.round(match.score * 100)) : 0;
      this.result.set({ ok: false, text: `რუნა ვერ ამოიცნო · მსგავსება ${pct}%. სცადე ერთი უწყვეტი ხაზით.` });
      return;
    }
    const spell = SPELLS.find((s) => s.id === match.id)!;
    if (!this.unlocked().includes(spell.id)) {
      this.result.set({ ok: false, text: `ეს რუნა დალუქულ გვერდს ეკუთვნის — „${spell.name}" ჯერ არ გაგიხსნია.` });
      return;
    }
    this.stage?.cast(spell.effect, event.clientX, event.clientY);
    this.game.recordCast(spell.id);
    const pct = Math.round(match.score * 100);
    let creatureId: string | undefined;
    let text = `${spell.incantation}! ${spell.name} შესრულდა · სიზუსტე ${pct}%`;
    if (spell.effect === 'summon') {
      const found = this.game.discoverRandom();
      if (found) {
        creatureId = found;
        text += ` · წრიდან გამოვიდა: ${CREATURES.find((c) => c.id === found)?.name}`;
      } else {
        text += ' · ყველა არსება უკვე აღმოჩენილია';
      }
    }
    this.result.set({ ok: true, text, creatureId });
  }

  private toPath(points: Spell['glyph']): string {
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(p.x * 40 + 50).toFixed(1)} ${(p.y * 40 + 50).toFixed(1)}`).join(' ');
  }
}
