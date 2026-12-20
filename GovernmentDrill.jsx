import { useState } from 'react';
import { buildGovernmentQuestions, governmentFor } from './government.js';
import { BY_KEY } from './words.js';
import { learnedSet } from './grammar-prereq.js';

export default function GovernmentDrill({ onExit, state }) {
  const learned = learnedSet(state);
  const [questions, setQuestions] = useState(() => buildGovernmentQuestions(10, learned));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [intro, setIntro] = useState(true);

  const q = questions[pos];
  const word = q ? BY_KEY[q.word] : null;
  const noWords = questions.length === 0;
  const all = q ? governmentFor(q.word) : null;

  function choose(opt) {
    if (answered) return;
    setPicked(opt);
    setAnswered(true);
    if (opt === q.pattern.label) setScore((s) => s + 1);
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
    setQuestions(buildGovernmentQuestions(10, learned));
    setPos(0);
    setPicked(null);
    setAnswered(false);
    setScore(0);
    setDone(false);
  }

  if (noWords) {
    return (
      <div className="study done-wrap">
        <div className="done">
          <button className="round-btn" onClick={onExit} aria-label="返回语法">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
          </button>
          <p className="kicker">动词支配</p>
          <h1>先去学几个动词</h1>
          <p className="done-sub">这一项只考学过的动词，现在还没有可以出题的词。</p>
          <p className="done-note">继续往下学单词，学到 чита́ть、рабо́тать 这些动词之后，这里就会有题了。</p>
          <button className="listen-back" onClick={onExit}>回到语法</button>
        </div>
      </div>
    );
  }

  if (intro) {
    return (
      <div className="study lesson-run">
        <div className="study-head">
          <button className="round-btn" onClick={onExit} aria-label="返回语法">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
          </button>
          <div className="study-meta"><span>支配 · 先看</span><b>6 个格</b></div>
          <div className="mode-pill">先看</div>
        </div>
        <div className="lesson-scroll">
          <div className="lesson-item">
            <span className="g-tag">支配</span>
            <p className="lesson-rule">动词后面跟哪个格，由动词决定。先看疑问词，再选格。</p>
            <p className="lesson-ex">кто? / что? — 主格</p>
            <p className="lesson-zh">кого́? / чего́? — 属格</p>
            <p className="lesson-zh">кому́? / чему́? — 与格</p>
            <p className="lesson-zh">кого́? / что? — 宾格</p>
            <p className="lesson-zh">кем? / чем? — 工具格</p>
            <p className="lesson-zh">о ком? / о чём? — 前置格</p>
            <p className="lesson-exec">例：помога́ть + кому́? 与格（帮助妈妈）</p>
            <p className="lesson-exec">боя́ться + чего́? 属格（怕黑）</p>
            <p className="lesson-exec">учи́ть + кого́? 宾格 / чему́? 与格</p>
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
          <p className="kicker">支配格完成</p>
          <h1>做完了 {questions.length} 道</h1>
          <p className="done-sub">答对 {score} / {questions.length}</p>
          <button className="primary" onClick={again}>再来一轮</button>
          <p className="done-note">动词后面跟哪个格，先记最常用的一个搭配；多格动词按问题里的疑问词判断。</p>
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
          <span>动词支配</span>
          <b>{pos + 1} / {questions.length}</b>
        </div>
        <div className="mode-pill">选格</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, questions.length)) * 100}%` }} />
      </div>

      <div className="gpivot">
        <div className="gcard fcard">
          <div className="gcard-top">
            <span className="tier-chip g-tag">支配</span>
            <span className="f-score">答对 {score}</span>
          </div>

          <div className="fbody">
            <div className="f-word">{word?.ru || q.word}</div>
            <div className="f-zh">{word?.zh || q.zh || ''}</div>
            <div className="f-label">{q.pattern.q} 后面接哪个格？</div>

            <div className="g-options">
              {q.options.map((opt) => {
                const right = answered && opt === q.pattern.label;
                const wrong = answered && picked === opt && opt !== q.pattern.label;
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
                <span className="g-answer-label">正确支配</span>
                <p className="g-answer-text">{q.pattern.q} → {q.pattern.label}</p>
                {all && all.patterns.length > 1 && (
                  <p className="g-explain">
                    这个词还可以：{all.patterns.map((p) => `${p.q} ${p.label}`).join(' · ')}
                  </p>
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
              <p className="g-wait">选一个格</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
