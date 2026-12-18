import { useEffect, useMemo, useState } from 'react';
import { WORDS, BY_KEY } from './words.js';
import {
  INDEP_DIRS, buildQuiz, checkChinese, checkRussian, quizPool, wrongStressNote,
} from './indep.js';
import { speak, hush } from './speech.js';
import { play } from './sound.js';

const COUNTS = [10, 15, 20];

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 12H6M12 6l-6 6 6 6" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
      <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
    </svg>
  );
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function optionsFor(word, dir) {
  const same = WORDS.filter((w) => w.plain !== word.plain && w.zh && w.zh !== word.zh && w.pos === word.pos);
  const rest = WORDS.filter((w) => w.plain !== word.plain && w.zh && w.zh !== word.zh && w.pos !== word.pos);
  const pool = [...shuffle(same), ...shuffle(rest)];
  const picked = [];
  const seenText = new Set([dir === 'r2c' ? word.zh : word.plain]);
  for (const w of pool) {
    const text = dir === 'r2c' ? w.zh : w.ru;
    const dedupe = dir === 'r2c' ? w.zh : w.plain;
    if (seenText.has(dedupe)) continue;
    seenText.add(dedupe);
    picked.push({ key: w.plain, text });
    if (picked.length >= 3) break;
  }
  return shuffle([{ key: word.plain, text: dir === 'r2c' ? word.zh : word.ru }, ...picked]);
}

