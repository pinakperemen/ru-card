// A1/A2/B1 的名词、动词自动补全。
// 已有 forms.js 的人工表优先；其余词按词尾规则生成，标 auto。
// 生成表已标重音；发现异常按词典为准。

import { WORDS } from './words.js';
import { DICT_FORMS } from './forms-dict.js';
import { FORMS, CASES, PRES_PERSON, PAST_PERSON } from './forms.js';

const SIB = new Set(['ж', 'ш', 'ч', 'щ']);
const KGH = new Set(['к', 'г', 'х']);
const last = (s) => s.slice(-1);
const isConsonant = (c) => /[бвгджзйклмнпрстфхцчшщ]/.test(c);

const ANIM_ZH = /(人|者|员|家|师|生|朋友|妈妈|爸爸|哥哥|姐姐|弟弟|妹妹|孩子|儿|女|男|医生|老师|学生|工人|农民|演员|作家|画家|歌手|运动员|司机|警察|士兵|国王|总统|经理|老板|同事|邻居|客人|主人|猫|狗|鸟|鱼|马|牛|羊|熊|狼|狐|兔|鼠|象|狮|虎|猴|蛇|龙|虫|父亲|母亲|丈夫|妻子|儿子|女儿|兄|弟|姐|妹|祖|叔|姨|舅|公主|王子|皇帝|仆人|敌人|同学|顾客|服务员|律师|工程师|科学家|记者|护士|牙医|兽医|音乐家|诗人|英雄|坏人|好人)/;

function fA(word, genpl, anim) {
  const stem = word.slice(0, -1);
  const l = last(stem);
  const genSg = stem + (l === 'ц' ? 'ы' : SIB.has(l) || KGH.has(l) ? 'и' : 'ы');
  const nomPl = stem + (SIB.has(l) || KGH.has(l) ? 'и' : 'ы');
  return {
    kind: 'n', word, gender: 'f', anim, auto: true,
    cases: {
      nom: [word, nomPl],
      gen: [genSg, genpl],
      dat: [stem + 'е', stem + 'ам'],
      acc: [stem + 'у', anim ? genpl : nomPl],
      ins: [stem + (l === 'ц' ? 'ей' : 'ой'), stem + 'ами'],
      pre: [stem + 'е', stem + 'ах'],
    },
  };
}

function fYa(word, genpl, anim) {
  const stem = word.slice(0, -1);
  return {
    kind: 'n', word, gender: 'f', anim, auto: true,
    cases: {
      nom: [word, stem + 'и'],
      gen: [stem + 'и', genpl],
      dat: [stem + 'е', stem + 'ям'],
      acc: [stem + 'ю', anim ? genpl : stem + 'и'],
      ins: [stem + 'ей', stem + 'ями'],
      pre: [stem + 'е', stem + 'ях'],
    },
  };
}

function fSoft(word, anim) {
  const stem = word.slice(0, -1);
  return {
    kind: 'n', word, gender: 'f', anim, auto: true,
    cases: {
      nom: [word, stem + 'и'],
      gen: [stem + 'и', stem + 'ей'],
      dat: [stem + 'и', stem + 'ям'],
      acc: [word, anim ? stem + 'ей' : stem + 'и'],
      ins: [stem + 'ью', stem + 'ями'],
      pre: [stem + 'и', stem + 'ях'],
    },
  };
}

function mHard(word, anim) {
  const stem = word;
  const l = last(stem);
  const nomPl = stem + (SIB.has(l) || KGH.has(l) ? 'и' : 'ы');
  const genSg = stem + 'а';
  const genPl = stem + (SIB.has(l) ? 'ей' : 'ов');
  return {
    kind: 'n', word, gender: 'm', anim, auto: true,
    cases: {
      nom: [word, nomPl],
      gen: [genSg, genPl],
      dat: [stem + 'у', stem + 'ам'],
      acc: [anim ? genSg : word, anim ? genPl : nomPl],
      ins: [stem + 'ом', stem + 'ами'],
      pre: [stem + 'е', stem + 'ах'],
    },
  };
}

