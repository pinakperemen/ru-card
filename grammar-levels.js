import { GRAMMAR } from './grammar.js';

export const LEVELS = ['A1', 'A2', 'B1', 'B2'];

// 级别按卡片所属范围给；新卡如果自带 level，以卡上的为准。
export function levelOf(card) {
  if (card?.level) return card.level;
  const id = card?.id || '';
  const n = Number(id.slice(1)) || 0;
  if (id.startsWith('p')) {
    if (n <= 8) return 'A1';
    if (n <= 30) return 'A2';
    if (n <= 56) return 'B1';
    return 'B2';
  }
  if (id.startsWith('c')) return n <= 12 ? 'A1' : 'A2';
  if (id.startsWith('v')) return n <= 12 ? 'A1' : 'A2';
  if (id.startsWith('g')) return n <= 12 ? 'A2' : 'B1';
  if (id.startsWith('r')) return 'B1';
  if (id.startsWith('b')) return 'B2';
  if (id.startsWith('a')) return n <= 15 ? 'A1' : 'A2';
  return 'A2';
}

export function cardsAtLevel(level) {
  if (!level || level === 'all') return GRAMMAR;
  return GRAMMAR.filter((g) => levelOf(g) === level);
}
