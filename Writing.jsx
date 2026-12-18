import { useState } from 'react';
import { writingPlan, hintsFor, checkSentence } from './writing.js';
import { dayKey } from './store.js';

export default function Writing({ state, onExit, onMark }) {
  const day = dayKey();
  const plan = writingPlan(state, day) || { words: [], done: [], ok: [] };
  const words = plan.words;
  const firstOpen = Math.max(0, words.findIndex((w) => !plan.done.includes(w.plain)));

  const [pos, setPos] = useState(firstOpen);
  const [input, setInput] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [check, setCheck] = useState(null);
  const [done, setDone] = useState(false);

  const word = words[pos];
  const total = words.length;

  function next() {
    if (pos + 1 >= total) {
      setDone(true);
      return;
    }
    setPos((p) => p + 1);
    setInput('');
    setRevealed(false);
    setCheck(null);
  }

  function mark(ok) {
    if (!word) return;
    onMark(word.plain, ok);
    next();
  }

  if (done || !word) {
    const okCount = plan.ok.length;
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">今天写完了</p>
          <h1>造了 {total} 句</h1>
          <p className="done-sub">自己觉得成句的 {okCount} / {total}</p>
          <p className="done-note">
            造句没有标准答案，我不判对错。隔一天回头把今天写的念一遍，念着别扭的那句，就是还没到位的地方。
          </p>
          <button className="listen-back" onClick={onExit}>回到句子</button>
        </div>
      </div>
    );
  }

  function reveal() {
    setCheck(checkSentence(word, input));
    setRevealed(true);
  }

  const hints = hintsFor(word);
  const written = plan.done.includes(word.plain);

  return (
    <div className="study sentence-run">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回句子">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>造句</span>
          <b>{pos + 1} / {total}</b>
        </div>
        <div className="mode-pill">{written ? '写过了' : '今天这一批'}</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, total)) * 100}%` }} />
      </div>

      <div className="sentence-scroll">
        <div className="sentence-card">
          <div className="sc-top">
            <span>用这个词写一句</span>
            <span className="f-score">写完 {plan.done.length}</span>
          </div>

          <div className="wr-word">{word.ru}</div>
          <div className="sc-instruction">{word.zh} · {word.posLabel}</div>

          {(hints.government || hints.aspect) && (
            <div className="wr-hints">
              {hints.government && <span>接格：{hints.government}</span>}
              {hints.aspect && <span>体对子：{hints.aspect}</span>}
            </div>
          )}

          <textarea
            className="sc-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="用俄语写一句，写短一点也行…"
            rows={3}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            readOnly={revealed}
          />

          {!revealed ? (
            <button className="primary sc-submit" onClick={reveal} disabled={!input.trim()}>
              写好了
            </button>
          ) : (
            <div className="sc-result">
              {check && (
                <div className={`sc-verdict ${check.ok ? 'ok' : 'no'}`}>
                  {check.ok ? '这句里用上了这个词' : '先看这几处'}
                </div>
              )}
              {check && !check.ok && (
                <ul className="wr-issues">
                  {check.issues.map((t, k) => <li key={k}>{t}</li>)}
                </ul>
              )}
              {check && check.ok && check.hit && (
                <p className="wr-hit">你用的是 {check.hit} 这个形式</p>
              )}
              <p className="wr-self">机器只查了有没有用到这个词、句首有没有大写。语法和用得好不好，自己念一遍判断。</p>
              {word.ex ? (
                <div className="sc-ref">
                  <span>词库里的例句</span>
                  <p>{word.ex}</p>
                  {word.exZh && <p className="wr-exzh">{word.exZh}</p>}
                </div>
              ) : (
                <p className="wr-nohint">这个词没有现成例句，就看你写的那句自己念着顺不顺。</p>
              )}
              <div className="sc-buttons">
                <button className="sc-retry" onClick={() => { setRevealed(false); setCheck(null); }}>回去改</button>
                <button className="sc-override" onClick={() => mark(false)}>还欠一口气</button>
                <button className="sc-next" onClick={() => mark(true)}>
                  {pos + 1 >= total ? '完成' : '写成一句了'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
