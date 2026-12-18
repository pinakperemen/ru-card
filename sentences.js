import { EXAMPLES } from './words.js';

// 中译俄：直接复用基础层 90 个例句的中文/俄语。
// 改写：给一句俄语，按指令换时态或体；答案不唯一，判分只看关键词。
export const REWRITES = [
  { from: 'Я читаю книгу.', instruction: '改成过去时', to: 'Вчера я читал книгу.' },
  { from: 'Он читает книгу.', instruction: '改成过去时', to: 'Вчера он читал книгу.' },
  { from: 'Она читает книгу.', instruction: '改成过去时', to: 'Вчера она читала книгу.' },
  { from: 'Мы смотрим фильм.', instruction: '改成过去时', to: 'Вчера мы смотрели фильм.' },
  { from: 'Он работает в школе.', instruction: '改成过去时', to: 'Раньше он работал в школе.' },
  { from: 'Она пьёт чай.', instruction: '改成过去时', to: 'Она пила чай.' },
  { from: 'Он говорит по-русски.', instruction: '改成过去时', to: 'Он говорил по-русски.' },
  { from: 'Мы живём в Москве.', instruction: '改成过去时', to: 'Раньше мы жили в Москве.' },
  { from: 'Он идёт в школу.', instruction: '改成过去时', to: 'Он шёл в школу.' },
  { from: 'Они едят яблоки.', instruction: '改成过去时', to: 'Они ели яблоки.' },
  { from: 'Я читаю книгу.', instruction: '改成完成体', to: 'Я прочитал книгу.' },
  { from: 'Он делает уроки.', instruction: '改成完成体', to: 'Он сделал уроки.' },
  { from: 'Мы пишем письмо.', instruction: '改成完成体', to: 'Мы написали письмо.' },
  { from: 'Я покупаю хлеб.', instruction: '改成完成体', to: 'Я купил хлеб.' },
  { from: 'Она открывает окно.', instruction: '改成完成体', to: 'Она открыла окно.' },
  { from: 'Он берёт книгу.', instruction: '改成完成体', to: 'Он взял книгу.' },
  { from: 'Она помогает маме.', instruction: '改成完成体', to: 'Она помогла маме.' },
  { from: 'Я звоню другу.', instruction: '改成完成体', to: 'Я позвонил другу.' },
  { from: 'Мы начинаем урок.', instruction: '改成完成体', to: 'Мы начали урок.' },
  { from: 'Он заканчивает работу.', instruction: '改成完成体', to: 'Он закончил работу.' },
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
