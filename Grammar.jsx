import { useState, useMemo } from 'react';
import { CASE_TABLE, PREP_USES, PREP_PAIRS, GOVERNMENT, GRAMMAR_TOTAL, GRAMMAR_PER_DAY } from './grammar.js';
import { PREP_REFERENCE, PREP_CASES, PREP_LEVELS } from './prepositions.js';
import { grammarSeen, dueGrammar, unlockedNewCount } from './grammarStore.js';
import { LEVELS, cardsAtLevel } from './grammar-levels.js';
import { dayKey } from './store.js';
import { GOV_WORDS } from './government.js';
import { ASPECT_PAIR_COUNT, ASPECT_CARD_COUNT } from './aspects.js';

const SECTIONS = [
  ['cases', '六格', '名词词尾与用法'],
  ['uses', '一个词，几种用法', `${PREP_USES.length} 个介词，按格拆开`],
  ['pairs', '易混介词', `${PREP_PAIRS.length} 组最容易混的`],
  ['preps', '介词表', `${PREP_REFERENCE.length} 条 · 到 B2`],
  ['gov', '动词支配', `${GOVERNMENT.length} 个常用动词`],
];

const PREP_CASE_LABEL = Object.fromEntries(PREP_CASES);

export default function Grammar({ state, due, onStart, onStartGovernment, onStartAspect }) {
  const [open, setOpen] = useState('cases');
  const [level, setLevel] = useState('all');
  const [prepCase, setPrepCase] = useState('all');
  const [prepLevel, setPrepLevel] = useState('all');
  const [prepQ, setPrepQ] = useState('');
  const preps = useMemo(() => {
    const plainQ = (s) => String(s || '').normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toLowerCase().replace(/ё/g, 'е');
    const q = plainQ(prepQ).trim();
    return PREP_REFERENCE.filter((p) => (
      (prepCase === 'all' || p.case === prepCase)
      && (prepLevel === 'all' || p.level === prepLevel)
      && (!q || plainQ([p.prep, p.meaning, p.ex, p.zh].join(' ')).includes(q))
    ));
  }, [prepCase, prepLevel, prepQ]);
  const today = state.days[dayKey()] || {};
  const newDone = Math.min(GRAMMAR_PER_DAY, today.gn || 0);
  const newLeft = Math.max(0, GRAMMAR_PER_DAY - newDone);
  const levelCards = cardsAtLevel(level);
  const total = level === 'all' ? GRAMMAR_TOTAL : levelCards.length;
  const seen = grammarSeen(state, level);
  const dueLevel = level === 'all' ? due : dueGrammar(state, Date.now(), level);
  // 新卡要等用到的词学过才放出来，所以随时可能“没卡可学”。
  const lockedNew = unlockedNewCount(state, level);
  const waitingForWords = newLeft > 0 && lockedNew === 0;
  const idle = (newLeft === 0 || waitingForWords) && dueLevel.length === 0;

  const cta = idle
    ? (waitingForWords ? '先学新词，再来' : '今天练完了')
    : newLeft > 0
      ? (newDone > 0 ? '继续今天的语法' : '开始今天的语法')
      : `复习 ${dueLevel.length} 张语法卡`;

  const begin = () => {
    if (idle) return;
    onStart(newLeft > 0 ? 'daily' : 'review', level);
  };

  return (
    <div className="page grammar-page">
      <header className="home-head">
        <p className="kicker">语法卡 · {GRAMMAR_TOTAL} 张</p>
        <h1 className="home-title">语法，<em>先弄懂</em></h1>
      </header>

      <div className="prep-filter levels grammar-levels">
        <button className={level === 'all' ? 'on' : ''} onClick={() => setLevel('all')}>全部</button>
        {LEVELS.map((l) => (
          <button key={l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>{l}</button>
        ))}
      </div>

      <section className="hero grammar-hero">
        <div className="hero-top">
          <div className="hero-copy">
            <span className="hero-label">今日语法</span>
            <div className="hero-num">
              {newDone}<span>/{GRAMMAR_PER_DAY}</span>
            </div>
            <p className="hero-note">
              {waitingForWords
                ? '语法卡只讲学过的词，往下多学点词就会解锁'
                : newLeft > 0 ? '新卡先来，到期的复习跟在后面' : dueLevel.length ? `${dueLevel.length} 张到期，复习一下` : '今天没有到期的了'}
            </p>
          </div>
          <div className="g-figure">
            <b>{seen}</b>
            <span>已学 / {total}</span>
          </div>
        </div>

        <div className="hero-stats">
          <div><b>{dueLevel.length}</b><span>到期复习</span></div>
          <div><b>{seen}</b><span>学过的卡</span></div>
          <div><b>{total - seen}</b><span>还没学</span></div>
        </div>

        <button className="hero-btn" onClick={begin} disabled={idle}>
          <span>{cta}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        </button>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>语法练习</h2>
          <span>不写进 SRS</span>
        </div>
        <div className="practice-grid">
          <button className="practice-card" onClick={onStartAspect}>
            <b>体配对</b>
            <span>{ASPECT_PAIR_COUNT} 对 · {ASPECT_CARD_COUNT} 张卡</span>
            <em>完成体单独建卡，给一个体选另一个</em>
          </button>
          <button className="practice-card" onClick={onStartGovernment}>
            <b>动词支配</b>
            <span>{GOV_WORDS.length} 个动词</span>
            <em>给动词，选它接的格</em>
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>语法地图</h2>
          <span>查，不用背</span>
        </div>

        <div className="g-map">
          {SECTIONS.map(([id, title, sub]) => {
            const isOpen = open === id;
            return (
              <div className="g-map-block" key={id}>
                <button
                  className={`g-map-head ${isOpen ? 'open' : ''}`}
                  onClick={() => setOpen(isOpen ? null : id)}
                  aria-expanded={isOpen}
                >
                  <b>{title}</b>
                  <em>{sub}</em>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>

                {isOpen && id === 'cases' && (
                  <div className="g-map-body">
                    <div className="case-grid">
                      <div className="case-row head">
                        <span>格</span><span>阳性</span><span>阴性</span><span>中性</span>
                      </div>
                      {CASE_TABLE.singular.map((r) => (
                        <div className="case-row" key={r.name}>
                          <b>{r.name}<i>{r.q}</i></b>
                          <span>{r.forms[0]}</span>
                          <span>{r.forms[1]}</span>
                          <span>{r.forms[2]}</span>
                        </div>
                      ))}
                    </div>
                    <p className="g-mini">复数</p>
                    <div className="case-grid compact">
                      {CASE_TABLE.plural.map((r) => (
                        <div className="case-row" key={r.name}>
                          <b>{r.name}</b>
                          <span>{r.forms[0]}</span>
                          <span>{r.forms[1]}</span>
                          <span>{r.forms[2]}</span>
                        </div>
                      ))}
                    </div>
                    <p className="g-tip">形容词、代词跟着名词一起变：но́вая кни́га → но́вой кни́ги。先整块记，别只记名词词尾。</p>
                  </div>
                )}

                {isOpen && id === 'uses' && (
                  <div className="g-map-body">
                    {PREP_USES.map((p) => (
                      <div className="prep-use" key={p.prep}>
                        <div className="prep-use-head">
                          <b>{p.prep}</b>
                          <span>{p.hint}</span>
                        </div>
                        {p.uses.map((u, i) => (
                          <div className="prep-use-row" key={i}>
                            <em>{u.case}</em>
                            <span>{u.meaning}</span>
                            <i>{u.ex}</i>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {isOpen && id === 'pairs' && (
                  <div className="g-map-body">
                    {PREP_PAIRS.map((p) => (
                      <div className="prep-pair" key={p.title}>
                        <b>{p.title}</b>
                        <p className="prep-pair-rule">{p.rule}</p>
                        <div className="prep-pair-rows">
                          {p.rows.map(([ru, zh], i) => (
                            <div className="prep-pair-row" key={i}>
                              <i>{ru}</i>
                              <span>{zh}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isOpen && id === 'preps' && (
                  <div className="g-map-body">
                    <div className="prep-filter">
                      <button className={prepCase === 'all' ? 'on' : ''} onClick={() => setPrepCase('all')}>全部格</button>
                      {PREP_CASES.map(([key, label]) => (
                        <button key={key} className={prepCase === key ? 'on' : ''} onClick={() => setPrepCase(key)}>{label}</button>
                      ))}
                    </div>
                    <div className="prep-filter levels">
                      <button className={prepLevel === 'all' ? 'on' : ''} onClick={() => setPrepLevel('all')}>全部</button>
                      {PREP_LEVELS.map((level) => (
                        <button key={level} className={prepLevel === level ? 'on' : ''} onClick={() => setPrepLevel(level)}>{level}</button>
                      ))}
                    </div>
                    <input
                      className="prep-search"
                      value={prepQ}
                      onChange={(e) => setPrepQ(e.target.value)}
                      placeholder="搜介词、中文或例句"
                    />
                    <p className="prep-count">共 {preps.length} 条；介词表只查不背，不占每天十张。</p>
                    <div className="prep-ref">
                      {preps.map((p, i) => (
                        <div className="prep-ref-row" key={`${p.prep}-${p.case}-${i}`}>
                          <div className="prep-ref-head">
                            <b>{p.prep}</b>
                            <span>{PREP_CASE_LABEL[p.case]}</span>
                            <em>{p.level}</em>
                          </div>
                          <p className="prep-ref-meaning">{p.meaning}</p>
                          <p className="prep-ref-ex">{p.ex}</p>
                          <p className="prep-ref-zh">{p.zh}</p>
                          {p.note && <p className="prep-ref-note">{p.note}</p>}
                        </div>
                      ))}
                      {preps.length === 0 && <p className="form-note">没有匹配。换个格、级别或关键词。</p>}
                    </div>
                  </div>
                )}

                {isOpen && id === 'gov' && (
                  <div className="g-map-body">
                    {GOVERNMENT.map((v) => (
                      <div className="g-line" key={v.verb}>
                        <b>{v.verb}</b>
                        <em>{v.case}</em>
                        <i>{v.example}</i>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <p className="foot-note">每天 10 张，{Math.ceil(GRAMMAR_TOTAL / GRAMMAR_PER_DAY)} 天走完；到期复习按 1、3、7、16、35、75 天回来。介词表只查不背，不占这十张。</p>
    </div>
  );
}
