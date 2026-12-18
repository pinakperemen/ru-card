import { useState } from 'react';
import { buildAspectQuestions } from './aspects.js';
import { BY_KEY } from './words.js';
import { aspectFormsFor } from './aspect-forms.js';
import FormsView from './FormsView.jsx';

export default function AspectDrill({ onExit }) {
  const [questions, setQuestions] = useState(() => buildAspectQuestions(10));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [intro, setIntro] = useState(true);
  const [pairOpen, setPairOpen] = useState(false);

  const q = questions[pos];
  const card = q?.card;
  const source = card ? BY_KEY[card.word] : null;
  const targetWord = q ? BY_KEY[q.answer] : null;

  function choose(opt) {
    if (answered) return;
    setPairOpen(false);
    setPicked(opt);
    setAnswered(true);
    if (opt === q.answer) setScore((s) => s + 1);
  }

  function next() {
    setPairOpen(false);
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
    setQuestions(buildAspectQuestions(10));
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
          <button className="round-btn" onClick={onExit} aria-label="返回语法">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
          </button>
          <div className="study-meta"><span>体 · 先看</span><b>1 个点</b></div>
          <div className="mode-pill">先看</div>
        </div>
        <div className="lesson-scroll">
          <div className="lesson-item">
            <span className="g-tag">体</span>
            <p className="lesson-rule">未完成体看过程或习惯；完成体看结果。完成体单独算一张卡。</p>
            <p className="lesson-ex">чита́ть — 读（过程 / 习惯）</p>
            <p className="lesson-zh">прочита́ть — 读完（结果）</p>
            <p className="lesson-ex">писа́ть — 写（过程）</p>
            <p className="lesson-zh">написа́ть — 写完（结果）</p>
          </div>
        </div>
        <button className="primary lesson-start" onClick={() => setIntro(false)}>开始 10 道</button>
      </div>
    );
  }

  if (done || !q) {
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">体配对完成</p>
          <h1>做完了 {questions.length} 道</h1>
          <p className="done-sub">答对 {score} / {questions.length}</p>
          <button className="primary" onClick={again}>再来一轮</button>
          <p className="done-note">先记成对的原形；完成体单独算一张卡，不并进未完成体。</p>
          <button className="listen-back" onClick={onExit}>回到语法</button>
        </div>
      </div>
    );
  }

  return (
    <div className="study fdrill">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回语法">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>体配对</span>
          <b>{pos + 1} / {questions.length}</b>
        </div>
        <div className="mode-pill">选对子</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, questions.length)) * 100}%` }} />
      </div>

      <div className="gpivot">
        <div className="gcard fcard">
          <div className="gcard-top">
            <span className="tier-chip g-tag">体</span>
            <span className="f-score">答对 {score}</span>
          </div>

          <div className="fbody">
            <div className="f-word">{source?.ru || card.word}</div>
            <div className="f-zh">{card.zh}</div>
            <div className="f-label">{card.label} → 它的{card.pairLabel}是？</div>

            <div className="g-options">
              {q.options.map((opt) => {
                const right = answered && opt === q.answer;
                const wrong = answered && picked === opt && opt !== q.answer;
                const shown = BY_KEY[opt]?.ru || opt;
                return (
                  <button
                    key={opt}
                    className={`g-option ${right ? 'right' : ''} ${wrong ? 'wrong' : ''}`}
                    onClick={() => choose(opt)}
                    disabled={answered}
                  >
                    {shown}
                    {right && <em>✓</em>}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="g-answer">
                <span className="g-answer-label">对子</span>
                <p className="g-answer-text">
                  {source?.ru || card.word} ↔ {targetWord?.ru || q.answer}
                </p>
                <p className="g-explain">
                  {card.label} ↔ {card.pairLabel}
                  {card.note ? ` · ${card.note}` : ''}
                </p>
                {aspectFormsFor(q.answer) && (
                  <>
                    <button className="aspect-pair-btn" onClick={() => setPairOpen((v) => !v)}>
                      {pairOpen ? '收起对子变位' : '看对子变位'}
                    </button>
                    {pairOpen && (
                      <div className="aspect-pair-form">
                        <FormsView word={{ plain: q.answer }} form={aspectFormsFor(q.answer)} />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="f-actions">
            {answered ? (
              <button className="primary" onClick={next}>
                {pos + 1 >= questions.length ? '完成' : '下一题'}
              </button>
            ) : (
              <p className="g-wait">选它的对子</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
