// 记忆曲线与学习记录：卡片以单词本身为键（增词不会打乱进度），等级 0–6，
// 间隔 10 分钟、1、3、7、16、35、75 天。
import { WORDS, BY_KEY } from './words.js';

const KEY = 'ru-cards.v1';
const MISTAKE_V2_KEY = 'ru-cards.mistake-v2';
export const DAY = 86400000;
export const INTERVALS = [0.007, 1, 3, 7, 16, 35, 75];
export const MAX_LEVEL = INTERVALS.length - 1;
export const MISTAKE_THRESHOLD = 3;

/// 总忘的词：历史忘记次数达到阈值，且这次数还没被「练过」标记覆盖。
/// 练完只记 mistakeClearedLapses，不删 lapses；以后又忘一次会自动重新出现。
export function isMistakeCleared(card) {
  if (!card || card.lapses < MISTAKE_THRESHOLD) return false;
  if (card.mistakeCleared === false) return false;
  return card.mistakeCleared === true || (card.mistakeClearedLapses || 0) >= card.lapses;
}

/// 总忘练习完全独立：不动 lv / due / lastGrade / lapses / seen / 每日统计。
export function applyMistakePractice(state, key, grade, now = Date.now()) {
  const cards = { ...state.cards };
  const c = { lv: 0, seen: 0, lapses: 0, ...(cards[key] || {}) };
  c.mistakeSeen = (c.mistakeSeen || 0) + 1;
  c.mistakeLast = now;
  c.mistakeLastGrade = grade;
  if (grade === 'again') {
    c.mistakeWrong = (c.mistakeWrong || 0) + 1;
    c.mistakeCleared = false;
    c.mistakeClearedLapses = 0;
  } else {
    c.mistakeCleared = true;
    c.mistakeClearedLapses = c.lapses || 0;
  }
  cards[key] = c;
  return { ...state, cards };
}

export function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function defaultState() {
  return {
    v: 1,
    nextIndex: 0,
    cards: {},
    gcards: {},
    days: {},
    fav: [],
    writing: {},
    settings: { dailyNew: 30, speak: true, sound: true, reverse: false, writingCount: 8 },
  };
}

/// 旧版本按序号存卡：6 层 × 90 词。新词库把旧词放在每层前 90 个，所以
/// 旧序号 i -> 新数组的 floor(i / 90) * 600 + i % 90。
/// 这里写死两个常量，不再依赖“每层词数相同”的 TIER_SIZE。
const LEGACY_WORDS_PER_TIER = 90;
const LEGACY_NEW_WORDS_PER_TIER = 600;

function legacyWord(i) {
  if (!Number.isInteger(i) || i < 0) return null;
  const tier = Math.floor(i / LEGACY_WORDS_PER_TIER);
  const pos = i % LEGACY_WORDS_PER_TIER;
  return WORDS[tier * LEGACY_NEW_WORDS_PER_TIER + pos] || null;
}

export function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1 && raw.cards && typeof raw.nextIndex === 'number') {
      const base = defaultState();
      const cards = {};
      let legacy = false;
      for (const k in raw.cards) {
        if (/^\d+$/.test(k)) {
          legacy = true;
          const w = legacyWord(Number(k));
          if (w) cards[w.plain] = raw.cards[k];
        } else if (BY_KEY[k]) {
          cards[k] = raw.cards[k];
        }
      }

      const fav = [];
      for (const f of raw.fav || []) {
        const w = typeof f === 'number' ? legacyWord(f) : BY_KEY[f];
        if (w) fav.push(w.plain);
      }

      // 课程总是从第一个没学过的词继续；这样加词、迁移都不会留下跳过的空档。
      let nextIndex = raw.nextIndex;
      if (Object.keys(cards).length > 0 || legacy) {
        nextIndex = 0;
        while (nextIndex < WORDS.length) {
          const c = cards[WORDS[nextIndex].plain];
          if (!c || !c.seen) break;
          nextIndex += 1;
        }
      }

      const nextState = {
        ...base,
        ...raw,
        cards,
        fav,
        nextIndex: Math.max(0, Math.min(WORDS.length, nextIndex)),
        settings: { ...base.settings, ...(raw.settings || {}) },
      };

      // 一次性修正：мо́ре 的唯一 6 级是旧「总忘练习」按普通复习加上去的。
      // 总忘练习现在独立计算，这一级改为 1 级（1 天），并清掉那次练习留下的评分/绿色。
      try {
        if (!localStorage.getItem(MISTAKE_V2_KEY)) {
          const sea = nextState.cards['море'];
          if (sea) {
            sea.lv = 1;
            sea.due = Date.now() + INTERVALS[1] * DAY;
            delete sea.lastGrade;
            delete sea.last;
            sea.mistakeSeen = 0;
            sea.mistakeWrong = 0;
            sea.mistakeCleared = false;
            sea.mistakeClearedLapses = 0;
            delete sea.mistakeLast;
            delete sea.mistakeLastGrade;
          }
          localStorage.setItem(MISTAKE_V2_KEY, '1');
        }
      } catch {}

      return nextState;
    }
  } catch {}
  return defaultState();
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

