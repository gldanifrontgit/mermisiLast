import { DEFAULT_DRAGON, DragonSpec } from '../../core/gfx/dragon';
import { Element } from './realms';

export interface CreatureStats {
  power: number;
  speed: number;
  cunning: number;
  resilience: number;
  fury: number;
}

export interface Creature {
  id: string;
  name: string;
  epithet: string;
  element: Element;
  rarity: 'common' | 'rare' | 'legendary';
  habitat: string;
  stats: CreatureStats;
  lore: string;
  spec: DragonSpec;
}

export const STAT_LABEL: Record<keyof CreatureStats, string> = {
  power: 'ძალა',
  speed: 'სისწრაფე',
  cunning: 'ეშმაკობა',
  resilience: 'გამძლეობა',
  fury: 'მრისხანება',
};

export const RARITY_LABEL = { common: 'ჩვეულებრივი', rare: 'იშვიათი', legendary: 'ლეგენდარული' } as const;

export const CREATURES: Creature[] = [
  {
    id: 'ember-drake',
    name: 'ნაკვერჩხლის დრაკონი',
    epithet: 'ველების მცველი',
    element: 'fire',
    rarity: 'common',
    habitat: 'ash-fields',
    stats: { power: 62, speed: 58, cunning: 40, resilience: 55, fury: 78 },
    lore: 'პატარა, მაგრამ ფიცხი. ნაცრის ველებზე ბუდობს და ზამთარში სოფლების ბუხრებთან თბება.',
    spec: { ...DEFAULT_DRAGON },
  },
  {
    id: 'storm-wyrm',
    name: 'ქარიშხლის ვეშაპი',
    epithet: 'ელვის მიმყოლი',
    element: 'storm',
    rarity: 'rare',
    habitat: 'copper-citadel',
    stats: { power: 74, speed: 88, cunning: 66, resilience: 48, fury: 70 },
    lore: 'გრძელი, უფრთო სხეულით ღრუბლებში ცურავს. ციტადელის ელვის კოშკები სწორედ მას იზიდავს.',
    spec: {
      ...DEFAULT_DRAGON,
      body: 0x13304a,
      belly: 0x6aa6c4,
      membrane: 0x0c2233,
      glow: 0x3fd8ff,
      horn: 0xc4f5ff,
      wings: false,
      length: 1.5,
      neckSegments: 6,
      tailSegments: 11,
      horns: 2,
      bulk: 0.75,
    },
  },
  {
    id: 'copper-wyvern',
    name: 'სპილენძის ვივერნა',
    epithet: 'ალქიმიკოსთა ქმნილება',
    element: 'stone',
    rarity: 'rare',
    habitat: 'copper-citadel',
    stats: { power: 80, speed: 45, cunning: 52, resilience: 90, fury: 50 },
    lore: 'ნახევრად ცოცხალი, ნახევრად მექანიკური. მკერდში ორთქლის გული უძგერს, ქერცლი კი ნამდვილი სპილენძისაა.',
    spec: {
      ...DEFAULT_DRAGON,
      body: 0x8a4f22,
      belly: 0x3a2a20,
      membrane: 0x4a2e1a,
      glow: 0xffd27a,
      horn: 0x2a2020,
      bulk: 1.15,
      horns: 1,
    },
  },
  {
    id: 'frost-serpent',
    name: 'ყინვის გველეშაპი',
    epithet: 'ჩანჩქერების სული',
    element: 'frost',
    rarity: 'rare',
    habitat: 'drifting-isles',
    stats: { power: 58, speed: 70, cunning: 82, resilience: 60, fury: 35 },
    lore: 'ცხოვრობს მცურავი კუნძულების ჩანჩქერებში. მისი სუნთქვა ჰაერში ყინულის ხიდებს აგებს.',
    spec: {
      ...DEFAULT_DRAGON,
      body: 0x5b8aa8,
      belly: 0xdaf2ff,
      membrane: 0x9fdcff,
      glow: 0xe8fbff,
      horn: 0xffffff,
      length: 1.2,
      horns: 3,
      bulk: 0.85,
    },
  },
  {
    id: 'void-moth',
    name: 'სიცარიელის ფარვანა',
    epithet: 'ჩუმი მთვარის მსახური',
    element: 'void',
    rarity: 'legendary',
    habitat: 'drifting-isles',
    stats: { power: 66, speed: 76, cunning: 95, resilience: 42, fury: 58 },
    lore: 'მხოლოდ სისხლიანი მთვარის ქვეშ ჩნდება. ვინც მის ფრთებს შეხედავს, სიზმარში უფსკრულის ხმას ისმენს.',
    spec: {
      ...DEFAULT_DRAGON,
      body: 0x1c0f2e,
      belly: 0x4b2a6e,
      membrane: 0x2a0f4a,
      glow: 0xb57bff,
      horn: 0x6a4a8a,
      bulk: 0.8,
      tailSegments: 9,
      spikes: false,
    },
  },
  {
    id: 'obsidian-hatchling',
    name: 'ობსიდიანის ნაშიერი',
    epithet: 'ბაზრის ნებიერა',
    element: 'fire',
    rarity: 'common',
    habitat: 'ember-market',
    stats: { power: 30, speed: 64, cunning: 72, resilience: 38, fury: 44 },
    lore: 'ვაჭრები მას იღბლისთვის ინახავენ. პატარაა, მაგრამ ოქროს ბრჭყვიალს ერთ მილზე გრძნობს.',
    spec: {
      ...DEFAULT_DRAGON,
      body: 0x141012,
      belly: 0x3a2018,
      membrane: 0x2a0e0e,
      glow: 0xff3b2f,
      horn: 0x6a5040,
      bulk: 1.2,
      length: 0.75,
      neckSegments: 3,
      tailSegments: 5,
      horns: 1,
    },
  },
  {
    id: 'ash-hatchling',
    name: 'ნაცრის ბარტყი',
    epithet: 'კვერცხიდან ახლად ამოსული',
    element: 'stone',
    rarity: 'common',
    habitat: 'ash-fields',
    stats: { power: 22, speed: 40, cunning: 30, resilience: 50, fury: 60 },
    lore: 'ჯერ ცეცხლის ფრქვევა არ იცის — მხოლოდ კვამლსა და ნაპერწკლებს აფრქვევს.',
    spec: {
      ...DEFAULT_DRAGON,
      body: 0x4a4038,
      belly: 0x8a7a64,
      membrane: 0x3a302a,
      glow: 0xffa040,
      horn: 0xbcae98,
      bulk: 1.3,
      length: 0.7,
      neckSegments: 3,
      tailSegments: 5,
      horns: 1,
      spikes: false,
    },
  },
];

export const STARTING_CREATURES = ['ember-drake', 'copper-wyvern', 'obsidian-hatchling'];
