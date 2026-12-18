import { FORM_NOUNS_ALL, FORM_VERBS_ALL, FORM_ADJ_ALL } from './forms-auto.js';

export default function Forms({ onStart }) {
  return (
    <div className="page forms-page">
      <header className="home-head">
        <p className="kicker">变形练习 · {FORM_NOUNS_ALL + FORM_VERBS_ALL + FORM_ADJ_ALL} 词</p>
        <h1 className="home-title">把词，<em>拆开</em></h1>
      </header>

      <section className="hero forms-hero">
        <div className="hero-top">
          <div className="hero-copy">
            <span className="hero-label">A1–B1</span>
            <div className="hero-num">{FORM_NOUNS_ALL}<span> 名词/代词</span></div>
            <p className="hero-note">另有 {FORM_VERBS_ALL} 个动词和 {FORM_ADJ_ALL} 个形容词</p>
          </div>
          <div className="g-figure">
            <b>{FORM_VERBS_ALL}</b>
            <span>动词</span>
          </div>
        </div>
        <div className="hero-stats">
          <div><b>6</b><span>格 × 单复数</span></div>
          <div><b>12</b><span>动词形式</span></div>
          <div><b>10</b><span>每轮题数</span></div>
        </div>
        <button className="hero-btn" onClick={() => onStart('mix')}>
          <span>开始 10 道</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
        </button>
      </section>

      <div className="forms-split">
        <button onClick={() => onStart('noun')}>只练名词变格</button>
        <button onClick={() => onStart('verb')}>只练动词变位</button>
        <button onClick={() => onStart('adj')}>只练形容词</button>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>变形表在哪</h2></div>
        <p className="panel-note">
          学习时翻到卡片背面，点「变形」页签，就能看到这个词的六格或变位，不用另开入口。
        </p>
        <p className="panel-note">
          A1–B1 的名词/代词、动词、形容词按形态词典补齐；A1 常用词人工表优先。词形不带重音。
        </p>
      </section>
    </div>
  );
}
