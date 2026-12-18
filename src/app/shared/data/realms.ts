export type Element = 'fire' | 'storm' | 'frost' | 'void' | 'stone' | 'wind';
export type RealmKind = 'citadel' | 'fields' | 'isles' | 'market';

export const ELEMENT_LABEL: Record<Element, string> = {
  fire: 'ცეცხლი',
  storm: 'ქარიშხალი',
  frost: 'ყინვა',
  void: 'სიცარიელე',
  stone: 'ქვა',
  wind: 'ქარი',
};

export interface Realm {
  id: string;
  kind: RealmKind;
  name: string;
  epithet: string;
  element: Element;
  danger: number;
  population: string;
  resources: string[];
  denizens: string[];
  lore: string[];
  palette: { sky: number; fog: number; rock: number; top: number; accent: number };
  artifact: string;
}

export const REALMS: Realm[] = [
  {
    id: 'copper-citadel',
    kind: 'citadel',
    name: 'სპილენძის ციტადელი',
    epithet: 'ალქიმიური ქარხნების გული',
    element: 'storm',
    danger: 4,
    population: '~ 40 000 მჭედელი და ალქიმიკოსი',
    resources: ['სპილენძი', 'ელვის ესენცია', 'ორთქლი', 'ობსიდიანი'],
    denizens: ['storm-wyrm', 'copper-wyvern'],
    lore: [
      'ციტადელის კოშკები ქარიშხალს იჭერენ. სპილენძის მილები ციდან ჩამოსულ ელვას ქვაბებში მიერეკება, სადაც ალქიმიკოსები მას სითხედ ადნობენ.',
      'სისხლიანი მთვარის ღამეებში მილები ცისფრად ბრწყინავს და მთელი ქალაქი ერთი უზარმაზარი გულივით ფეთქავს.',
    ],
    palette: { sky: 0x0d0a12, fog: 0x140b14, rock: 0x2d2427, top: 0x3a2c2a, accent: 0x3fd8ff },
    artifact: 'storm-coil',
  },
  {
    id: 'ash-fields',
    kind: 'fields',
    name: 'ნაცრის ველები',
    epithet: 'დასახლებები ვულკანის ძირში',
    element: 'fire',
    danger: 2,
    population: '~ 12 000 მიწათმოქმედი',
    resources: ['ნაცრის ხორბალი', 'ლავის ქვა', 'ალისფერი ღვინო'],
    denizens: ['ember-drake', 'ash-hatchling'],
    lore: [
      'ვულკანური ნაცარი ამ მიწას ისე ანოყიერებს, რომ ხორბალი აქ მუქი ალისფერი ამოდის. სოფლები ქვის კედლებით არის დაცული ლავის ნაკადებისგან.',
      'ყოველ შემოდგომას გლეხები მცირე დრაკონებს ნაკვერჩხლით უმასპინძლდებიან, რომ მოსავალს არ შეეხონ.',
    ],
    palette: { sky: 0x170806, fog: 0x1e0b07, rock: 0x2b1d18, top: 0x4a2a14, accent: 0xff6a1a },
    artifact: 'ash-seed',
  },
  {
    id: 'drifting-isles',
    kind: 'isles',
    name: 'მცურავი კუნძულები',
    epithet: 'ჯაჭვებით შეკრული ცა',
    element: 'wind',
    danger: 3,
    population: '~ 3 000 მეჰაერე და მწყემსი',
    resources: ['ცის კრისტალი', 'ღრუბლის ბამბა', 'ჯაჭვის რკინა'],
    denizens: ['frost-serpent', 'void-moth'],
    lore: [
      'კუნძულები ციტადელის ზემოთ დაცურავენ და ერთმანეთს უძველესი ჯაჭვებით ებმიან. მათი კიდეებიდან ჩანჩქერები უფსკრულში ქრება.',
      'ამბობენ, რომ თუ ჯაჭვი გაწყდება, კუნძული სიცარიელეში ჩაიძირება და აღარასოდეს დაბრუნდება.',
    ],
    palette: { sky: 0x0a0d14, fog: 0x0f1420, rock: 0x2a2a30, top: 0x2d3b34, accent: 0x9fdcff },
    artifact: 'sky-shard',
  },
  {
    id: 'ember-market',
    kind: 'market',
    name: 'ნაკვერჩხლის ბაზარი',
    epithet: 'სადაც ყველაფერი იყიდება, სულიც კი',
    element: 'fire',
    danger: 1,
    population: '~ 25 000 ვაჭარი და მოგზაური',
    resources: ['სანელებლები', 'ფარნის ზეთი', 'იშვიათი რუნები', 'დრაკონის ქერცლი'],
    denizens: ['obsidian-hatchling'],
    lore: [
      'ფარნებით განათებული ქუჩები არასდროს იძინებს. აქ ჩამოდიან ვაჭრები ყველა სამეფოდან და ჩუმად ცვლიან საიდუმლოებს ესენციაზე.',
      'ბაზრის ცენტრში მარადიული კოცონი გიზგიზებს — ვაჭრები მასში ხელშეკრულებებს წვავენ, რომ მთვარემ მოწმედ ჩათვალოს.',
    ],
    palette: { sky: 0x140a0a, fog: 0x1a0c0b, rock: 0x2e2220, top: 0x3d2a1e, accent: 0xffb040 },
    artifact: 'lantern-of-oaths',
  },
];
