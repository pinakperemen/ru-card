import { useEffect, useState } from 'react';
import { EXAMPLES, plainOf } from './words.js';
import { speak } from './speech.js';

const ROUND = 10;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function optionsFor(correct) {
  const pool = shuffle(EXAMPLES.filter((x) => x.exZh !== correct));
  const out = [correct];
  for (const x of pool) {
    if (out.length >= 3) break;
    if (!out.includes(x.exZh)) out.push(x.exZh);
  }
  return shuffle(out);
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
      <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
    </svg>
  );
}

export default function Listening({ onExit }) {
  const [order, setOrder] = useState(() => shuffle(EXAMPLES.map((_, i) => i)).slice(0, ROUND));
  const [pos, setPos] = useState(0);
  const [options, setOptions] = useState([]);
  const [picked, setPicked] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const item = EXAMPLES[order[pos]];
  const total = order.length;

  useEffect(() => {
    if (!item) return;
    setPicked(null);
    setAnswered(false);
    setRevealed(false);
    setOptions(optionsFor(item.exZh));
    const id = setTimeout(() => speak(plainOf(item.ex)), 240);
    return () => clearTimeout(id);
  }, [pos, order]);

  function choose(opt) {
    if (answered) return;
    setPicked(opt);
    setAnswered(true);
    if (opt === item.exZh) setScore((s) => s + 1);
  }

  function reveal() {
    setRevealed(true);
  }

  function next() {
    if (pos + 1 >= total) {
      setDone(true);
      return;
    }
    setPos((p) => p + 1);
  }

  function again() {
    setOrder(shuffle(EXAMPLES.map((_, i) => i)).slice(0, ROUND));
    setPos(0);
    setScore(0);
    setDone(false);
  }

  if (done || !item) {
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">听力完成</p>
          <h1>听了 {total} 句</h1>
          <p className="done-sub">听懂 {score} / {total}</p>
          <button className="primary" onClick={again}>再听一轮</button>
          <p className="done-note">听的时候先抓住整句，再回头对词。</p>
          <button className="listen-back" onClick={onExit}>回到首页</button>
        </div>
      </div>
    );
  }

  const correct = picked === item.exZh;

  return (
    <div className="study listen-run">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回首页">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>听句子</span>
          <b>{Math.min(pos + 1, total)} / {total}</b>
        </div>
        <div className="mode-pill review">听力</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, total)) * 100}%` }} />
      </div>

      <div className="lpivot">
        <div className="lcard">
          <div className="lcard-top">
            <span className="l-stage">先听 · 再选意思</span>
            <span className="l-score">听懂 {score}</span>
          </div>

          {!revealed ? (
            <>
              <button className="l-speaker" onClick={() => speak(plainOf(item.ex))} aria-label="再听一遍">
                <SpeakerIcon />
              </button>
              <p className="l-hint">{answered ? (correct ? '听对了，自己念一遍，再看原文。' : '正确意思在绿色那句，自己念一遍，再看原文。') : '先听一遍，再选它的意思。'}</p>

              <div className="l-options">
                {options.map((opt) => {
                  const isRight = answered && opt === item.exZh;
                  const isWrong = answered && picked === opt && opt !== item.exZh;
                  return (
                    <button
                      key={opt}
                      className={`l-option ${isRight ? 'right' : ''} ${isWrong ? 'wrong' : ''}`}
                      onClick={() => choose(opt)}
                      disabled={answered}
                    >
                      {opt}
                      {isRight && <em>✓</em>}
                    </button>
                  );
                })}
              </div>

              <div className="l-actions">
                <button onClick={() => speak(plainOf(item.ex))}>再听一遍</button>
                <button onClick={() => speak(plainOf(item.ex), 0.65)}>慢速</button>
                {answered ? (
                  <button className="l-reveal" onClick={reveal}>我念完了，看原文</button>
                ) : (
                  <button className="l-skip" onClick={reveal}>直接看原文</button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="l-sentence">{item.ex}</p>
              <p className="l-zh">{item.exZh}</p>
              <div className="l-actions">
                <button onClick={() => speak(plainOf(item.ex))}>再听一遍</button>
                <button onClick={() => speak(plainOf(item.ex), 0.65)}>慢速</button>
              </div>
              <p className="l-shadow">跟读一遍：先跟它的重音，再连成整句。</p>
              <button className="primary" onClick={next}>
                {pos + 1 >= total ? '完成' : '下一句'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
