// 语法卡的记忆曲线：和单词卡同一套间隔，但单独存、单独算，不占每天三十个新词。
import { GRAMMAR, GRAMMAR_BY_ID, GRAMMAR_PER_DAY } from './grammar.js';
import { levelOf } from './grammar-levels.js';
import { DAY, INTERVALS, MAX_LEVEL, dayKey, pruneDays } from './store.js';
import { learnedSet, isCardUnlocked } from './grammar-prereq.js';

export { GRAMMAR_PER_DAY };

export function dueGrammar(state, now = Date.now(), level = 'all') {
  const cards = state.gcards || {};
  return Object.keys(cards)
    .filter((id) => {
      const g = GRAMMAR_BY_ID[id];
      return g && cards[id].due <= now && (level === 'all' || levelOf(g) === level);
    })
    .sort((a, b) => cards[a].due - cards[b].due);
}

export function grammarSeen(state, level = 'all') {
  let n = 0;
  for (const id in state.gcards) {
    const g = GRAMMAR_BY_ID[id];
    if (state.gcards[id].seen > 0 && g && (level === 'all' || levelOf(g) === level)) n += 1;
  }
  return n;
}

/// 还没学过的语法卡，按顺序取 limit 张；可只取某个级别。
/// 只有“要用到的词都学过了”的卡才放出来，没学过的动词不提前考。
export function grammarNewIds(state, limit, level = 'all') {
  const out = [];
  const learned = learnedSet(state);
  for (const g of GRAMMAR) {
    if (out.length >= limit) break;
    if (level !== 'all' && levelOf(g) !== level) continue;
    const c = state.gcards[g.id];
    if (!c || !c.seen) {
      if (isCardUnlocked(g, learned)) out.push(g.id);
    }
  }
  return out;
}

/// 当前进度下，还有多少张没学过的卡已经是可学的。
export function unlockedNewCount(state, level = 'all') {
  const learned = learnedSet(state);
  let n = 0;
  for (const g of GRAMMAR) {
    if (level !== 'all' && levelOf(g) !== level) continue;
    const c = state.gcards[g.id];
    if ((!c || !c.seen) && isCardUnlocked(g, learned)) n += 1;
  }
  return n;
}

export function applyGrammarRating(state, id, grade, isNew, now = Date.now()) {
  const gcards = { ...state.gcards };
  const c = { lv: 0, seen: 0, lapses: 0, ...(gcards[id] || {}) };
  // 与单词卡一致：忘记只记 lapses，不回退等级；模糊按当前等级的间隔。
  if (grade === 'again') {
    c.due = now + 10 * 60000;
    c.lapses = (c.lapses || 0) + 1;
  } else if (grade === 'hard') {
    c.due = now + INTERVALS[Math.max(0, Math.min(MAX_LEVEL, c.lv))] * DAY;
  } else {
    c.lv = Math.min(MAX_LEVEL, c.lv + 1);
    c.due = now + INTERVALS[c.lv] * DAY;
  }
  c.seen = (c.seen || 0) + 1;
  c.last = now;
  gcards[id] = c;

  const days = { ...state.days };
  const k = dayKey(new Date(now));
  const d = { g: 0, gn: 0, gr: 0, gok: 0, ...(days[k] || {}) };
  d.g += 1;
  if (isNew) d.gn += 1;
  else d.gr += 1;
  if (grade !== 'again') d.gok += 1;
  days[k] = d;

  return { ...state, gcards, days: pruneDays(days) };
}
