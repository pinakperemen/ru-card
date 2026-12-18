// 进度备份：导出成一个小文件存到「文件」里，换手机或清缓存前先导一份。
// 导出两种：JSON（原样恢复）、CSV（人看得懂的表格）。
// 导入时可以选择「覆盖」或「合并」；合并按每张卡的最后复习时间取新的那条。
import { VERSION } from './version.js';
import { WORDS, BY_KEY } from './words.js';
import { normalizeIndep, getIndep } from './indep.js';

const APP = 'ru-cards';
const FORMAT = 1;

function stamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/// 版本号里带空格（например «января 28»），文件名里换成不带空格的写法。
function versionTag() {
  return String(VERSION).replace(/\s+/g, '');
}

export function exportFileName(ext, date = new Date()) {
  return `ru-cards-进度-${versionTag()}-${stamp(date)}.${ext}`;
}

export function buildExport(state, date = new Date()) {
  return {
    app: APP,
    format: FORMAT,
    version: VERSION,
    exportedAt: date.toISOString(),
    state,
  };
}

export function exportJson(state, date = new Date()) {
  return JSON.stringify(buildExport(state, date));
}

/// 表格：一行一个学过的词，给 Excel / Numbers 打开看。
export function exportCsv(state, date = new Date()) {
  const head = ['单词', '中文', '等级', '下次复习', '忘记次数', '学于', '最近评分', '无提示俄中次数', '无提示俄中答对', '无提示中俄次数', '无提示中俄答对'];
  const rows = [head];
  const cards = state.cards || {};
  const keys = Object.keys(cards)
    .filter((k) => BY_KEY[k] && cards[k] && cards[k].seen > 0)
    .sort((a, b) => (cards[b].due || 0) - (cards[a].due || 0));
  const day = (ms) => {
    if (!ms) return '';
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const grade = { again: '忘记', hard: '模糊', good: '记住' };
  for (const k of keys) {
    const c = cards[k];
    const w = BY_KEY[k];
    rows.push([
      w.ru || k,
      w.zh || '',
      c.lv ?? 0,
      day(c.due),
      c.lapses || 0,
      day(c.last),
      grade[c.lastGrade] || '',
      getIndep(c, 'r2c').seen,
      getIndep(c, 'r2c').right,
      getIndep(c, 'c2r').seen,
      getIndep(c, 'c2r').right,
    ]);
  }
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM 让 Excel 认出 UTF-8，不然中文会乱码。
  return `\uFEFF${rows.map((r) => r.map(esc).join(',')).join('\n')}\n`;
}

/// 把导入进来的数据收拾干净：只留词库里有的词，重算课程进度。
export function sanitizeState(raw) {
  const base = {
    v: 1,
    nextIndex: 0,
    cards: {},
    gcards: {},
    days: {},
    fav: [],
    settings: { dailyNew: 30, speak: true, sound: true, reverse: false, writingCount: 8 },
    writing: {},
  };
  const src = raw && typeof raw === 'object' ? raw : {};
  const cards = {};
  for (const k in src.cards || {}) {
    if (!BY_KEY[k]) continue;
    const c = src.cards[k];
    if (!c || typeof c !== 'object') continue;
    cards[k] = {
      lv: Math.max(0, Math.min(6, Number(c.lv) || 0)),
      seen: Math.max(0, Number(c.seen) || 0),
      lapses: Math.max(0, Number(c.lapses) || 0),
      due: Number(c.due) || 0,
      last: Number(c.last) || 0,
      ...(c.lastGrade ? { lastGrade: c.lastGrade } : {}),
      ...(c.mistakeSeen ? { mistakeSeen: Number(c.mistakeSeen) || 0 } : {}),
      ...(c.mistakeWrong ? { mistakeWrong: Number(c.mistakeWrong) || 0 } : {}),
      ...(c.mistakeLast ? { mistakeLast: Number(c.mistakeLast) || 0 } : {}),
      ...(c.mistakeLastGrade ? { mistakeLastGrade: c.mistakeLastGrade } : {}),
      ...(typeof c.mistakeCleared === 'boolean' ? { mistakeCleared: c.mistakeCleared } : {}),
      ...(c.mistakeClearedLapses ? { mistakeClearedLapses: Number(c.mistakeClearedLapses) || 0 } : {}),
      ...(normalizeIndep(c.indep) ? { indep: normalizeIndep(c.indep) } : {}),
    };
  }
  const gcards = {};
  for (const k in src.gcards || {}) {
    const c = src.gcards[k];
    if (!c || typeof c !== 'object') continue;
    gcards[k] = {
      lv: Math.max(0, Math.min(6, Number(c.lv) || 0)),
      seen: Math.max(0, Number(c.seen) || 0),
      lapses: Math.max(0, Number(c.lapses) || 0),
      due: Number(c.due) || 0,
      last: Number(c.last) || 0,
      ...(c.lastGrade ? { lastGrade: c.lastGrade } : {}),
    };
  }
  const days = {};
  for (const k in src.days || {}) {
    const d = src.days[k];
    if (!d || typeof d !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    days[k] = {
      n: Math.max(0, Number(d.n) || 0),
      r: Math.max(0, Number(d.r) || 0),
      ok: Math.max(0, Number(d.ok) || 0),
      gn: Math.max(0, Number(d.gn) || 0),
    };
  }
  const fav = (Array.isArray(src.fav) ? src.fav : []).filter((k) => BY_KEY[k]);
  const settings = { ...base.settings };
  for (const k of ['dailyNew', 'speak', 'sound', 'reverse', 'writingCount']) {
    if (src.settings && typeof src.settings[k] !== 'undefined') settings[k] = src.settings[k];
  }

  // 课程从头找第一个没学过的词，跟 loadState 的规则一致。
  let nextIndex = 0;
  if (Object.keys(cards).length) {
    while (nextIndex < WORDS.length) {
      const c = cards[WORDS[nextIndex].plain];
      if (!c || !c.seen) break;
      nextIndex += 1;
    }
  }

  const writing = {};
  for (const k in src.writing || {}) {
    const d = src.writing[k];
    if (!d || typeof d !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    const words = (Array.isArray(d.words) ? d.words : []).filter((w) => BY_KEY[w]);
    if (!words.length) continue;
    writing[k] = {
      words,
      done: (Array.isArray(d.done) ? d.done : []).filter((w) => words.includes(w)),
      ok: (Array.isArray(d.ok) ? d.ok : []).filter((w) => words.includes(w)),
    };
  }

  return { ...base, cards, gcards, days, fav, nextIndex, settings, writing };
}

/// 读一个导入文件。返回 { ok } 或 { ok:false, error }。
export function parseImport(text) {
  let obj;
  try {
    obj = JSON.parse(String(text || '').replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, error: '这不是一个 JSON 文件。' };
  }
  const payload = obj && obj.app === APP ? obj.state : obj;
  if (!payload || typeof payload !== 'object') {
    return { ok: false, error: '文件里没有进度数据。' };
  }
  if (payload.v !== 1 || (payload.cards && typeof payload.cards !== 'object')) {
    return { ok: false, error: '这个文件的格式对不上，可能是别的 App 的。' };
  }
  if (!payload.cards && !payload.gcards) {
    return { ok: false, error: '文件里没有词卡记录。' };
  }
  const state = sanitizeState(payload);
  const learned = Object.keys(state.cards).filter((k) => state.cards[k].seen > 0).length;
  return {
    ok: true,
    state,
    summary: {
      learned,
      grammar: Object.keys(state.gcards).length,
      days: Object.keys(state.days).length,
      version: obj && obj.version ? obj.version : '',
      exportedAt: obj && obj.exportedAt ? obj.exportedAt : '',
    },
  };
}

function newer(a, b) {
  if (!a) return b;
  if (!b) return a;
  const ta = a.last || 0;
  const tb = b.last || 0;
  if (tb !== ta) return tb > ta ? b : a;
  return (b.seen || 0) > (a.seen || 0) ? b : a;
}

function newerDir(a, b) {
  if (!a) return b;
  if (!b) return a;
  if ((b.last || 0) !== (a.last || 0)) return (b.last || 0) > (a.last || 0) ? b : a;
  return (b.seen || 0) > (a.seen || 0) ? b : a;
}

/// 独立小测每个方向各取最近测过的那条，避免整张卡被旧的覆盖时把 indep 丢掉。
function mergeIndep(a, b) {
  const x = normalizeIndep(a) || {};
  const y = normalizeIndep(b) || {};
  const out = {};
  for (const dir of ['r2c', 'c2r']) {
    const d = newerDir(x[dir], y[dir]);
    if (d) out[dir] = d;
  }
  return Object.keys(out).length ? out : null;
}

/// 合并：同一张卡取最后复习时间更近的那条；每日统计按字段取大；收藏取并集。
export function mergeStates(current, incoming) {
  const base = sanitizeState(current || {});
  const add = sanitizeState(incoming || {});
  const cards = { ...base.cards };
  for (const k in add.cards) {
    const chosen = newer(cards[k], add.cards[k]);
    const indep = mergeIndep(cards[k] && cards[k].indep, add.cards[k] && add.cards[k].indep);
    cards[k] = indep ? { ...chosen, indep } : chosen;
  }
  const gcards = { ...base.gcards };
  for (const k in add.gcards) gcards[k] = newer(gcards[k], add.gcards[k]);
  const days = { ...base.days };
  for (const k in add.days) {
    const a = days[k] || { n: 0, r: 0, ok: 0, gn: 0 };
    const b = add.days[k];
    days[k] = {
      n: Math.max(a.n || 0, b.n || 0),
      r: Math.max(a.r || 0, b.r || 0),
      ok: Math.max(a.ok || 0, b.ok || 0),
      gn: Math.max(a.gn || 0, b.gn || 0),
    };
  }
  const fav = Array.from(new Set([...(base.fav || []), ...(add.fav || [])]));
  // 造句记录：同一天取并集，词表不一致时留本地的。
  const writing = { ...(base.writing || {}) };
  for (const k in add.writing || {}) {
    const a = writing[k];
    const b = add.writing[k];
    if (!a) { writing[k] = b; continue; }
    writing[k] = {
      words: a.words && a.words.length ? a.words : b.words,
      done: Array.from(new Set([...(a.done || []), ...(b.done || [])])),
      ok: Array.from(new Set([...(a.ok || []), ...(b.ok || [])])),
    };
  }

  let nextIndex = 0;
  while (nextIndex < WORDS.length) {
    const c = cards[WORDS[nextIndex].plain];
    if (!c || !c.seen) break;
    nextIndex += 1;
  }
  return { ...base, cards, gcards, days, fav, nextIndex, writing };
}

/// 存文件：手机上优先走系统分享面板（可以直接「存储到文件」），
/// 不行再退回浏览器下载。
export async function saveFile(name, text, mime) {
  try {
    if (typeof navigator !== 'undefined' && navigator.canShare && typeof File !== 'undefined') {
      const file = new File([text], name, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        return 'share';
      }
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancel';
  }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 5000);
    return 'download';
  } catch {
    return 'failed';
  }
}
