import { useEffect } from 'react';
import { LETTERS, PRONUNCIATION_RULES } from './alphabet.js';
import { speak, hush } from './speech.js';

const KIND = { vowel: '元音', consonant: '辅音', sign: '符号' };

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
      <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 12H6M12 6l-6 6 6 6" />
    </svg>
  );
}

export default function Alphabet({ onBack }) {
  useEffect(() => () => hush(), []);

  function leave() {
    hush();
    onBack();
  }

  return (
    <div className="page alphabet-page">
      <header className="reading-head alpha-head">
        <button className="round-btn" onClick={leave} aria-label="返回学习页">
          <BackIcon />
        </button>
        <div className="reading-head-copy">
          <span>从零开始</span>
          <h1>俄语字母表</h1>
        </div>
      </header>

      <p className="page-sub alpha-sub">
        33 个字母。点字母听字母名，点例词听读音；下面的发音规则把重音、弱化、清浊同化这些都列全了。
      </p>

      <section className="alpha-list">
        {LETTERS.map((l, i) => (
          <div className="alpha-row" key={l.up}>
            <button
              className="alpha-letter"
              onClick={() => speak(l.say)}
              aria-label={`听字母 ${l.up} 的名称`}
            >
              <b>{l.up} {l.low}</b>
              <em>{KIND[l.kind]}</em>
            </button>
            <div className="alpha-copy">
              <div className="alpha-name">
                <b>{l.name}</b>
                <span>{l.sound}</span>
              </div>
              <p>{l.hint}</p>
              <button
                className="alpha-example"
                onClick={() => speak(l.example)}
                aria-label={`听例词 ${l.example}`}
              >
                <SpeakerIcon />
                <b>{l.example}</b>
                <span>{l.exampleZh}</span>
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="alpha-rules">
        <div className="alpha-rules-head">
          <p className="kicker">发音规则</p>
          <h2>读俄语前先看这几条</h2>
        </div>
        {PRONUNCIATION_RULES.map((rule) => (
          <article className="rule-card" key={rule.title}>
            <h3>{rule.title}</h3>
            <ul>
              {rule.points.map((p, k) => <li key={k}>{p}</li>)}
            </ul>
          </article>
        ))}
      </section>
    </div>
  );
}
