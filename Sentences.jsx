import { SENTENCE_COUNTS, learnedSentenceCount } from './sentences.js';
import { PICK_COUNTS, DEFAULT_WRITING_COUNT } from './writing.js';
import { dayKey } from './store.js';

export default function Sentences({ onStart, onStartWriting, onSettings, state }) {
  const learned = learnedSentenceCount(state);
  const count = state.settings.writingCount || DEFAULT_WRITING_COUNT;
  let learnedWords = 0;
  for (const k in state.cards) if (state.cards[k].seen > 0) learnedWords += 1;
  const todayPlan = state.writing && state.writing[dayKey()];
  return (
    <div className="page sentence-page">
      <header className="home-head">
        <p className="kicker">句子 · 自己写</p>
        <h1 className="home-title">写一句，<em>才算会</em></h1>
      </header>

      <section className="hero sentence-hero">
        <div className="hero-top">
          <div className="hero-copy">
            <span className="hero-label">产出练习</span>
            <div className="hero-num">{learned}<span> / {SENTENCE_COUNTS.zh} 可练</span></div>
            <p className="hero-note">只出学过的词；学得越多，句子越多</p>
          </div>
          <div className="g-figure">
            <b>{SENTENCE_COUNTS.rewrite}</b>
            <span>道改写</span>
          </div>
        </div>

        <div className="hero-stats">
          <div><b>{learned}</b><span>中译俄</span></div>
          <div><b>{SENTENCE_COUNTS.rewrite}</b><span>改写</span></div>
          <div><b>10</b><span>每轮</span></div>
        </div>

        <div className="sentence-actions">
          <button className="hero-btn" onClick={() => onStart('zh')} disabled={learned === 0}>
            <span>{learned === 0 ? '先学几个词再来写' : learned < 10 ? `中译俄 可练 ${learned} 句` : '中译俄 10 句'}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
          <button className="sentence-ghost" onClick={() => onStart('rewrite')}>改写 10 句</button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><h2>每天造句</h2><span>{count} 个词</span></div>
        <p className="panel-note">
          从你学过的词里挑一批，每个词自己写一句。不判对错，写完全给例句对照，再选「成句了」还是「还欠一口气」。
          挑的是忘得多的、等级低的、最近学的；最近三天写过的不再出现。
        </p>
        <div className="seg">
          {PICK_COUNTS.map((n) => (
            <button
              key={n}
              className={count === n ? 'on' : ''}
              onClick={() => onSettings({ writingCount: n })}
            >
              {n} 个
            </button>
          ))}
        </div>
        <button className="listen-start wr-start" onClick={onStartWriting} disabled={learnedWords === 0}>
          {learnedWords === 0
            ? '先去学几个词'
            : (todayPlan && todayPlan.done && todayPlan.done.length
              ? '继续今天的造句'
              : `今天造句 ${Math.min(count, learnedWords)} 个`)}
        </button>
      </section>

      <section className="panel">
        <div className="panel-head"><h2>怎么判</h2><span>不抠语法</span></div>
        <p className="panel-note">
          按关键词命中率算，60% 就过；标点、大小写、重音都不计较。答案不唯一时，点「算我对」。
        </p>
        <p className="panel-note">
          中译俄只从你学过的词里随机抽：已学 {learned} / {SENTENCE_COUNTS.zh} 句；改写 {SENTENCE_COUNTS.rewrite} 句固定，练过去时和完成体。
        </p>
      </section>
    </div>
  );
}