function mSoft(word, anim) {
  const stem = word.slice(0, -1);
  return {
    kind: 'n', word, gender: 'm', anim, auto: true,
    cases: {
      nom: [word, stem + 'и'],
      gen: [stem + 'я', stem + 'ей'],
      dat: [stem + 'ю', stem + 'ям'],
      acc: [anim ? stem + 'я' : word, anim ? stem + 'ей' : stem + 'и'],
      ins: [stem + 'ем', stem + 'ями'],
      pre: [stem + 'е', stem + 'ях'],
    },
  };
}

function mY(word, anim) {
  const stem = word.slice(0, -1);
  return {
    kind: 'n', word, gender: 'm', anim, auto: true,
    cases: {
      nom: [word, stem + 'и'],
      gen: [stem + 'я', stem + 'ев'],
      dat: [stem + 'ю', stem + 'ям'],
      acc: [anim ? stem + 'я' : word, anim ? stem + 'ев' : stem + 'и'],
      ins: [stem + 'ем', stem + 'ями'],
      pre: [stem + 'е', stem + 'ях'],
    },
  };
}

function nO(word) {
  const stem = word.slice(0, -1);
  return {
    kind: 'n', word, gender: 'n', anim: false, auto: true,
    cases: {
      nom: [word, stem + 'а'],
      gen: [stem + 'а', stem],
      dat: [stem + 'у', stem + 'ам'],
      acc: [word, stem + 'а'],
      ins: [stem + 'ом', stem + 'ами'],
      pre: [stem + 'е', stem + 'ах'],
    },
  };
}

function nE(word) {
  const stem = word.slice(0, -1);
  return {
    kind: 'n', word, gender: 'n', anim: false, auto: true,
    cases: {
      nom: [word, stem + 'я'],
      gen: [stem + 'я', stem + 'ей'],
      dat: [stem + 'ю', stem + 'ям'],
      acc: [word, stem + 'я'],
      ins: [stem + 'ем', stem + 'ями'],
      pre: [stem + 'е', stem + 'ях'],
    },
  };
}

function nPlural(word) {
  const stem = word;
  const l = last(stem);
  const genPl = stem + (SIB.has(l) ? 'ей' : 'ов');
  return {
    kind: 'n', word, gender: 'pl', anim: false, auto: true, pluralOnly: true,
    cases: {
      nom: ['—', word],
      gen: ['—', genPl],
      dat: ['—', stem + 'ам'],
      acc: ['—', word],
      ins: ['—', stem + 'ами'],
      pre: ['—', stem + 'ах'],
    },
  };
}

function genNoun(w) {
  const word = w.plain;
  const pos = w.pos;
  const anim = ANIM_ZH.test(w.zh);
  if (pos === 'n pl') return nPlural(word);
  if (pos === 'n f') {
    if (word.endsWith('а')) {
      const stem = word.slice(0, -1);
      // 复数属格先按零词尾；需要补 о/е 的词由人工表负责。
      return fA(word, stem, anim);
    }
    if (word.endsWith('я')) {
      const stem = word.slice(0, -1);
      const genpl = isConsonant(last(stem)) ? stem + 'ь' : stem + 'й';
      return fYa(word, genpl, anim);
    }
    if (word.endsWith('ь')) return fSoft(word, anim);
    return fA(word + 'а', word, anim);
  }
  if (pos === 'n m') {
    if (word.endsWith('ь')) return mSoft(word, anim);
    if (word.endsWith('й')) return mY(word, anim);
    if (word.endsWith('а') || word.endsWith('я')) {
      const stem = word.slice(0, -1);
      return fA(word, stem, true);
    }
    return mHard(word, anim);
  }
  if (pos === 'n n') {
    if (word.endsWith('о')) return nO(word);
    if (word.endsWith('е')) return nE(word);
    if (word.endsWith('мя')) return nE(word);
    return nO(word + 'о');
  }
  return null;
}

export const ADJ_GENDERS = ['阳性', '阴性', '中性', '复数'];

