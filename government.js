// A1 动词支配格。每条列一个或多个支配模式；q 用来区分同一个动词的多种搭配。
// 只做词形练习，不写进 SRS。

export const CASE_LABELS = {
  nom: '主格',
  gen: '属格',
  dat: '与格',
  acc: '宾格',
  ins: '工具格',
  pre: '前置格',
};

const P = (c, q, prep) => ({ case: c, q, label: CASE_LABELS[c], ...(prep ? { prep } : {}) });

export const GOVERNMENT = {
  читать: { patterns: [P('acc', 'что?')] },
  работать: { patterns: [P('ins', 'над чем?', 'над'), P('pre', 'где?', 'в')] },
  слушать: { patterns: [P('acc', 'что?')] },
  знать: { patterns: [P('acc', 'что?')] },
  думать: { patterns: [P('pre', 'о чём?', 'о')] },
  делать: { patterns: [P('acc', 'что?')] },
  покупать: { patterns: [P('acc', 'что?')] },
  открывать: { patterns: [P('acc', 'что?')] },
  закрывать: { patterns: [P('acc', 'что?')] },
  начинать: { patterns: [P('acc', 'что?')] },
  помогать: { patterns: [P('dat', 'кому́?')] },
  понимать: { patterns: [P('acc', 'что?')] },
  отдыхать: { patterns: [P('gen', 'от чего?', 'от')] },
  отвечать: { patterns: [P('dat', 'кому́?'), P('acc', 'на что?', 'на')] },
  спрашивать: { patterns: [P('acc', 'кого́?'), P('pre', 'о чём?', 'о')] },
  решать: { patterns: [P('acc', 'что?')] },
  менять: { patterns: [P('acc', 'что?')] },
  выбирать: { patterns: [P('acc', 'что?')] },
  терять: { patterns: [P('acc', 'что?')] },
  повторять: { patterns: [P('acc', 'что?')] },
  считать: { patterns: [P('acc', 'что?')] },
  надевать: { patterns: [P('acc', 'что?')] },
  убирать: { patterns: [P('acc', 'что?')] },
  встречать: { patterns: [P('acc', 'кого́?')] },
  приглашать: { patterns: [P('acc', 'кого́?')] },
  рассказывать: { patterns: [P('acc', 'что?'), P('pre', 'о чём?', 'о')] },
  звонить: { patterns: [P('dat', 'кому́?')] },
  говорить: { patterns: [P('acc', 'что?'), P('ins', 'с кем?', 'с'), P('pre', 'о чём?', 'о')] },
  смотреть: { patterns: [P('acc', 'что?'), P('acc', 'на кого?', 'на')] },
  помнить: { patterns: [P('acc', 'что?'), P('pre', 'о чём?', 'о')] },
  строить: { patterns: [P('acc', 'что?')] },
  варить: { patterns: [P('acc', 'что?')] },
  жарить: { patterns: [P('acc', 'что?')] },
  болеть: { patterns: [P('ins', 'чем?'), P('acc', 'за кого?', 'за')] },
  мыть: { patterns: [P('acc', 'что?')] },
  пробовать: { patterns: [P('acc', 'что?')] },
  рисовать: { patterns: [P('acc', 'что?')] },
  учить: { patterns: [P('acc', 'кого́?'), P('dat', 'чему́?')] },
  стоить: { patterns: [P('acc', 'сколько?')] },
  есть: { patterns: [P('acc', 'что?')] },
  пить: { patterns: [P('acc', 'что?')] },
  учиться: { patterns: [P('dat', 'чему́?'), P('pre', 'где?', 'в')] },
  писать: { patterns: [P('acc', 'что?'), P('dat', 'кому́?')] },
  видеть: { patterns: [P('acc', 'кого?/что?')] },
  слышать: { patterns: [P('acc', 'кого?/что?')] },
  хотеть: { patterns: [P('acc', 'что?'), P('gen', 'чего́?')] },
  давать: { patterns: [P('dat', 'кому́?'), P('acc', 'что?')] },
  брать: { patterns: [P('acc', 'что?')] },
  любить: { patterns: [P('acc', 'кого?/что?')] },
  ждать: { patterns: [P('acc', 'кого?/что?'), P('gen', 'чего́?')] },
  лечить: { patterns: [P('acc', 'кого́?')] },
  улыбаться: { patterns: [P('dat', 'кому́?')] },
  смеяться: { patterns: [P('ins', 'над кем?', 'над')] },
  плакать: { patterns: [P('pre', 'о чём?', 'о'), P('gen', 'от чего?', 'от')] },
  дышать: { patterns: [P('ins', 'чем?')] },
  печь: { patterns: [P('acc', 'что?')] },
  резать: { patterns: [P('acc', 'что?')] },
  платить: { patterns: [P('dat', 'кому́?'), P('acc', 'за что?', 'за')] },
  ходить: { patterns: [P('acc', 'куда?', 'в/на')] },
  приходить: { patterns: [P('acc', 'куда?', 'в/на')] },
  уходить: { patterns: [P('acc', 'куда?', 'в/на')] },
  входить: { patterns: [P('acc', 'куда?', 'в')] },
  выходить: { patterns: [P('acc', 'куда?', 'из/на')] },
  возвращаться: { patterns: [P('acc', 'куда?', 'в/на')] },
  жить: { patterns: [P('pre', 'где?', 'в')] },
  спать: { patterns: [P('pre', 'где?', 'в')] },
  идти: { patterns: [P('acc', 'куда?', 'в/на')] },
  ехать: { patterns: [P('acc', 'куда?', 'в/на')] },
  бояться: { zh: '害怕', patterns: [P('gen', 'чего́?')] },
};

export const GOV_WORDS = Object.keys(GOVERNMENT);

export function governmentFor(word) {
  return GOVERNMENT[word] || null;
}

function shuffle(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

/// 只取已经学过的动词，没学过的动词不出题。
/// 一个都没学过时返回空数组，由界面提示先去学这几个动词，
/// 不要硬塞没见过的词。
export function buildGovernmentQuestions(count = 10, learned = null) {
  let source = Object.entries(GOVERNMENT);
  if (learned) {
    const known = source.filter(([word]) => learned.has(word));
    if (!known.length) return [];
    source = known;
  }
  const cache = source.flatMap(([word, entry]) =>
    entry.patterns.map((p) => ({ word, zh: entry.zh, pattern: p })));
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const item = cache[Math.floor(Math.random() * cache.length)];
    const labels = Object.entries(CASE_LABELS).filter(([k]) => k !== item.pattern.case);
    const options = shuffle([item.pattern.label, ...shuffle(labels).slice(0, 3).map(([, v]) => v)]);
    out.push({ ...item, options });
  }
  return out;
}