export function pruneDays(days) {
  const keys = Object.keys(days).sort();
  if (keys.length > 420) keys.slice(0, keys.length - 420).forEach((k) => delete days[k]);
  return days;
}

/// 到期多时一次处理多少张：40 张起步，按到期量放大到最多 80 张。
/// 多出来的既不能悄悄顺延，也不能一次压给孩子，首页和结束页都会明说。
export const REVIEW_FLOOR = 40;
export const REVIEW_CEIL = 80;

export function reviewBatch(dueCount) {
  if (!Number.isFinite(dueCount) || dueCount <= 0) return 0;
  if (dueCount <= REVIEW_FLOOR) return dueCount;
  return Math.min(REVIEW_CEIL, Math.max(REVIEW_FLOOR, Math.ceil(dueCount * 0.6)));
}

/// 打完一张卡：更新等级、下次到期时间和当日统计。
/// 惩罚只记在 lapses 上：忘记不会把等级打回 0，等级只由「记住」向前推进；
/// 「模糊」按当前等级取间隔，不会从 0 直接跳到 1。
export function applyRating(state, key, grade, isNew, reverse = false, now = Date.now()) {
  const cards = { ...state.cards };
  const c = { lv: 0, seen: 0, lapses: 0, ...(cards[key] || {}) };
  if (grade === 'again') {
    c.due = now + 10 * 60000;
    c.lapses = (c.lapses || 0) + 1;
    // 普通复习又忘：总忘词重新回到待练。
    c.mistakeCleared = false;
    c.mistakeClearedLapses = 0;
  } else if (grade === 'hard') {
    c.due = now + INTERVALS[Math.max(0, Math.min(MAX_LEVEL, c.lv))] * DAY;
  } else {
    // 反向卡（中→俄）更难，答对一次多升一级；正向照旧。
    c.lv = Math.min(MAX_LEVEL, c.lv + (reverse ? 2 : 1));
    c.due = now + INTERVALS[c.lv] * DAY;
  }
  c.seen = (c.seen || 0) + 1;
  c.last = now;
  c.lastGrade = grade;
  cards[key] = c;

  const days = { ...state.days };
  const k = dayKey(new Date(now));
  const d = { n: 0, r: 0, ok: 0, ...(days[k] || {}) };
  if (isNew) d.n += 1;
  else d.r += 1;
  if (grade !== 'again') d.ok += 1;
  days[k] = d;

  return { ...state, cards, days: pruneDays(days) };
}

/// 到期的卡（单词键），最早到期的排前面。
export function dueKeys(state, now = Date.now()) {
  return Object.keys(state.cards)
    .filter((k) => state.cards[k] && state.cards[k].due <= now)
    .sort((a, b) => state.cards[a].due - state.cards[b].due);
}

export function streakOf(days) {
  const d = new Date();
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days[dayKey(d)]) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function learnedCount(state) {
  let n = 0;
  for (const k in state.cards) if (state.cards[k].seen > 0) n += 1;
  return n;
}

export function masteredCount(state) {
  let n = 0;
  for (const k in state.cards) if (state.cards[k].lv >= 5) n += 1;
  return n;
}

/// 最近 n 天（含今天），用来画小柱状图。
export function recentDays(state, n = 7) {
  const out = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  for (let i = n - 1; i >= 0; i -= 1) {
    const day = new Date(d);
    day.setDate(d.getDate() - i);
    const key = dayKey(day);
    const s = state.days[key];
    out.push({ key, date: day, n: s ? s.n || 0 : 0, r: s ? s.r || 0 : 0 });
  }
  return out;
}

/// 三档评分之后，下次复习的间隔文案。
export function nextGap(grade, lv = 0, reverse = false) {
  if (grade === 'again') return '10 分钟后';
  if (grade === 'hard') {
    const days = INTERVALS[Math.max(0, Math.min(MAX_LEVEL, lv))];
    return days < 1 ? `${Math.round(days * 24 * 60)} 分钟后` : `${days} 天后`;
  }
  const days = INTERVALS[Math.min(MAX_LEVEL, lv + (reverse ? 2 : 1))];
  return days < 1 ? '10 分钟后' : `${days} 天后`;
}