function genAdj(w) {
  const word = w.plain;
  let stem = '';
  let hard = true;
  if (word.endsWith('ый')) {
    stem = word.slice(0, -2);
    hard = true;
  } else if (word.endsWith('ой')) {
    stem = word.slice(0, -2);
    hard = true;
  } else if (word.endsWith('ий')) {
    stem = word.slice(0, -2);
    // -кий/-гий/-хий 是硬变化；其他 -ий 先按软变化。
    hard = /[кгх]$/.test(stem);
  } else {
    return null;
  }
  const c = hard
    ? {
        nom: [word, stem + 'ая', stem + 'ое', stem + 'ые'],
        gen: [stem + 'ого', stem + 'ой', stem + 'ого', stem + 'ых'],
        dat: [stem + 'ому', stem + 'ой', stem + 'ому', stem + 'ым'],
        acc: [word, stem + 'ую', stem + 'ое', stem + 'ые'],
        ins: [stem + 'ым', stem + 'ой', stem + 'ым', stem + 'ыми'],
        pre: [stem + 'ом', stem + 'ой', stem + 'ом', stem + 'ых'],
      }
    : {
        nom: [word, stem + 'яя', stem + 'ее', stem + 'ие'],
        gen: [stem + 'его', stem + 'ей', stem + 'его', stem + 'их'],
        dat: [stem + 'ему', stem + 'ей', stem + 'ему', stem + 'им'],
        acc: [word, stem + 'юю', stem + 'ее', stem + 'ие'],
        ins: [stem + 'им', stem + 'ей', stem + 'им', stem + 'ими'],
        pre: [stem + 'ем', stem + 'ей', stem + 'ем', stem + 'их'],
      };
  return { kind: 'adj', word, auto: true, hard, cases: c };
}

const NO_IMP = new Set(['мочь', 'хотеть', 'видеть', 'слышать', 'стоить']);

function genImp(word, stem) {
  if (NO_IMP.has(word)) return null;
  if (word.endsWith('овать') || word.endsWith('евать')) {
    const s = word.slice(0, -5);
    return [s + 'уй', s + 'уйте'];
  }
  if (word.endsWith('ить')) {
    const s = word.slice(0, -3);
    return [s + 'и', s + 'ите'];
  }
  if (word.endsWith('ать') || word.endsWith('ять')) {
    const s = word.slice(0, -3);
    return [s + 'й', s + 'йте'];
  }
  if (word.endsWith('еть')) {
    const s = word.slice(0, -3);
    return [s + 'й', s + 'йте'];
  }
  const s = word.slice(0, -2);
  return [s + 'и', s + 'ите'];
}

function genVerb(w) {
  const word = w.plain;
  const l = last(word);
  let conj = 1;
  let presStem = '';
  let pastStem = '';
  let imp = null;
  if (word.endsWith('овать') || word.endsWith('евать')) {
    presStem = word.slice(0, -5);
    pastStem = word.slice(0, -2);
    imp = [presStem + 'уй', presStem + 'уйте'];
    return {
      kind: 'v', word, auto: true,
      pres: [presStem + 'ую', presStem + 'уешь', presStem + 'ует', presStem + 'уем', presStem + 'уете', presStem + 'уют'],
      past: ['л', 'ла', 'ло', 'ли'].map((e) => pastStem + e),
      imp,
    };
  }
  if (word.endsWith('ить')) {
    conj = 2;
    presStem = word.slice(0, -3);
    pastStem = presStem + 'и';
    imp = [presStem + 'и', presStem + 'ите'];
  } else if (word.endsWith('ать') || word.endsWith('ять') || word.endsWith('еть')) {
    presStem = word.slice(0, -2);
    pastStem = presStem;
    imp = [presStem + 'й', presStem + 'йте'];
  } else {
    presStem = word.slice(0, -2);
    pastStem = word.slice(0, -2);
    imp = [presStem + 'и', presStem + 'ите'];
  }
  const endings = conj === 2
    ? ['ю', 'ишь', 'ит', 'им', 'ите', 'ят']
    : ['ю', 'ешь', 'ет', 'ем', 'ете', 'ют'];
  return {
    kind: 'v', word, auto: true,
    pres: endings.map((e) => presStem + e),
    past: ['л', 'ла', 'ло', 'ли'].map((e) => pastStem + e),
    imp,
  };
}

