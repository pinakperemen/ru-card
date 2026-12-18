// 词库：五个难度层级，每层 600 词，按“最常见 → 最文学”的顺序排成课程。
import t1 from './tiers/t1.js';
import t2 from './tiers/t2.js';
import t3 from './tiers/t3.js';
import t4 from './tiers/t4.js';
import t5 from './tiers/t5.js';

export const TIERS = [
  { name: '基础', code: 'A1', desc: '最常用的词', color: '#2E8B57' },
  { name: '日常', code: 'A2', desc: '生活里天天碰到', color: '#127E8A' },
  { name: '进阶', code: 'B1', desc: '抽象概念与书面表达', color: '#1F3A93' },
  { name: '高级', code: 'B2', desc: '论证、政策与正式文体', color: '#7B3FA0' },
  { name: '文学', code: 'C1', desc: '作品与评论里的词', color: '#B4531A' },
];

const POS = {
  'n m': ['名词·阳性', '阳'],
  'n f': ['名词·阴性', '阴'],
  'n n': ['名词·中性', '中'],
  'n pl': ['名词·复数', '复'],
  'v ipf': ['动词·未完成体', '未'],
  'v pf': ['动词·完成体', '完'],
  adj: ['形容词', '形'],
  adv: ['副词', '副'],
  conj: ['连词', '连'],
  pron: ['代词', '代'],
  prep: ['前置词', '前'],
};

/// 去掉重音符号，得到可以朗读、可以搜索的写法。
export function plainOf(word) {
  return word.normalize('NFD').replace(/\u0301/g, '').normalize('NFC');
}

const RAW = [t1, t2, t3, t4, t5];

export const WORDS = [];
RAW.forEach((rows, tier) => {
  rows.forEach((row) => {
    const [ru, zh, pos, ex, exZh] = row;
    const [posLabel, posTag] = POS[pos] || [pos, ''];
    const i = WORDS.length;
    WORDS.push({
      i,
      ru,
      plain: plainOf(ru),
      zh,
      pos,
      posLabel,
      posTag,
      ex,
      exZh,
      tier,
    });
  });
});

export const BY_KEY = {};
for (const w of WORDS) BY_KEY[w.plain] = w;

export const EXAMPLES = WORDS.filter((w) => w.ex && w.exZh);

export const TOTAL = WORDS.length;
export const PER_DAY = 30;

// 天不再用“序号 ÷ 30”算，而是一张批次表。
// 这样往词库里插词，只影响它所在的那一天，别的天不用跟着挪。
// 最后一批不足 15 词时并进前一批，不留下孤零零的一天。
export const DAYS = [];
{
  let start = 0;
  while (start < TOTAL) {
    const count = Math.min(PER_DAY, TOTAL - start);
    if (count < 15 && DAYS.length > 0) {
      DAYS[DAYS.length - 1].count += count;
      break;
    }
    DAYS.push({ day: DAYS.length + 1, start, count });
    start += count;
  }
}

export const TOTAL_DAYS = DAYS.length;

// 序号 → 第几天 / 当天第几个，预先铺成数组，查起来不用算。
const DAY_OF_INDEX = new Array(TOTAL);
const POS_IN_DAY = new Array(TOTAL);
for (const b of DAYS) {
  for (let k = 0; k < b.count; k += 1) {
    DAY_OF_INDEX[b.start + k] = b.day;
    POS_IN_DAY[b.start + k] = k + 1;
  }
}
for (const w of WORDS) w.day = DAY_OF_INDEX[w.i];

export function dayOf(index) {
  if (!Number.isFinite(index) || index < 0) return 1;
  if (index >= TOTAL) return TOTAL_DAYS;
  return DAY_OF_INDEX[index] || TOTAL_DAYS;
}

export function posInDay(index) {
  if (!Number.isFinite(index) || index < 0 || index >= TOTAL) return 1;
  return POS_IN_DAY[index] || 1;
}

/// 这一次要学的词在第几天：nextIndex 指向第一个没学的词。
export function dayAtProgress(nextIndex) {
  return dayOf(Math.max(0, Math.min(TOTAL - 1, nextIndex)));
}

export const TIER_SIZE = RAW.map((rows) => rows.length);

export function tierOf(word) {
  return TIERS[word.tier];
}
