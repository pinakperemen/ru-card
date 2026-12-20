import { EXAMPLES } from './words.js';

// 中译俄：直接复用基础层 90 个例句的中文/俄语。
// 改写：给一句俄语，按指令换时态或体；答案不唯一，判分只看关键词。
export const REWRITES = [
  { from: 'Я чита́ю кни́гу.', instruction: '改成过去时', to: 'Вчера́ я чита́л кни́гу.' },
  { from: 'Он чита́ет кни́гу.', instruction: '改成过去时', to: 'Вчера́ он чита́л кни́гу.' },
  { from: 'Она́ чита́ет кни́гу.', instruction: '改成过去时', to: 'Вчера́ она́ чита́ла кни́гу.' },
  { from: 'Мы смо́трим фильм.', instruction: '改成过去时', to: 'Вчера́ мы смотре́ли фильм.' },
  { from: 'Он рабо́тает в шко́ле.', instruction: '改成过去时', to: 'Ра́ньше он рабо́тал в шко́ле.' },
  { from: 'Она́ пьёт чай.', instruction: '改成过去时', to: 'Она́ пила́ чай.' },
  { from: 'Он говори́т по-ру́сски.', instruction: '改成过去时', to: 'Он говори́л по-ру́сски.' },
  { from: 'Мы живём в Москве́.', instruction: '改成过去时', to: 'Ра́ньше мы жи́ли в Москве́.' },
  { from: 'Он идёт в шко́лу.', instruction: '改成过去时', to: 'Он шёл в шко́лу.' },
  { from: 'Они́ едя́т я́блоки.', instruction: '改成过去时', to: 'Они́ е́ли я́блоки.' },
  { from: 'Я чита́ю кни́гу.', instruction: '改成完成体', to: 'Я прочита́л кни́гу.' },
  { from: 'Он де́лает уро́ки.', instruction: '改成完成体', to: 'Он сде́лал уро́ки.' },
  { from: 'Мы пи́шем письмо́.', instruction: '改成完成体', to: 'Мы написа́ли письмо́.' },
  { from: 'Я покупа́ю хлеб.', instruction: '改成完成体', to: 'Я купи́л хлеб.' },
  { from: 'Она́ открыва́ет окно́.', instruction: '改成完成体', to: 'Она́ откры́ла окно́.' },
  { from: 'Он берёт кни́гу.', instruction: '改成完成体', to: 'Он взял кни́гу.' },
  { from: 'Она́ помога́ет ма́ме.', instruction: '改成完成体', to: 'Она́ помогла́ ма́ме.' },
  { from: 'Я звоню́ дру́гу.', instruction: '改成完成体', to: 'Я позвони́л дру́гу.' },
  { from: 'Мы начина́ем уро́к.', instruction: '改成完成体', to: 'Мы на́чали уро́к.' },
  { from: 'Он зака́нчивает рабо́ту.', instruction: '改成完成体', to: 'Он зако́нчил рабо́ту.' },
];

const STOP = new Set([
  'я', 'ты', 'он', 'она', 'оно', 'мы', 'вы', 'они',
  'в', 'во', 'на', 'с', 'со', 'и', 'а', 'но', 'не', 'что', 'это',
  'у', 'к', 'ко', 'по', 'из', 'за', 'о', 'об', 'от', 'до', 'для',
  'же', 'ли', 'бы', 'очень', 'так', 'там', 'тут', 'здесь', 'его', 'её', 'ее', 'их',
  'меня', 'тебя', 'нас', 'вас', 'них', 'мне', 'тебе', 'нам', 'вам', 'им', 'ней', 'ним',
]);

function normalize(s) {
  return String(s)
    .normalize('NFD')
    .replace(/\u0301/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stem(w) {
  return w.replace(/(ами|ями|ого|ему|ому|ыми|ими|ах|ях|ам|ям|ой|ей|ый|ий|ая|яя|ое|ее|ые|ие|ов|ев|ом|ем|а|я|ы|и|е|о|у|ю|ь)$/u, '');
}

export function keywordsOf(ru) {
  const seen = new Set();
  const out = [];
  for (const t of normalize(ru).split(' ')) {
    if (!t || t.length < 2 || STOP.has(t)) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

export function gradeAnswer(input, keywords) {
  const tokens = normalize(input).split(' ').filter(Boolean);
  const matched = [];
  const missed = [];
  for (const k of keywords) {
    const kStem = stem(k);
    const hit = tokens.some((t) => {
      if (t === k) return true;
      return stem(t) === kStem;
    });
    if (hit) matched.push(k);
    else missed.push(k);
  }
  const total = keywords.length;
  const need = Math.max(1, Math.ceil(total * 0.6));
  return { total, hit: matched.length, matched, missed, need, pass: matched.length >= need };
}

const ZH_ITEMS = EXAMPLES.map((w) => ({
  id: `zh:${w.plain}`,
  mode: 'zh',
  prompt: w.exZh,
  instruction: '用俄语写出这句话',
  answer: w.ex,
  keywords: keywordsOf(w.ex),
  word: w.plain,
}));

const RW_ITEMS = REWRITES.map((r, i) => ({
  id: `rw:${i}`,
  mode: 'rewrite',
  prompt: r.from,
  instruction: r.instruction,
  answer: r.to,
  keywords: keywordsOf(r.to),
}));

export const SENTENCE_COUNTS = {
  zh: ZH_ITEMS.length,
  rewrite: RW_ITEMS.length,
  total: ZH_ITEMS.length + RW_ITEMS.length,
};

/// 中译俄只取目标词已经学过的例句；seen > 0 才算学过。
export function learnedSentenceItems(state) {
  if (!state || !state.cards) return [];
  return ZH_ITEMS.filter((q) => state.cards[q.word] && state.cards[q.word].seen > 0);
}

export function learnedSentenceCount(state) {
  return learnedSentenceItems(state).length;
}

function shuffle(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

export function buildSentenceQuestions(mode = 'zh', count = 10, state) {
  const pool = mode === 'rewrite' ? RW_ITEMS : learnedSentenceItems(state);
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
  return picked.map((q) => ({ ...q }));
}