// 人工表里的动词：不规则命令式先写死，规则形式再补。
const CURATED_IMP = {
  читать: ['чита́й', 'чита́йте'], работать: ['рабо́тай', 'рабо́тайте'],
  слушать: ['слу́шай', 'слу́шайте'], знать: ['знай', 'зна́йте'],
  думать: ['ду́май', 'ду́майте'], делать: ['де́лай', 'де́лайте'],
  покупать: ['покупа́й', 'покупа́йте'], открывать: ['открыва́й', 'открыва́йте'],
  закрывать: ['закрыва́й', 'закрыва́йте'], начинать: ['начина́й', 'начина́йте'],
  помогать: ['помога́й', 'помога́йте'], понимать: ['понима́й', 'понима́йте'],
  отдыхать: ['отдыха́й', 'отдыха́йте'], отвечать: ['отвеча́й', 'отвеча́йте'],
  спрашивать: ['спра́шивай', 'спра́шивайте'], решать: ['реша́й', 'реша́йте'],
  менять: ['меня́й', 'меня́йте'], выбирать: ['выбира́й', 'выбира́йте'],
  терять: ['теря́й', 'теря́йте'], повторять: ['повторя́й', 'повторя́йте'],
  считать: ['счита́й', 'счита́йте'], надевать: ['надева́й', 'надева́йте'],
  убирать: ['убира́й', 'убира́йте'], встречать: ['встреча́й', 'встреча́йте'],
  приглашать: ['приглаша́й', 'приглаша́йте'], рассказывать: ['расска́зывай', 'расска́зывайте'],
  болеть: ['боле́й', 'боле́йте'], мыть: ['мой', 'мо́йте'],
  пробовать: ['про́буй', 'про́буйте'], рисовать: ['рису́й', 'рису́йте'],
  учить: ['учи́', 'учи́те'], звонить: ['звони́', 'звони́те'],
  говорить: ['говори́', 'говори́те'], смотреть: ['смотри́', 'смотри́те'],
  помнить: ['по́мни', 'по́мните'], строить: ['строй', 'стро́йте'],
  варить: ['вари́', 'вари́те'], жарить: ['жарь', 'жа́рьте'],
  идти: ['иди́', 'иди́те'], брать: ['бери́', 'бери́те'],
  пить: ['пей', 'пе́йте'], жить: ['живи́', 'живи́те'],
  писать: ['пиши́', 'пиши́те'], есть: ['ешь', 'е́шьте'],
  ехать: ['поезжа́й', 'поезжа́йте'], спать: ['спи', 'спи́те'],
  любить: ['люби́', 'люби́те'], ждать: ['жди', 'жди́те'],
  давать: ['дава́й', 'дава́йте'],
};

const AUTO = {};
for (const w of WORDS) {
  if (w.tier > 2) continue;
  if (FORMS[w.plain]) continue;
  if (w.pos.startsWith('n ')) {
    const f = genNoun(w);
    if (f) AUTO[w.plain] = f;
  } else if (w.pos.startsWith('v ')) {
    AUTO[w.plain] = genVerb(w);
  } else if (w.pos === 'adj') {
    const f = genAdj(w);
    if (f) AUTO[w.plain] = f;
  }
}

const STATIC_PRONOUNS = {
  кто: {
    kind: 'n', word: 'кто', gender: 'pron', anim: true, auto: false, singularOnly: true,
    cases: {
      nom: ['кто', '—'], gen: ['кого́', '—'], dat: ['кому́', '—'],
      acc: ['кого́', '—'], ins: ['кем', '—'], pre: ['ком', '—'],
    },
  },
  что: {
    kind: 'n', word: 'что', gender: 'pron', anim: false, auto: false, singularOnly: true,
    cases: {
      nom: ['что', '—'], gen: ['чего́', '—'], dat: ['чему́', '—'],
      acc: ['что', '—'], ins: ['чем', '—'], pre: ['чём', '—'],
    },
  },
  какой: {
    kind: 'adj', word: 'како́й', auto: false,
    cases: {
      nom: ['како́й', 'кака́я', 'како́е', 'каки́е'],
      gen: ['како́го', 'како́й', 'како́го', 'каки́х'],
      dat: ['како́му', 'како́й', 'како́му', 'каки́м'],
      acc: ['како́й', 'каку́ю', 'како́е', 'каки́е'],
      ins: ['каки́м', 'како́й', 'каки́м', 'каки́ми'],
      pre: ['како́м', 'како́й', 'како́м', 'каки́х'],
    },
  },
};

export const ALL_FORMS = { ...DICT_FORMS, ...FORMS, ...STATIC_PRONOUNS };
for (const [word, f] of Object.entries(ALL_FORMS)) {
  if (f.kind !== 'v') continue;
  if (!f.imp) {
    const curated = CURATED_IMP[word];
    if (curated) f.imp = curated;
    else if (!f.auto) f.imp = null;
  }
}