export default function IndepQuiz({ state, onRecord, onExit }) {
  const [phase, setPhase] = useState('setup');
  const [dirChoice, setDirChoice] = useState('mixed');
  const [count, setCount] = useState(15);
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState('choice');
  const [answer, setAnswer] = useState('');
  const [selected, setSelected] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [result, setResult] = useState(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [hintText, setHintText] = useState('');
  const [notice, setNotice] = useState('');
  const [stressNote, setStressNote] = useState('');
  const [session, setSession] = useState([]);

  useEffect(() => () => hush(), []);

  const r2cPool = useMemo(() => quizPool(state, 'r2c').length, [state, phase]);
  const c2rPool = useMemo(() => quizPool(state, 'c2r').length, [state, phase]);

  const q = phase === 'quiz' ? questions[idx] : null;
  const word = q ? BY_KEY[q.key] : null;
  const options = useMemo(() => (word ? optionsFor(word, q.dir) : []), [idx, phase, q?.key, q?.dir]);

  // 进入下一题时清空
  useEffect(() => {
    if (!q || !word) return;
    setMode(q.dir === 'r2c' ? 'choice' : 'input');
    setAnswer('');
    setSelected(null);
    setAnswered(false);
    setResult(null);
    setHintUsed(false);
    setHintText('');
    setNotice('');
    setStressNote('');
  }, [idx, phase]);

  function start() {
    const list = buildQuiz(state, dirChoice, count);
    if (!list.length) {
      setNotice('还没有符合条件的词：要从学过且至少隔 1 天、没到下次小测时间的词里抽。先学几个新词，明天再来。');
      return;
    }
    setQuestions(list);
    setIdx(0);
    setSession([]);
    setNotice('');
    setPhase('quiz');
  }

  function leave() {
    hush();
    onExit();
  }

  function markHint(kind) {
    if (answered || !word) return;
    setHintUsed(true);
    if (q.dir === 'r2c') {
      if (kind === 'first') {
        const first = String(word.zh || '').replace(/[，,；;（(].*/g, '').slice(0, 1);
        setHintText(`中文首字：${first}…`);
      } else {
        setHintText(`词性：${word.posLabel}`);
      }
    } else if (kind === 'first') {
      setHintText(`首字母：${String(word.plain || '').slice(0, 1).toUpperCase()}…`);
    } else {
      setHintText(`词性：${word.posLabel}`);
    }
    if (state?.settings?.sound) play('flip');
  }

  function finish(isRight) {
    if (answered || !q) return;
    setAnswered(true);
    setResult(isRight ? 'right' : 'wrong');
    const hinted = hintUsed;
    setSession((s) => [...s, { dir: q.dir, right: isRight, hinted }]);
    if (!hinted) onRecord(q.key, q.dir, isRight, false);
    else onRecord(q.key, q.dir, isRight, true);
    if (state?.settings?.sound) play(isRight && !hinted ? 'good' : 'again');
  }

  function revealAnswer() {
    if (answered || !q) return;
    setAnswered(true);
    setResult('reveal');
    setSession((s) => [...s, { dir: q.dir, right: false, hinted: true, revealed: true }]);
  }

  function submitInput(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (answered || !word) return;
    if (!answer.trim()) { setNotice('先写点什么，或点「看答案」。'); return; }
    let ok;
    if (q.dir === 'r2c') {
      ok = checkChinese(answer, word.zh);
    } else {
      ok = checkRussian(answer, word);
      if (ok) {
        const bad = wrongStressNote(answer, word);
        if (bad) setStressNote(bad);
      }
    }
    finish(ok);
  }

  function pickOption(opt) {
    if (answered || !word) return;
    setSelected(opt.key);
    finish(opt.key === word.plain);
  }

  function next() {
    if (idx + 1 >= questions.length) {
      setPhase('done');
    } else {
      setIdx((i) => i + 1);
    }
  }

  if (phase === 'setup') {
    return (
      <div className="study iq-page">
        <div className="study-head">
          <button className="round-btn" onClick={leave} aria-label="返回学习页">
            <BackIcon />
          </button>
          <div className="study-meta">
            <span>练习 · 无提示独立</span>
            <b>闭卷小测</b>
          </div>
          <div className="mode-pill review">V1</div>
        </div>

        <div className="iq-setup">
          <p className="iq-intro">
            闭卷抽词，先作答再看答案。从学过且至少隔 1 天的词里抽 10–20 个；
            答对后按 1 天 → 7 天 → 30 天排下一次，答错回到 1 天。
          </p>

          <section className="panel">
            <div className="panel-head"><h2>测试方向</h2><span>统计分开记</span></div>
            <div className="iq-dirs">
              <button className={dirChoice === 'mixed' ? 'on' : ''} onClick={() => setDirChoice('mixed')}>混合（默认）</button>
              <button className={dirChoice === 'r2c' ? 'on' : ''} onClick={() => setDirChoice('r2c')}>俄→中</button>
              <button className={dirChoice === 'c2r' ? 'on' : ''} onClick={() => setDirChoice('c2r')}>中→俄</button>
            </div>
            <p className="panel-note">
              可抽：俄→中 {r2cPool} 个 · 中→俄 {c2rPool} 个。只抽已经学过、隔了至少 1 天、今天这个方向还没测过的词。
            </p>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>题量</h2><span>10–20 个</span></div>
            <div className="seg">
              {COUNTS.map((n) => (
                <button key={n} className={count === n ? 'on' : ''} onClick={() => setCount(n)}>{n} 个</button>
              ))}
            </div>
          </section>

          {notice && <p className="backup-notice iq-notice">{notice}</p>}

          <button className="iq-start" onClick={start}>开始闭卷小测</button>
          <p className="iq-idle">小测不改 SRS 的复习等级和到期时间；自动读音默认关闭，答题前不显示例句和翻译。</p>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const indep = session.filter((x) => !x.hinted);
    const rightAll = indep.filter((x) => x.right).length;
    const pct = indep.length ? Math.round((rightAll / indep.length) * 100) : 0;
    const part = (dir) => {
      const arr = session.filter((x) => x.dir === dir);
      const ind = arr.filter((x) => !x.hinted);
      const r = ind.filter((x) => x.right).length;
      return { n: arr.length, ind: ind.length, right: r, hinted: arr.length - ind.length };
    };
    const a = part('r2c'); const b = part('c2r');
    return (
      <div className="study iq-page">
        <div className="study-head">
          <button className="round-btn" onClick={leave} aria-label="返回学习页">
            <BackIcon />
          </button>
          <div className="study-meta">
            <span>本次结果</span>
            <b>闭卷小测</b>
          </div>
        </div>
        <div className="iq-done">
          <div className="iq-done-hero">
            <span>无提示独立成绩</span>
            <b>{indep.length ? `${pct}%` : '样本不足'}</b>
            <p>{indep.length ? `答对 ${rightAll} / ${indep.length}（有提示的 ${session.length - indep.length} 题不计入）` : '这次都用了提示或看了答案，没有记入独立成绩。'}</p>
          </div>
          <section className="panel">
            <div className="panel-head"><h2>按方向分开</h2><span>只计无提示</span></div>
            <div className="iq-done-row">
              <b>俄→中</b>
              <span>抽到 {a.n} 题 · 无提示 {a.ind} 题 · 答对 {a.right} 题{a.hinted ? ` · 有提示 ${a.hinted} 题` : ''}</span>
            </div>
            <div className="iq-done-row">
              <b>中→俄</b>
              <span>抽到 {b.n} 题 · 无提示 {b.ind} 题 · 答对 {b.right} 题{b.hinted ? ` · 有提示 ${b.hinted} 题` : ''}</span>
            </div>
            <p className="panel-note">没到下次小测时间的词不会重复抽；同一词同一方向一天只记第一次。</p>
          </section>
          <div className="iq-done-actions">
            <button className="iq-start" onClick={() => setPhase('setup')}>再测一组</button>
            <button className="iq-secondary" onClick={leave}>返回学习页</button>
          </div>
        </div>
      </div>
    );
  }

  if (!q || !word) return null;
  const dirLabel = q.dir === 'r2c' ? '俄→中' : '中→俄';
  const resultClass = result === 'right' && !hintUsed ? 'good' : result === 'wrong' ? 'bad' : 'warn';
  const resultText = result === 'reveal'
    ? '看了答案，不计成绩'
    : result === 'right' && !hintUsed
      ? '答对了 ✓'
      : result === 'right'
        ? '答对了，但用了提示，不计独立成绩'
        : hintUsed ? '没答对（用了提示，不计独立成绩）' : '没答对';

  return (
    <div className="study iq-page">
      <div className="study-head">
        <button className="round-btn" onClick={leave} aria-label="退出小测">
          <BackIcon />
        </button>
        <div className="study-meta">
          <span>闭卷小测</span>
          <b>{idx + 1} / {questions.length}</b>
        </div>
        <div className="mode-pill iq-dir-pill">{dirLabel}</div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(idx / Math.max(1, questions.length)) * 100}%` }} />
      </div>

      <div className="iq-card" key={idx}>
        <span className="iq-ask">
          {q.dir === 'r2c' ? '这个俄语词是什么意思？' : '这个词用俄语怎么说？'}
        </span>
        {q.dir === 'r2c' ? (
          <div className="iq-word iq-word-ru">{word.ru}</div>
        ) : (
          <div className="iq-word iq-word-zh">{word.zh}</div>
        )}

        {!answered && (
          <>
            <div className="iq-hints">
              <button onClick={() => markHint('first')}>
                提示：{q.dir === 'r2c' ? '中文首字' : '首字母'}
              </button>
              <button onClick={() => markHint('pos')}>词性</button>
              <button className="iq-reveal" onClick={revealAnswer}>看答案（不计成绩）</button>
            </div>
            {hintText && <p className="iq-hint-text">提示：{hintText} · 用了提示，这题不计独立成绩</p>}

            {q.dir === 'r2c' && mode === 'choice' && (
              <div className="iq-options">
                {options.map((o) => (
                  <button key={o.key} onClick={() => pickOption(o)}>{o.text}</button>
                ))}
              </div>
            )}
            {q.dir === 'r2c' && mode === 'input' && (
              <form className="iq-form" onSubmit={submitInput}>
                <input
                  className="iq-input"
                  value={answer}
                  onChange={(e) => { setAnswer(e.target.value); setNotice(''); }}
                  placeholder="输入中文意思"
                  autoComplete="off"
                  autoCapitalize="off"
                />
                <button className="iq-check" type="submit">检查</button>
              </form>
            )}
            {q.dir === 'c2r' && mode === 'input' && (
              <form className="iq-form" onSubmit={submitInput}>
                <input
                  className="iq-input iq-input-ru"
                  value={answer}
                  onChange={(e) => { setAnswer(e.target.value); setNotice(''); }}
                  placeholder="输入俄语单词（可不带重音）"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <button className="iq-check" type="submit">检查</button>
              </form>
            )}
            {q.dir === 'c2r' && mode === 'choice' && (
              <div className="iq-options">
                {options.map((o) => (
                  <button key={o.key} onClick={() => pickOption(o)}>{o.text}</button>
                ))}
              </div>
            )}

            <div className="iq-mode-switch">
              {mode === 'choice' ? (
                <button onClick={() => setMode('input')}>
                  {q.dir === 'r2c' ? '改成输入中文' : '改成输入俄语'}
                </button>
              ) : (
                <button onClick={() => setMode('choice')}>
                  {q.dir === 'r2c' ? '改成四选一' : '改成选俄语选项'}
                </button>
              )}
            </div>
            {notice && <p className="backup-notice iq-notice">{notice}</p>}
          </>
        )}
      </div>

      {answered && (
        <div className={`iq-answer-box ${resultClass}`}>
          <div className={`iq-result ${resultClass}`}>{resultText}</div>
          <div className="iq-answer-main">
            <b>{word.ru}</b>
            <span>{word.zh}</span>
            <em>{word.posLabel}</em>
          </div>
          {word.ex && (
            <div className="iq-ex">
              <p className="ex-ru">{word.ex}</p>
              <p className="ex-zh">{word.exZh}</p>
            </div>
          )}
          <div className="iq-answer-actions">
            <button className="listen" onClick={() => speak(word.plain)}>
              <SpeakerIcon />
              朗读
            </button>
            <span className="iq-dir-note">方向：{dirLabel}</span>
          </div>
          {q.dir === 'c2r' && (
            <p className="iq-note">重音：{word.ru}（重音不计错，但下次先定重音再拼写{stressNote ? `；你标的和正确重音不一样，正确是 ${stressNote}` : ''}）</p>
          )}
          {hintUsed && result !== 'reveal' && (
            <p className="iq-note">这题用了提示，不计入无提示独立成绩。</p>
          )}
          <button className="iq-next" onClick={next}>
            {idx + 1 >= questions.length ? '看本次结果' : '下一题'}
          </button>
        </div>
      )}
    </div>
  );
}
