import { useState } from 'react';
import { buildAllFormQuestions } from './forms-auto.js';
import { BY_KEY } from './words.js';

export default function FormsDrill({ mode = 'mix', onExit }) {
  const [questions, setQuestions] = useState(() => buildAllFormQuestions(mode, 10));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [intro, setIntro] = useState(true);

  const q = questions[pos];
  const word = q ? BY_KEY[q.word] : null;

  function choose(opt) {
    if (answered) return;
    setPicked(opt);
    setAnswered(true);
    if (opt === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (pos + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setPos((p) => p + 1);
    setPicked(null);
    setAnswered(false);
  }

  function again() {
    setIntro(false);
    setQuestions(buildAllFormQuestions(mode, 10));
    setPos(0);
    setPicked(null);
    setAnswered(false);
    setScore(0);
    setDone(false);
  }

  if (intro) {
    return (
      <div className="study lesson-run">
        <div className="study-head">
          <button className="round-btn" onClick={onExit} aria-label="返回变形">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
          </button>
          <div className="study-meta"><span>变形 · 先看</span><b>2 个点</b></div>
          <div className="mode-pill">先看</div>
        </div>
        <div className="lesson-scroll">
          <div className="lesson-item">
            <span className="g-tag">名词变格</span>
            <p className="lesson-rule">先看性别和词尾，再把六个格 × 单复数铺开；主格单数是原形，不出题。</p>
            <p className="lesson-ex">кни́га → кни́ги（主格复数）</p>
            <p className="lesson-zh">кни́га → кни́г（属格复数）</p>
          </div>
          <div className="lesson-item">
            <span className="g-tag">动词变位</span>
            <p className="lesson-rule">先分第一/第二变位，再按六个人称变；过去时看性和数。</p>
            <p className="lesson-ex">чита́ть → чита́ю（现在时 я）</p>
            <p className="lesson-zh">идти́ → шёл（过去时阳性）</p>
          </div>
        </div>
        <button className="primary lesson-start" onClick={() => setIntro(false)}>开始 10 道</button>
      </div>
    );
  }

  if (done || !q || !word) {
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">变形完成</p>
          <h1>做完了 {questions.length} 道</h1>
          <p className="done-sub">答对 {score} / {questions.length}</p>
          <button className="primary" onClick={again}>再来一轮</button>
          <p className="done-note">变形是“词形”，不是新词；错的那几个回去看卡片上的变形页。</p>
          <button className="listen-back" onClick={onExit}>回到变形</button>
        </div>
      </div>
    );
  }

  return (
    <div className="study fdrill">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回变形">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>变形练习</span>
          <b>{pos + 1} / {questions.length}</b>
        </div>
        <div className="mode-pill">四选一</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, questions.length)) * 100}%` }} />
      </div>

      <div className="gpivot">
        <div className="gcard fcard">
          <div className="gcard-top">
            <span className="tier-chip g-tag">变形</span>
            {q.auto && <span className="auto-chip">规则</span>}
            <span className="f-score">答对 {score}</span>
          </div>

          <div className="fbody">
            <div className="f-word">{word.ru}</div>
            <div className="f-zh">{word.zh}</div>
            <div className="f-label">{q.label}</div>

            <div className="g-options">
              {q.options.map((opt) => {
                const right = answered && opt === q.answer;
                const wrong = answered && picked === opt && opt !== q.answer;
                return (
                  <button
                    key={opt}
                    className={`g-option ${right ? 'right' : ''} ${wrong ? 'wrong' : ''}`}
                    onClick={() => choose(opt)}
                    disabled={answered}
                  >
                    {opt}
                    {right && <em>✓</em>}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="g-answer">
                <span className="g-answer-label">正确形式</span>
                <p className="g-answer-text">{q.answer}</p>
                <p className="g-explain">{word.ru} · {q.label}</p>
              </div>
            )}
          </div>

          <div className="f-actions">
            {answered ? (
              <button className="primary" onClick={next}>
                {pos + 1 >= questions.length ? '完成' : '下一题'}
              </button>
            ) : (
              <p className="g-wait">选一个形式</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
