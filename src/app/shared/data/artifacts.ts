export type Rarity = 'common' | 'rare' | 'legendary';

export interface Artifact {
  id: string;
  name: string;
  rarity: Rarity;
  glyph: 'flask' | 'coil' | 'seed' | 'shard' | 'lantern' | 'scale' | 'eye' | 'crown';
  description: string;
  source: string;
}

export const ARTIFACTS: Artifact[] = [
  {
    id: 'novice-flask',
    name: 'მოსწავლის კოლბა',
    rarity: 'common',
    glyph: 'flask',
    description: 'ცარიელი კოლბა სპილენძის თავსახურით. ყველა ალქიმიკოსი აქედან იწყებს.',
    source: 'საწყისი ნივთი',
  },
  {
    id: 'drake-scale',
    name: 'დრაკონის ქერცლი',
    rarity: 'common',
    glyph: 'scale',
    description: 'თბილი, ჯერ კიდევ ფეთქავს. ციტადელის კარიბჭესთან იპოვე.',
    source: 'საწყისი ნივთი',
  },
  {
    id: 'storm-coil',
    name: 'ქარიშხლის სპირალი',
    rarity: 'rare',
    glyph: 'coil',
    description: 'სპილენძის მავთული, რომელშიც ელვაა დამწყვდეული.',
    source: 'სპილენძის ციტადელში მოგზაურობა',
  },
  {
    id: 'ash-seed',
    name: 'ნაცრის თესლი',
    rarity: 'common',
    glyph: 'seed',
    description: 'ერთი მარცვალი ალისფერი ხორბლისა. ამბობენ, ქვაზეც ამოვა.',
    source: 'ნაცრის ველებში მოგზაურობა',
  },
  {
    id: 'sky-shard',
    name: 'ცის ნამსხვრევი',
    rarity: 'rare',
    glyph: 'shard',
    description: 'მცურავი კუნძულის კრისტალი. ხელში ოდნავ ზემოთ მიიწევს.',
    source: 'მცურავ კუნძულებზე მოგზაურობა',
  },
  {
    id: 'lantern-of-oaths',
    name: 'ფიცის ფარანი',
    rarity: 'rare',
    glyph: 'lantern',
    description: 'მისი ალი ტყუილის გაგონებისას ლურჯდება.',
    source: 'ნაკვერჩხლის ბაზარში მოგზაურობა',
  },
  {
    id: 'moon-eye',
    name: 'მთვარის თვალი',
    rarity: 'legendary',
    glyph: 'eye',
    description: 'ალისფერი ქვა, რომელიც სიბნელეში გიყურებს.',
    source: 'ჩრდილის ვარსკვლავის შელოცვა',
  },
  {
    id: 'wyrm-crown',
    name: 'ვეშაპის გვირგვინი',
    rarity: 'legendary',
    glyph: 'crown',
    description: 'ბოძებულია მას, ვინც ბესტიარის ყველა არსება იპოვა.',
    source: 'ყველა არსების აღმოჩენა',
  },
];

export const STARTING_ARTIFACTS = ['novice-flask', 'drake-scale'];

export const GLYPH_PATHS: Record<Artifact['glyph'], string> = {
  flask: 'M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9',
  coil: 'M12 2v3M8 6c0-1 8-1 8 0s-8 1-8 2 8 1 8 2-8 1-8 2 8 1 8 2-8 1-8 2 8 1 8 2M12 19v3',
  seed: 'M12 21c-4-3-6-7-6-11a6 6 0 0 1 12 0c0 4-2 8-6 11zM12 21V9',
  shard: 'M12 2l5 7-2 13h-6L7 9zM7 9h10M12 2v20',
  lantern: 'M9 4h6M12 2v2M7 7h10l-1 12H8zM12 10c1.5 2 1.5 4 0 6-1.5-2-1.5-4 0-6zM6 21h12',
  scale: 'M12 3c5 3 7 7 7 11a7 7 0 0 1-14 0c0-4 2-8 7-11zM12 7v14M8 12l4 3 4-3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  crown: 'M3 18h18M4 18l-1-10 5 4 4-7 4 7 5-4-1 10M12 13v2',
};