export const ALL_FORM_WORDS = Object.keys(ALL_FORMS);
export const FORM_NOUNS_ALL = ALL_FORM_WORDS.filter((w) => ALL_FORMS[w].kind === 'n').length;
export const FORM_VERBS_ALL = ALL_FORM_WORDS.filter((w) => ALL_FORMS[w].kind === 'v').length;
export const FORM_ADJ_ALL = ALL_FORM_WORDS.filter((w) => ALL_FORMS[w].kind === 'adj').length;
export const AUTO_FORM_COUNT = Object.keys(AUTO).length;

export function formsFor(word) {
  return ALL_FORMS[word.plain] || null;
}

export function buildAllFormQuestions(mode = 'mix', count = 10) {
  const pool = ALL_FORM_WORDS.filter((w) => {
    const f = ALL_FORMS[w];
    if (mode === 'noun') return f.kind === 'n';
    if (mode === 'verb') return f.kind === 'v';
    if (mode === 'adj') return f.kind === 'adj';
    return true;
  });
  const words = [...pool];
  for (let i = words.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [words[i], words[j]] = [words[j], words[i]];
  }
  const out = [];
  for (let i = 0; i < count && words.length; i += 1) {
    const word = words[i % words.length];
    const f = ALL_FORMS[word];
    if (f.kind === 'n') {
      const cases = ['nom', 'gen', 'dat', 'acc', 'ins', 'pre'];
      const slots = [];
      for (const c of cases) for (const n of [0, 1]) {
        if (c === 'nom' && n === 0) continue;
        if (f.pluralOnly && n === 0) continue;
        if (f.singularOnly && n === 1) continue;
        slots.push([c, n]);
      }
      const [c, num] = slots[Math.floor(Math.random() * slots.length)];
      const correct = f.cases[c][num];
      const all = [];
      for (const k of cases) for (const n of [0, 1]) {
        const v = f.cases[k][n];
        if (v !== '—' && !all.includes(v)) all.push(v);
      }
      out.push({
        word, kind: 'n', auto: !!f.auto,
        label: `${CASES.find((x) => x[0] === c)[1]} · ${num ? '复数' : '单数'}`,
        answer: correct, options: pickOptions(correct, all),
      });
    } else if (f.kind === 'adj') {
      const cases = ['nom', 'gen', 'dat', 'acc', 'ins', 'pre'];
      const c = cases[Math.floor(Math.random() * cases.length)];
      const g = Math.floor(Math.random() * 4);
      const correct = f.cases[c][g];
      const all = [];
      for (const k of cases) for (let j = 0; j < 4; j += 1) {
        if (!all.includes(f.cases[k][j])) all.push(f.cases[k][j]);
      }
      out.push({
        word, kind: 'adj', auto: !!f.auto,
        label: `${CASES.find((x) => x[0] === c)[1]} · ${ADJ_GENDERS[g]}`,
        answer: correct, options: pickOptions(correct, all),
      });
    } else {
      const imp = f.imp && f.imp.length === 2 ? f.imp : null;
      const slots = [];
      for (let i2 = 0; i2 < 6; i2 += 1) slots.push(['pres', i2]);
      for (let i2 = 0; i2 < 4; i2 += 1) slots.push(['past', i2]);
      if (imp) for (let i2 = 0; i2 < 2; i2 += 1) slots.push(['imp', i2]);
      const [t, idx] = slots[Math.floor(Math.random() * slots.length)];
      const correct = t === 'pres' ? f.pres[idx] : t === 'past' ? f.past[idx] : f.imp[idx];
      const all = [...new Set([...f.pres, ...f.past, ...(f.imp || [])])];
      out.push({
        word, kind: 'v', auto: !!f.auto,
        label: t === 'pres' ? `${f.aspect === 'pf' ? '将来时' : '现在时'} · ${PRES_PERSON[idx]}` : t === 'past' ? `过去时 · ${PAST_PERSON[idx]}` : `命令式 · ${idx ? 'вы' : 'ты'}`,
        answer: correct, options: pickOptions(correct, all),
      });
    }
  }
  return out;
}

function pickOptions(correct, all) {
  const others = all.filter((x) => x !== correct);
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return [correct, ...others.slice(0, 3)].sort(() => Math.random() - 0.5);
}
