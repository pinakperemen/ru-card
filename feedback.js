// 反馈与错词本：全部离线，只存这台设备。
// 反馈先在本机存草稿，用户预览后自己选择复制 / 系统分享 / 邮件发出。
import { VERSION } from './version.js';
import { BY_KEY, TIERS } from './words.js';
import { isMistakeCleared, MISTAKE_THRESHOLD } from './store.js';
import { getIndep } from './indep.js';

export const FEEDBACK_EMAIL = '3358616091@qq.com';
export const FEEDBACK_TYPES = ['重音', '翻译', '例句', '语法', '阅读不顺', '功能建议', '其他'];
export const READING_VERDICTS = [
  ['easy', '读得顺'],
  ['hard', '有点难'],
  ['more', '想要更多例句'],
];
export const READING_VERDICT_LABEL = Object.fromEntries(READING_VERDICTS);

const KEY = 'ru-cards.feedback-v1';

function emptyStore() {
  return { v: 1, drafts: {}, reading: {} };
}

function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw || typeof raw !== 'object') return emptyStore();
    return {
      v: 1,
      drafts: raw.drafts && typeof raw.drafts === 'object' ? raw.drafts : {},
      reading: raw.reading && typeof raw.reading === 'object' ? raw.reading : {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* 存不下就算了，内容还在当前页面里 */
  }
}

export function ctxKey(ctx) {
  const c = ctx || {};
  return [c.module || '', c.page || '', c.wordKey || '', c.articleId || ''].join('|');
}

export function loadDraft(key) {
  return readStore().drafts[key] || null;
}

export function saveDraft(key, draft) {
  const store = readStore();
  store.drafts[key] = draft;
  writeStore(store);
}

export function deleteDraft(key) {
  const store = readStore();
  delete store.drafts[key];
  writeStore(store);
}

export function loadReadingFeedback() {
  return readStore().reading || {};
}

export function saveReadingFeedback(articleId, entry) {
  const store = readStore();
  store.reading[articleId] = {
    articleId,
    day: entry.day || '',
    title: entry.title || '',
    verdict: entry.verdict || '',
    text: entry.text || '',
    updatedAt: Date.now(),
    version: VERSION,
  };
  writeStore(store);
  return store.reading[articleId];
}

export function feedbackCounts() {
  const store = readStore();
  return {
    drafts: Object.keys(store.drafts).length,
    reading: Object.keys(store.reading).length,
  };
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function fmtTime(ms) {
  const d = new Date(ms || Date.now());
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtDay(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/// 反馈正文：只放用户看到并确认的内容，不自动附带学习记录。
export function buildFeedbackText({ ctx, type, text, contact, now = Date.now() }) {
  const c = ctx || {};
  const lines = ['【俄语单词卡反馈】', `版本：${VERSION}`, `时间：${fmtTime(now)}`];
  if (c.module) lines.push(`模块：${c.module}`);
  if (c.page) lines.push(`页面：${c.page}`);
  if (c.wordKey) lines.push(`词条：${c.wordRu || c.wordKey}（${c.wordKey}）`);
  if (c.articleId) {
    const article = `Day ${c.articleDay || '?'} · ${c.articleTitle || ''}（${c.articleId}）`;
    lines.push(`文章：${article}`);
  }
  lines.push(`类型：${type || '未选'}`);
  lines.push('说明：');
  lines.push((text || '').trim() || '（空）');
  lines.push(`联系方式：${(contact || '').trim() || '未填'}`);
  lines.push('—— 只发送以上内容，不包含学习记录。');
  return lines.join('\n');
}

export function buildMailto(text, type) {
  const subject = `俄语单词卡反馈 · ${type || '未选类型'} · ${VERSION}`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

function cardOfMistake(state, key) {
  const c = state.cards[key];
  const w = BY_KEY[key];
  if (!c || !w) return null;
  const tier = TIERS[w.tier];
  return {
    word: {
      ru: w.ru,
      plain: w.plain,
      zh: w.zh || '',
      posLabel: w.posLabel || '',
      tier: w.tier,
      tierName: tier ? tier.name : '',
      tierCode: tier ? tier.code : '',
    },
    lapses: c.lapses || 0,
    mistakeSeen: c.mistakeSeen || 0,
    mistakeWrong: c.mistakeWrong || 0,
    mistakeLast: c.mistakeLast || 0,
    mistakeLastGrade: c.mistakeLastGrade || '',
    mistakeCleared: isMistakeCleared(c),
    mistakeClearedLapses: c.mistakeClearedLapses || 0,
    seen: c.seen || 0,
    lv: c.lv || 0,
    last: c.last || 0,
    lastGrade: c.lastGrade || '',
    due: c.due || 0,
    indep: { r2c: getIndep(c, 'r2c'), c2r: getIndep(c, 'c2r') },
  };
}

export function wrongbookEntries(state) {
  const cards = (state && state.cards) || {};
  return Object.keys(cards)
    .filter((k) => BY_KEY[k] && (cards[k].lapses || 0) >= MISTAKE_THRESHOLD)
    .sort((a, b) => (cards[b].lapses || 0) - (cards[a].lapses || 0))
    .map((k) => cardOfMistake(state, k))
    .filter(Boolean);
}

export function wrongbookJson(state, date = new Date()) {
  return JSON.stringify({
    app: 'ru-cards',
    kind: 'mistake-book',
    format: 1,
    version: VERSION,
    exportedAt: date.toISOString(),
    threshold: MISTAKE_THRESHOLD,
    mistakes: wrongbookEntries(state),
    readingFeedback: Object.values(loadReadingFeedback()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
  }, null, 2);
}

/// CSV 简表：一行一个错词，方便用 Excel / Numbers 看。
export function wrongbookCsv(state) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = [['单词', '中文', '等级', '忘记次数', '错词练习次数', '最近一次', '是否已清掉']];
  for (const m of wrongbookEntries(state)) {
    rows.push([
      m.word.ru,
      m.word.zh,
      m.lv,
      m.lapses,
      m.mistakeSeen,
      fmtDay(m.mistakeLast || m.last),
      m.mistakeCleared ? '是' : '否',
    ]);
  }
  return `\uFEFF${rows.map((r) => r.map(esc).join(',')).join('\n')}\n`;
}

function versionTag() {
  return String(VERSION).replace(/\s+/g, '');
}

function stamp(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

export function wrongbookFileName(ext, date = new Date()) {
  return `ru-cards-错词本-${versionTag()}-${stamp(date)}.${ext}`;
}
