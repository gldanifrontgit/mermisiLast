import { MetalKind, ShieldShape } from '../../core/state/game-state.service';

export type Segment = [number, number, number, number];

export interface RuneDef {
  id: string;
  name: string;
  segments: Segment[];
}

export const RUNES: RuneDef[] = [
  { id: 'ember', name: 'ნაკვერჩხალი', segments: [[0, -0.7, 0, 0.7], [0, -0.7, 0.45, -0.25], [0, -0.1, 0.45, 0.35]] },
  { id: 'storm', name: 'ქარიშხალი', segments: [[0.25, -0.75, -0.25, 0], [-0.25, 0, 0.25, 0], [0.25, 0, -0.25, 0.75]] },
  { id: 'moon', name: 'მთვარე', segments: [[-0.4, -0.6, 0.4, 0.6], [0.4, -0.6, -0.4, 0.6], [0, -0.75, 0, 0.75]] },
  { id: 'gate', name: 'ბჭე', segments: [[-0.4, -0.7, -0.4, 0.7], [0.4, -0.7, 0.4, 0.7], [-0.4, -0.1, 0.4, 0.3]] },
  { id: 'wyrm', name: 'ვეშაპი', segments: [[-0.45, 0.7, 0, -0.7], [0, -0.7, 0.45, 0.7], [-0.25, 0.1, 0.25, 0.1]] },
  { id: 'eye', name: 'თვალი', segments: [[-0.5, 0, 0, -0.5], [0, -0.5, 0.5, 0], [0.5, 0, 0, 0.5], [0, 0.5, -0.5, 0]] },
  { id: 'chain', name: 'ჯაჭვი', segments: [[-0.45, -0.6, 0.45, 0.6], [-0.45, 0.6, 0.45, -0.6], [-0.45, -0.6, -0.45, 0.6]] },
  { id: 'crown', name: 'გვირგვინი', segments: [[-0.5, 0.5, 0.5, 0.5], [-0.5, 0.5, -0.5, -0.4], [0.5, 0.5, 0.5, -0.4], [-0.5, -0.4, 0, 0.1], [0, 0.1, 0.5, -0.4]] },
];

export const SHAPES: { id: ShieldShape; name: string }[] = [
  { id: 'heater', name: 'რაინდული' },
  { id: 'round', name: 'მრგვალი' },
  { id: 'kite', name: 'გრძელი' },
];

export const METALS: { id: MetalKind; name: string; color: number; roughness: number; metalness: number }[] = [
  { id: 'iron', name: 'რკინა', color: 0x9aa0a8, roughness: 0.42, metalness: 1 },
  { id: 'copper', name: 'სპილენძი', color: 0xc07a3a, roughness: 0.32, metalness: 1 },
  { id: 'gold', name: 'ოქრო', color: 0xe0b04a, roughness: 0.26, metalness: 1 },
  { id: 'obsidian', name: 'ობსიდიანი', color: 0x221a20, roughness: 0.12, metalness: 0.3 },
];

export const ENAMELS: { id: string; name: string; color: number }[] = [
  { id: 'blood', name: 'სისხლი', color: 0x7a0b14 },
  { id: 'midnight', name: 'შუაღამე', color: 0x101a34 },
  { id: 'ember', name: 'ალი', color: 0xa83a0e },
  { id: 'verdigris', name: 'ჟანგი', color: 0x2f6b5e },
  { id: 'bone', name: 'ძვალი', color: 0xcfc3ad },
];

export function hex(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}
