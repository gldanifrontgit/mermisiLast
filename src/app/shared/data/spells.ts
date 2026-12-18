import { Element } from './realms';

export type Point = { x: number; y: number };
export type SpellEffect = 'storm' | 'fire' | 'frost' | 'summon' | 'void';

export interface Spell {
  id: string;
  name: string;
  incantation: string;
  element: Element;
  effect: SpellEffect;
  glyph: Point[];
  closed: boolean;
  hint: string;
  description: string;
}

function circle(steps = 40): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI * 2;
    points.push({ x: Math.cos(a), y: Math.sin(a) });
  }
  return points;
}

function star(): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + ((i * 2) % 5) * ((Math.PI * 2) / 5);
    points.push({ x: Math.cos(a), y: Math.sin(a) });
  }
  return points;
}

export const SPELLS: Spell[] = [
  {
    id: 'fulgur',
    name: 'ელვის შუბი',
    incantation: 'Fulgur',
    element: 'storm',
    effect: 'storm',
    glyph: [
      { x: 0.25, y: -1 },
      { x: -0.45, y: 0.05 },
      { x: 0.45, y: -0.05 },
      { x: -0.25, y: 1 },
    ],
    closed: false,
    hint: 'დახატე ელვის ზიგზაგი ზემოდან ქვემოთ.',
    description: 'ციტადელის პირველი შელოცვა. ელვას ციდან ჩამოიხმობს და მის გზაზე ყველაფერს ცისფრად ანათებს.',
  },
  {
    id: 'ignis',
    name: 'ცეცხლის ფიცი',
    incantation: 'Ignis',
    element: 'fire',
    effect: 'fire',
    glyph: [
      { x: 0, y: -1 },
      { x: 0.9, y: 0.7 },
      { x: -0.9, y: 0.7 },
      { x: 0, y: -1 },
    ],
    closed: true,
    hint: 'დახატე სამკუთხედი ერთი ხაზით.',
    description: 'ალის რკალი, რომელიც ხელისგულიდან იფრქვევა. დრაკონები ამ ნიშანს მეგობრობის ნიშნად სცნობენ.',
  },
  {
    id: 'glacies',
    name: 'ყინულის ფარი',
    incantation: 'Glacies',
    element: 'frost',
    effect: 'frost',
    glyph: [
      { x: -1, y: -0.7 },
      { x: 1, y: -0.7 },
      { x: 1, y: 0.7 },
      { x: -1, y: 0.7 },
      { x: -1, y: -0.7 },
    ],
    closed: true,
    hint: 'დახატე მართკუთხედი — ფარის ჩარჩო.',
    description: 'ჰაერს ყინულის ფირფიტებად აქცევს. მცურავი კუნძულების მეჰაერეები მას ქარიშხლის დროს იყენებენ.',
  },
  {
    id: 'vocatio',
    name: 'მოხმობის წრე',
    incantation: 'Vocatio',
    element: 'void',
    effect: 'summon',
    glyph: circle(),
    closed: true,
    hint: 'დახატე სრული წრე.',
    description: 'ხსნის პორტალს და უცნობ არსებას იხმობს. ყოველი წარმატებული მოხმობა ბესტიარში ახალ ჩანაწერს ამატებს.',
  },
  {
    id: 'umbra',
    name: 'ჩრდილის ვარსკვლავი',
    incantation: 'Umbra',
    element: 'void',
    effect: 'void',
    glyph: star(),
    closed: true,
    hint: 'დახატე ხუთქიმიანი ვარსკვლავი ერთი ხაზით.',
    description: 'აკრძალული ნიშანი. სინათლეს საკუთარ თავში ითრევს და სისხლიანი მთვარის ძალას აღვიძებს.',
  },
];
