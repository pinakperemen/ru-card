// 按“这一课用到的词”决定语法卡什么时候出现：
// 词都学过了才放出来，没学过的动词不硬塞给学生。
import { GRAMMAR } from './grammar.js';
import { BY_KEY, WORDS } from './words.js';

export function plainOf(s) {
  return String(s || '').normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toLowerCase();
}

export const KNOWN_WORDS = new Set(Object.keys(BY_KEY));

/// 判断一个 token 是不是“已经学过的词”。
/// 先整体匹配；不行再按常见前后缀剥一到两层，看词干是否落在已学词里。
export function isKnownToken(token) {
  const t = plainOf(token).replace(/^[^а-яё]+|[^а-яё]+$/g, '');
  if (!t) return true;
  if (KNOWN_WORDS.has(t)) return true;
  if (t.length < 4) return false;
  const cores = new Set([t]);
  for (const c of [...cores]) {
    if (c.length > 5 && c.startsWith('по')) cores.add(c.slice(2));
    if (c.length > 5 && c.startsWith('на')) cores.add(c.slice(2));
    if (c.length > 5 && c.startsWith('у')) cores.add(c.slice(1));
    if (c.length > 5 && c.endsWith('ся')) cores.add(c.slice(0, -2));
    cores.add(c.replace(/[аеиоуыэюяйь]+$/, ''));
  }
  for (const c of cores) {
    if (c.length >= 4 && KNOWN_WORDS.has(c)) return true;
  }
  return false;
}

/// 一张卡需要先学过哪些词。
/// - tag 里的动词（“支配·звонить + 与格”）和 hint 原形，优先；
/// - 都拿不到，再看题干里第一个不认识的实词；
/// - 只认词库里有的词，专有名词和功能词不算前需。
export function neededWordIds(card) {
  const out = [];
  const push = (w) => {
    if (!w) return;
    const k = plainOf(w);
    if (KNOWN_WORDS.has(k) && !out.includes(k)) out.push(k);
  };

  // tag 形式：“支配·звонить + 与格”“介词·в/на 方向”
  // 介词本身（в/на/о/с/к/от/в）不是前需，只取实词。
  const FUNCTION_WORDS = new Set(['в', 'на', 'о', 'об', 'с', 'со', 'к', 'ко', 'от', 'до', 'из', 'за', 'под', 'над', 'при', 'без', 'для', 'через', 'про']);
  // “支配·говорять о” 后面那个 о 也在 tagBody 里，一起滤掉。
  const tagBody = String(card.tag || '').split('·').slice(1).join('·');
  for (const tok of tagBody.match(/[А-Яа-яЁё\u0301-]+/g) || []) {
    if (!FUNCTION_WORDS.has(plainOf(tok))) push(tok);
  }
  push(card.hint);

  if (!out.length) {
    const tokens = String(card.prompt || '').replace(/_+/g, ' ').match(/[А-Яа-яЁё\u0301-]+/g) || [];
    for (const tok of tokens) {
      if (!isKnownToken(tok)) {
        push(tok);
        break;
      }
    }
  }

  // “变位·звонить”“变位·быть + дать”——动词变位卡讲的就是这个词，
  // 词没学过（或词库根本没有）就先别放。
  if (card.tag && card.tag.startsWith('变位')) {
    for (const tok of tagBody.match(/[А-Яа-яЁё\u0301-]+/g) || []) {
      const k = plainOf(tok);
      if (KNOWN_WORDS.has(k)) {
        if (!out.includes(k)) out.push(k);
      } else if (k && isLookupWorthy(tok)) {
        // 词库没有的动词，记成一个永不解锁的标记，避免它提前跳出来。
        out.push(`?${k}`);
      }
    }
  }

  return out;
}

/// 词库没有的词，只在它确实是个实词（不是介词、代词）时才当成门槛。
export function isLookupWorthy(token) {
  const k = plainOf(token);
  if (k.length < 3) return false;
  return !/^(не|ни|как|что|это|этот|тот|он|она|оно|они|я|ты|мы|вы|весь|свой|который)$/.test(k);
}

/// 一门课程开头的“引导词”：没有任何前需的词。
export function isStarter(card) {
  return neededWordIds(card).length === 0;
}

/// 已学过的词集合。
/// nextIndex 之前的词是排进课程的，cards 里有记录的也都算——
/// 老用户进度不会被新规则抹掉。
export function learnedSet(state) {
  const learned = new Set();
  if (state?.cards) {
    for (const k in state.cards) learned.add(k);
  }
  if (typeof state?.nextIndex === 'number' && WORDS[state.nextIndex - 1]) {
    for (let i = 0; i < state.nextIndex; i += 1) learned.add(WORDS[i].plain);
  }
  return learned;
}

/// canLearn(wordId, learned) —— 词本身学过就行；也允许它出现在已评分卡里。
export function canLearn(wordId, learned) {
  return learned.has(wordId);
}

/// 卡是否解锁：所有前需词都学过。
export function isCardUnlocked(card, learned) {
  const need = neededWordIds(card);
  return need.every((w) => canLearn(w, learned));
}

/// 只取已解锁的卡。
export function unlockedCards(learned) {
  return GRAMMAR.filter((g) => isCardUnlocked(g, learned));
}
