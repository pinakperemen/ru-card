// 每天造句：从学过的词里挑一批，让他自己写成句子。
// 不判对错（自由造句没法判），只记下今天写了哪几个，第二天换新的一批。
import { BY_KEY } from './words.js';
import { governmentFor } from './government.js';
import { aspectFor } from './aspects.js';
import { formsFor } from './forms-auto.js';

export const PICK_COUNTS = [6, 8, 10, 12];
export const DEFAULT_WRITING_COUNT = 8;
const RECENT_DAYS = 3;
const KEEP_DAYS = 60;

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  let t = a >>> 0;
  return function next() {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function recentUsed(state) {
  const used = new Set();
  const days = Object.keys(state.writing || {}).sort();
  for (const d of days.slice(-RECENT_DAYS)) {
    for (const k of (state.writing[d] && state.writing[d].words) || []) used.add(k);
  }
  return used;
}

/// 挑词：忘得多的、等级低的、最近学过的优先排前面，同分用当天的日期当种子打散。
/// 这样同一天里分批一直一样，隔天又换一批。
export function pickDailyWords(state, count, day, used = recentUsed(state)) {
  const rand = mulberry32(hash(day));
  const pool = [];
  const spare = [];
  for (const k in state.cards) {
    const c = state.cards[k];
    const w = BY_KEY[k];
    if (!w || !c || !(c.seen > 0)) continue;
    const score = (c.lapses || 0) * 4 + (6 - Math.min(6, c.lv || 0)) * 2 + (c.last > Date.now() - 3 * 86400000 ? 3 : 0);
    const row = { k, score, r: rand() };
    if (used.has(k)) spare.push(row);
    else pool.push(row);
  }
  const byScore = (a, b) => (b.score - a.score) || (a.r - b.r);
  pool.sort(byScore);
  const out = pool.slice(0, count).map((x) => x.k);
  if (out.length < count) {
    spare.sort(byScore);
    for (const x of spare) {
      if (out.length >= count) break;
      out.push(x.k);
    }
  }
  return out;
}

/// 今天的这一批；没定过就定下来，定了就用存的（改词数才重排）。
export function ensureWritingPlan(state, day, count = DEFAULT_WRITING_COUNT) {
  const writing = { ...(state.writing || {}) };
  const cur = writing[day];
  const valid = cur && Array.isArray(cur.words) && cur.words.length && cur.words.every((k) => BY_KEY[k]);
  if (valid && cur.words.length === count) return state;
  const words = pickDailyWords(state, count, day);
  writing[day] = {
    words,
    done: valid ? (cur.done || []).filter((k) => words.includes(k)) : [],
    ok: valid ? (cur.ok || []).filter((k) => words.includes(k)) : [],
  };
  prune(writing);
  return { ...state, writing };
}

function prune(writing) {
  const days = Object.keys(writing).sort();
  if (days.length > KEEP_DAYS) days.slice(0, days.length - KEEP_DAYS).forEach((d) => delete writing[d]);
}

export function writingPlan(state, day) {
  const cur = state.writing && state.writing[day];
  if (!cur) return null;
  const words = (cur.words || []).filter((k) => BY_KEY[k]).map((k) => BY_KEY[k]);
  return { words, done: cur.done || [], ok: cur.ok || [] };
}

export function markWriting(state, day, key, ok) {
  const writing = { ...(state.writing || {}) };
  const cur = { words: [], done: [], ok: [], ...(writing[day] || {}) };
  if (!cur.done.includes(key)) cur.done = [...cur.done, key];
  cur.ok = ok ? Array.from(new Set([...cur.ok, key])) : cur.ok.filter((k) => k !== key);
  writing[day] = cur;
  prune(writing);
  return { ...state, writing };
}

/// 一个词造句时旁边给什么提示：接什么格、体对子、以及它的例句。
export function hintsFor(word) {
  const gov = governmentFor(word.plain);
  const aspect = aspectFor(word.plain);
  return {
    government: gov || '',
    aspect: aspect && !aspect.none ? `${aspect.pair}（${aspect.pairLabel}）` : '',
    none: aspect && aspect.none ? aspect.label : '',
  };
}

/* ---------- 机器能判的那几点 ---------- */

function flat(v, out) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => flat(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => flat(x, out));
  return out;
}

export function plain(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/\u0301/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .trim();
}

/// 这个词的所有形式（原形、各格、各人称、过去时、命令式），用来检查句子里到底有没有用它。
export function formsOf(word) {
  const set = new Set([plain(word.plain)]);
  const f = formsFor(word);
  if (f) {
    for (const k of ['cases', 'present', 'past', 'imp', 'short', 'comparative']) {
      for (const x of flat(f[k], [])) {
        const p = plain(x).replace(/[^\p{L}-]/gu, '');
        if (p) set.add(p);
      }
    }
  }
  return Array.from(set);
}

/// 只判几件机器判得了的事：有没有真的用上这个词（含变形）、句首大写、够不够一句。
/// 标点不查了：现在人打字很少带句号，写正式句子时自己会加。
/// 语法对不对、用得地不地道，机器判不了，还是留给他自己念一遍。
export function checkSentence(word, input) {
  const text = String(input || '').trim();
  const tokens = plain(text).split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
  const formList = formsOf(word);
  const forms = new Set(formList);
  const hit = tokens.find((t) => forms.has(t)) || null;
  const issues = [];
  if (!tokens.length) issues.push('还没写内容。');
  else {
    if (!hit) {
      const sample = formList.filter((x) => x !== plain(word.plain)).slice(0, 3).join('、');
      issues.push(`句子里没有出现 ${word.ru} 的任何形式${sample ? `（如 ${sample}）` : ''}`);
    }
    if (!/^[\p{Lu}]/u.test(text)) issues.push('句首字母要大写。');
    if (tokens.length < 2) issues.push('只有词本身，还算不上一句。');
  }
  return { ok: !issues.length, hit, issues };
}
