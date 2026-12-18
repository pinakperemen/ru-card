// 闭卷小测（无提示独立回忆）：两个方向分开记，不改 SRS 的 lv / due。
import { WORDS, BY_KEY } from './words.js';

export const INDEP_DIRS = [
  { id: 'r2c', label: '俄→中', short: '俄语→汉语' },
  { id: 'c2r', label: '中→俄', short: '汉语→俄语' },
];
export const INDEP_INTERVALS = [1, 7, 30];
export const INDEP_MIN_LEARNED_DAYS = 1;
export const INDEP_SAMPLE_MIN = 5;
export const DAY = 86400000;

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function normalizeDir(d) {
  const src = d && typeof d === 'object' ? d : {};
  return {
    seen: num(src.seen),
    right: num(src.right),
    wrong: num(src.wrong),
    last: num(src.last),
    lastGrade: src.lastGrade === 'right' || src.lastGrade === 'wrong' ? src.lastGrade : '',
    streak: num(src.streak),
    lastIntervalDays: num(src.lastIntervalDays),
  };
}

export function getIndep(card, dir) {
  return normalizeDir(card && card.indep && card.indep[dir]);
}

export function normalizeIndep(indep) {
  if (!indep || typeof indep !== 'object') return null;
  const out = {};
  for (const { id } of INDEP_DIRS) {
    if (indep[id] && typeof indep[id] === 'object') out[id] = normalizeDir(indep[id]);
  }
  return Object.keys(out).length ? out : null;
}

