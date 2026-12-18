import { useState } from 'react';
import { buildSentenceQuestions, gradeAnswer } from './sentences.js';

export default function SentenceDrill({ mode = 'zh', onExit, state }) {
  const [questions, setQuestions] = useState(() => buildSentenceQuestions(mode, 10, state));
  const [pos, setPos] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [counted, setCounted] = useState(false);
  const [overridden, setOverridden] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[pos];
  const total = questions.length;

  function submit() {
    if (!q || result || !input.trim()) return;
    const res = gradeAnswer(input, q.keywords);
    setResult(res);
    if (res.pass) {
      setScore((s) => s + 1);
      setCounted(true);
    }
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function override() {
    if (!counted) {
      setScore((s) => s + 1);
      setCounted(true);
      setOverridden(true);
    }
  }

  function retry() {
    if (counted) return;
    setResult(null);
    setInput('');
  }

  function next() {
    if (pos + 1 >= total) {
      setDone(true);
      return;
    }
    setPos((p) => p + 1);
    setInput('');
    setResult(null);
    setCounted(false);
    setOverridden(false);
  }

  function again() {
    setQuestions(buildSentenceQuestions(mode, 10, state));
    setPos(0);
    setInput('');
    setResult(null);
    setCounted(false);
    setOverridden(false);
    setScore(0);
    setDone(false);
  }

  if (done || !q) {
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">句子完成</p>
          <h1>写完 {total} 句</h1>
          <p className="done-sub">过了 {score} / {total}</p>
          <button className="primary" onClick={again}>再来一轮</button>
          <p className="done-note">写不出来的时候先抓关键词：谁、做什么、什么对象；再看时态和体。</p>
          <button className="listen-back" onClick={onExit}>回到句子</button>
        </div>
      </div>
    );
  }

  return (
    <div className="study sentence-run">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回句子">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>句子</span>
          <b>{pos + 1} / {total}</b>
        </div>
        <div className="mode-pill">{mode === 'rewrite' ? '改写' : '中译俄'}</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, total)) * 100}%` }} />
      </div>

      <div className="sentence-scroll">
        <div className="sentence-card">
          <div className="sc-top">
            <span>{mode === 'rewrite' ? '改写句子' : '中文 → 俄语'}</span>
            <span className="f-score">过了 {score}</span>
          </div>

          {mode === 'rewrite' ? (
            <>
              <div className="sc-label">原句</div>
              <p className="sc-ru">{q.prompt}</p>
              <div className="sc-instruction">{q.instruction}</div>
            </>
          ) : (
            <>
              <div className="sc-label">中文</div>
              <p className="sc-zh">{q.prompt}</p>
              <div className="sc-instruction">用俄语写出来</div>
            </>
          )}

          <textarea
            className="sc-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="用俄语写…"
            rows={3}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            readOnly={!!result}
          />

          {!result && (
            <button className="primary sc-submit" onClick={submit} disabled={!input.trim()}>
              提交
            </button>
          )}

          {result && (
            <div className="sc-result">
              <div className={`sc-verdict ${result.pass || overridden ? 'ok' : 'no'}`}>
                {overridden ? '已按你对计' : result.pass ? '关键词够了' : '关键词还差一点'}
              </div>
              <p className="sc-hits">
                命中 {result.hit} / {result.total}（需要 {result.need}）
              </p>
              {result.missed.length > 0 && (
                <p className="sc-missed">没对上：{result.missed.join(' · ')}</p>
              )}
              <div className="sc-ref">
                <span>参考答案</span>
                <p>{q.answer}</p>
              </div>
              <div className="sc-buttons">
                {!counted && <button className="sc-override" onClick={override}>算我对</button>}
                {!counted && <button className="sc-retry" onClick={retry}>再写一次</button>}
                <button className="sc-next" onClick={next}>
                  {pos + 1 >= total ? '完成' : '下一句'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
