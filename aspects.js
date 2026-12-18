// A1 动词的体配对。完成体单独建卡、单独计数；不写进 SRS。
// note 用来标“不是严格对子”的情况，比如 знать/узнать、жить/прожить。

export const ASPECT_PAIRS = [
  { ipf: 'читать', pf: 'прочитать', ipfZh: '读', pfZh: '读完' },
  { ipf: 'работать', pf: 'поработать', ipfZh: '工作', pfZh: '工作一会儿' },
  { ipf: 'слушать', pf: 'послушать', ipfZh: '听', pfZh: '听一下' },
  { ipf: 'знать', pf: 'узнать', ipfZh: '知道', pfZh: '得知', note: 'узнать 是“得知”，不是单纯的完成体' },
  { ipf: 'думать', pf: 'подумать', ipfZh: '想', pfZh: '想一想' },
  { ipf: 'делать', pf: 'сделать', ipfZh: '做', pfZh: '做完' },
  { ipf: 'покупать', pf: 'купить', ipfZh: '买', pfZh: '买到' },
  { ipf: 'открывать', pf: 'открыть', ipfZh: '打开', pfZh: '打开（完成）' },
  { ipf: 'закрывать', pf: 'закрыть', ipfZh: '关', pfZh: '关上' },
  { ipf: 'начинать', pf: 'начать', ipfZh: '开始', pfZh: '开始（完成）' },
  { ipf: 'помогать', pf: 'помочь', ipfZh: '帮助', pfZh: '帮上' },
  { ipf: 'понимать', pf: 'понять', ipfZh: '理解', pfZh: '明白' },
  { ipf: 'отдыхать', pf: 'отдохнуть', ipfZh: '休息', pfZh: '休息好' },
  { ipf: 'отвечать', pf: 'ответить', ipfZh: '回答', pfZh: '回答完' },
  { ipf: 'спрашивать', pf: 'спросить', ipfZh: '问', pfZh: '问完' },
  { ipf: 'решать', pf: 'решить', ipfZh: '解决', pfZh: '解决完' },
  { ipf: 'менять', pf: 'поменять', ipfZh: '换', pfZh: '换掉' },
  { ipf: 'выбирать', pf: 'выбрать', ipfZh: '选', pfZh: '选出' },
  { ipf: 'терять', pf: 'потерять', ipfZh: '丢', pfZh: '弄丢' },
  { ipf: 'повторять', pf: 'повторить', ipfZh: '重复', pfZh: '复习一遍' },
  { ipf: 'считать', pf: 'посчитать', ipfZh: '数/算', pfZh: '算完' },
  { ipf: 'надевать', pf: 'надеть', ipfZh: '穿', pfZh: '穿上' },
  { ipf: 'убирать', pf: 'убрать', ipfZh: '收拾', pfZh: '收拾好' },
  { ipf: 'встречать', pf: 'встретить', ipfZh: '迎接/遇见', pfZh: '遇见' },
  { ipf: 'приглашать', pf: 'пригласить', ipfZh: '邀请', pfZh: '邀请到' },
  { ipf: 'рассказывать', pf: 'рассказать', ipfZh: '讲', pfZh: '讲完' },
  { ipf: 'звонить', pf: 'позвонить', ipfZh: '打电话', pfZh: '打一个电话' },
  { ipf: 'говорить', pf: 'сказать', ipfZh: '说', pfZh: '说完', note: '补充体，形式完全不同' },
  { ipf: 'смотреть', pf: 'посмотреть', ipfZh: '看', pfZh: '看一下' },
  { ipf: 'помнить', pf: 'запомнить', ipfZh: '记得', pfZh: '记住', note: 'запомнить 是“记住”，不是单纯完成' },
  { ipf: 'строить', pf: 'построить', ipfZh: '建', pfZh: '建成' },
  { ipf: 'варить', pf: 'сварить', ipfZh: '煮', pfZh: '煮熟' },
  { ipf: 'жарить', pf: 'пожарить', ipfZh: '煎/炸', pfZh: '煎好' },
  { ipf: 'болеть', pf: 'заболеть', ipfZh: '生病', pfZh: '病倒' },
  { ipf: 'мыть', pf: 'помыть', ipfZh: '洗', pfZh: '洗干净' },
  { ipf: 'пробовать', pf: 'попробовать', ipfZh: '尝试', pfZh: '尝一下' },
  { ipf: 'рисовать', pf: 'нарисовать', ipfZh: '画', pfZh: '画完' },
  { ipf: 'учить', pf: 'выучить', ipfZh: '学/教', pfZh: '学会', note: 'учить 还有“教”的意思，对子要看语境' },
  { ipf: 'есть', pf: 'съесть', ipfZh: '吃', pfZh: '吃完' },
  { ipf: 'пить', pf: 'выпить', ipfZh: '喝', pfZh: '喝完' },
  { ipf: 'спать', pf: 'поспать', ipfZh: '睡', pfZh: '睡一会儿' },
  { ipf: 'жить', pf: 'прожить', ipfZh: '生活', pfZh: '度过', note: '不是严格对子；прожить 表示“度过一段时间”' },
  { ipf: 'учиться', pf: 'научиться', ipfZh: '学习', pfZh: '学会' },
  { ipf: 'писать', pf: 'написать', ipfZh: '写', pfZh: '写完' },
  { ipf: 'видеть', pf: 'увидеть', ipfZh: '看见', pfZh: '看到' },
  { ipf: 'слышать', pf: 'услышать', ipfZh: '听见', pfZh: '听到' },
  { ipf: 'хотеть', pf: 'захотеть', ipfZh: '想要', pfZh: '想要起来', note: 'захотеть 是“开始想要”，不是单纯完成' },
  { ipf: 'мочь', pf: 'смочь', ipfZh: '能', pfZh: '能做到' },
  { ipf: 'идти', pf: 'пойти', ipfZh: '走', pfZh: '去' },
  { ipf: 'ехать', pf: 'поехать', ipfZh: '乘车去', pfZh: '出发' },
  { ipf: 'давать', pf: 'дать', ipfZh: '给', pfZh: '给（完成）' },
  { ipf: 'брать', pf: 'взять', ipfZh: '拿', pfZh: '拿到' },
  { ipf: 'любить', pf: 'полюбить', ipfZh: '爱', pfZh: '爱上' },
  { ipf: 'ждать', pf: 'подождать', ipfZh: '等', pfZh: '等一会儿' },
  { ipf: 'лечить', pf: 'вылечить', ipfZh: '治疗', pfZh: '治好' },
  { ipf: 'улыбаться', pf: 'улыбнуться', ipfZh: '微笑', pfZh: '笑一下' },
  { ipf: 'смеяться', pf: 'засмеяться', ipfZh: '笑', pfZh: '笑起来' },
  { ipf: 'плакать', pf: 'заплакать', ipfZh: '哭', pfZh: '哭起来' },
  { ipf: 'умываться', pf: 'умыться', ipfZh: '洗脸', pfZh: '洗完脸' },
  { ipf: 'печь', pf: 'испечь', ipfZh: '烤', pfZh: '烤好' },
  { ipf: 'резать', pf: 'разрезать', ipfZh: '切', pfZh: '切开' },
  { ipf: 'платить', pf: 'заплатить', ipfZh: '付钱', pfZh: '付完' },
  { ipf: 'бежать', pf: 'побежать', ipfZh: '跑', pfZh: '跑起来' },
  { ipf: 'летать', pf: 'полетать', ipfZh: '飞', pfZh: '飞一会儿' },
  { ipf: 'ходить', pf: 'сходить', ipfZh: '走/常去', pfZh: '去一趟', note: 'сходить 是“去一趟再回来”，不是单纯完成' },
  { ipf: 'приходить', pf: 'прийти', ipfZh: '来', pfZh: '来到' },
  { ipf: 'уходить', pf: 'уйти', ipfZh: '离开', pfZh: '走掉' },
  { ipf: 'входить', pf: 'войти', ipfZh: '进入', pfZh: '走进去' },
  { ipf: 'выходить', pf: 'выйти', ipfZh: '出去', pfZh: '走出去' },
  { ipf: 'возвращаться', pf: 'вернуться', ipfZh: '返回', pfZh: '回来' },
  { ipf: 'показывать', pf: 'показать', ipfZh: '展示', pfZh: '给看' },
  { ipf: 'получать', pf: 'получить', ipfZh: '收到', pfZh: '收到（完成）' },
  { ipf: 'заканчивать', pf: 'закончить', ipfZh: '结束', pfZh: '结束（完成）' },
  { ipf: 'находить', pf: 'найти', ipfZh: '找', pfZh: '找到' },
  { ipf: 'бояться', pf: 'испугаться', ipfZh: '害怕', pfZh: '吓一跳' },
];