function dayKeyOf(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function sameDay(a, b) {
  if (!a || !b) return false;
  return dayKeyOf(a) === dayKeyOf(b);
}

function nextIntervalDays(streak) {
  if (streak <= 1) return INDEP_INTERVALS[0];
  if (streak === 2) return INDEP_INTERVALS[1];
  return INDEP_INTERVALS[2];
}

/// 记一次独立作答。提示过的、同词同方向今天已经记过的，都不计入。
/// 只写 card.indep，不动 lv / due / last / seen / lapses。
export function recordIndep(state, key, dir, right, { hintUsed = false, now = Date.now() } = {}) {
  if (hintUsed) return state;
  const cards = state.cards || {};
  const card = cards[key];
  if (!card || !BY_KEY[key]) return state;
  const prev = getIndep(card, dir);
  // 同一词同一方向同一天只记第一次。
  if (prev.last && sameDay(prev.last, now)) return state;
  const next = {
    seen: prev.seen + 1,
    right: prev.right + (right ? 1 : 0),
    wrong: prev.wrong + (right ? 0 : 1),
    last: now,
    lastGrade: right ? 'right' : 'wrong',
    streak: right ? prev.streak + 1 : 0,
    lastIntervalDays: 1,
  };
  next.lastIntervalDays = right ? nextIntervalDays(next.streak) : 1;
  const indep = { ...(card.indep || {}), [dir]: next };
  return {
    ...state,
    cards: { ...cards, [key]: { ...card, indep } },
  };
}

export function indepNextDue(card, dir, now = Date.now()) {
  const d = getIndep(card, dir);
  if (!d.last) return 0; // 从没测过：按学过的条件到期
  const interval = d.lastIntervalDays || 1;
  return d.last + interval * DAY;
}

/// 抽词池：已学过、至少隔 1 天；同方向今天没测过；按 1/7/30 天间隔到期。
export function quizPool(state, dir, now = Date.now()) {
  const cards = state.cards || {};
  const dayCutoff = now - INDEP_MIN_LEARNED_DAYS * DAY;
  const out = [];
  for (const k in cards) {
    const c = cards[k];
    const w = BY_KEY[k];
    if (!c || !w || !(c.seen > 0)) continue;
    if (!(c.last > 0) || c.last > dayCutoff) continue;
    const d = getIndep(c, dir);
    if (d.last && sameDay(d.last, now)) continue;
    const due = indepNextDue(c, dir, now);
    if (d.last && due > now) continue;
    out.push({
      key: k,
      dir,
      due,
      overdue: d.last ? now - due : now - (c.last || 0),
      never: !d.last,
    });
  }
  // 先抽从来没测过的，再按逾期时间从长到短。
  out.sort((a, b) => {
    if (a.never !== b.never) return a.never ? -1 : 1;
    return b.overdue - a.overdue;
  });
  return out;
}

function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/// 组一份小测：方向 r2c / c2r / mixed；题量 10–20。
export function buildQuiz(state, dir, count = 15, now = Date.now()) {
  const n = Math.max(10, Math.min(20, Number(count) || 15));
  if (dir !== 'mixed') {
    const pool = quizPool(state, dir, now);
    const picked = shuffle(pool.slice(0, Math.max(n * 2, n))).slice(0, n);
    return picked.map((p) => ({ key: p.key, dir }));
  }
  const r2c = shuffle(quizPool(state, 'r2c', now));
  const c2r = shuffle(quizPool(state, 'c2r', now));
  const half = Math.ceil(n / 2);
  const qs = [];
  const used = new Set();
  const take = (pool, d, limit) => {
    let got = 0;
    for (const p of pool) {
      if (got >= limit) break;
      if (used.has(p.key)) continue;
      used.add(p.key);
      qs.push({ key: p.key, dir: d });
      got += 1;
    }
    return got;
  };
  take(r2c, 'r2c', half);
  take(c2r, 'c2r', n - qs.length);
  if (qs.length < n) {
    // 一边不够时用另一边补；允许同一词在两个方向各出现一次。
    take(r2c, 'r2c', n - qs.length);
    take(c2r, 'c2r', n - qs.length);
  }
  return shuffle(qs).slice(0, n);
}

export function indepStats(state, dir) {
  const cards = state.cards || {};
  let seen = 0; let right = 0; let wrong = 0; let last = 0;
  for (const k in cards) {
    const d = getIndep(cards[k], dir);
    seen += d.seen;
    right += d.right;
    wrong += d.wrong;
    if (d.last > last) last = d.last;
  }
  const rate = seen ? Math.round((right / seen) * 100) : 0;
  return {
    dir,
    seen,
    right,
    wrong,
    rate,
    last,
    enough: seen >= INDEP_SAMPLE_MIN,
  };
}

export function indepTotals(state) {
  const r2c = indepStats(state, 'r2c');
  const c2r = indepStats(state, 'c2r');
  const seen = r2c.seen + c2r.seen;
  const right = r2c.right + c2r.right;
  const wrong = r2c.wrong + c2r.wrong;
  const last = Math.max(r2c.last, c2r.last);
  return {
    r2c, c2r, seen, right, wrong, last,
    rate: seen ? Math.round((right / seen) * 100) : 0,
    enough: seen >= INDEP_SAMPLE_MIN,
  };
}

/// 校验输入：忽略大小写、重音符号，ё 与 е 等价。
export function plainAnswer(text) {
  return String(text || '')
    .normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
    .toLowerCase().replace(/ё/g, 'е')
    .replace(/[.,!?;:«»"'()]/g, '')
    .replace(/\s+/g, ' ').trim();
}

export function checkRussian(text, word) {
  const a = plainAnswer(text);
  const b = plainAnswer(word.plain);
  return Boolean(a) && a === b;
}

export function checkChinese(text, zh) {
  const raw = String(text || '').trim();
  if (!raw) return false;
  const norm = (s) => String(s || '').replace(/[\s，,；;。.！!？?、]/g, '');
  const a = norm(raw);
  const full = norm(zh);
  if (!a) return false;
  if (a === full) return true;
  const parts = String(zh || '').split(/[；;，,、/]/).map(norm).filter(Boolean);
  if (parts.includes(a)) return true;
  // 用户输入了主要义项之一（如「房子」对「房子；家」）算对。
  return parts.some((p) => p.length >= 2 && (p === a || (a.length >= 2 && p.includes(a))));
}

/// 输入里带了重音但重音位置不对：仍然算对，只提示。
export function wrongStressNote(input, word) {
  const s = String(input || '');
  if (!/\u0301/.test(s)) return '';
  const pos = (str) => {
    const chars = [...str.normalize('NFC')];
    let idx = 0; let acc = false;
    for (const ch of chars) {
      if (ch === '\u0301') { acc = true; continue; }
      if (acc) return idx;
      idx += 1;
    }
    return -1;
  };
  const want = pos(word.ru);
  const got = pos(s);
  if (want >= 0 && got >= 0 && want !== got) return word.ru;
  return '';
}

export function fmtIndepDay(ms) {
  if (!ms) return '—';
  return dayKeyOf(ms);
}