export const NO_ASPECT_PAIR = [
  { word: 'быть', zh: '是/在', aspect: 'ipf', label: '未完成体', note: '没有完成体对子' },
  { word: 'стоить', zh: '值/花费', aspect: 'ipf', label: '未完成体', note: '没有完成体对子' },
  { word: 'дышать', zh: '呼吸', aspect: 'ipf', label: '未完成体', note: '没有完成体对子' },
];

export const ASPECT_CARDS = [];
export const ASPECT_BY_WORD = {};

for (const pair of ASPECT_PAIRS) {
  const a = {
    key: `asp:${pair.ipf}`,
    word: pair.ipf,
    zh: pair.ipfZh,
    aspect: 'ipf',
    label: '未完成体',
    pair: pair.pf,
    pairZh: pair.pfZh,
    pairLabel: '完成体',
    note: pair.note || '',
  };
  const b = {
    key: `asp:${pair.pf}`,
    word: pair.pf,
    zh: pair.pfZh,
    aspect: 'pf',
    label: '完成体',
    pair: pair.ipf,
    pairZh: pair.ipfZh,
    pairLabel: '未完成体',
    note: pair.note || '',
  };
  ASPECT_CARDS.push(a, b);
  ASPECT_BY_WORD[pair.ipf] = a;
  ASPECT_BY_WORD[pair.pf] = b;
}

for (const item of NO_ASPECT_PAIR) {
  ASPECT_BY_WORD[item.word] = {
    key: `asp:${item.word}`,
    word: item.word,
    zh: item.zh,
    aspect: item.aspect,
    label: item.label,
    pair: null,
    pairZh: '',
    pairLabel: '',
    note: item.note,
    none: true,
  };
}

export const ASPECT_PAIR_COUNT = ASPECT_PAIRS.length;
export const ASPECT_CARD_COUNT = ASPECT_CARDS.length;
export const ASPECT_NONE_COUNT = NO_ASPECT_PAIR.length;

export function aspectFor(word) {
  return ASPECT_BY_WORD[word] || null;
}

function shuffle(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

export function buildAspectQuestions(count = 10) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const card = ASPECT_CARDS[Math.floor(Math.random() * ASPECT_CARDS.length)];
    const pool = ASPECT_CARDS.filter((c) => c.aspect !== card.aspect && c.word !== card.pair);
    const options = shuffle([card.pair, ...shuffle(pool).slice(0, 3).map((c) => c.word)]);
    out.push({ card, answer: card.pair, options });
  }
  return out;
}
