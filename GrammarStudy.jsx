import { useEffect, useMemo, useRef, useState } from 'react';
import { GRAMMAR_BY_ID } from './grammar.js';
import { grammarZh } from './grammar-zh.js';
import { nextGap } from './store.js';
import { speak } from './speech.js';
import { play } from './sound.js';

const GRADES = [
  { id: 'again', label: '忘记', tone: 'bad' },
  { id: 'hard', label: '模糊', tone: 'warn' },
  { id: 'good', label: '记住', tone: 'good' },
];

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
      <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
    </svg>
  );
}

export default function GrammarStudy({ queue: initialQueue, kind, state, streak, settings, onRate, onExit }) {
  const [queue, setQueue] = useState(initialQueue);
  const [pos, setPos] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [picked, setPicked] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);
  const [stats, setStats] = useState({ fresh: 0, rev: 0, ok: 0 });
  const [teach, setTeach] = useState(() => initialQueue.some((it) => it.isNew));
  const lessons = useMemo(() => {
    const byTag = new Map();
    for (const it of initialQueue) {
      const card = GRAMMAR_BY_ID[it.id];
      if (!card) continue;
      if (!byTag.has(card.tag)) byTag.set(card.tag, []);
      byTag.get(card.tag).push({
        explain: card.explain,
        full: card.prompt.replace('___', card.answer),
        zh: grammarZh(card),
      });
    }
    return [...byTag].map(([tag, items]) => ({ tag, items }));
  }, [initialQueue]);
  const lock = useRef(false);
  const retried = useRef(new Set());

  const item = queue[pos];
  const g = item ? GRAMMAR_BY_ID[item.id] : null;
  const rec = g ? state.gcards[g.id] : null;
  const full = g ? g.prompt.replace('___', g.answer) : '';

  useEffect(() => {
    if (!done && queue.length > 0 && pos >= queue.length) setDone(true);
  }, [pos, queue.length, done]);

  useEffect(() => {
    setAnswered(false);
    setPicked(null);
  }, [pos]);

  useEffect(() => {
    if (!answered) return;
    if (settings.speak) {
      const id = setTimeout(() => speak(full), 220);
      return () => clearTimeout(id);
    }
  }, [answered]);

  function pick(opt) {
    if (answered || lock.current) return;
    setPicked(opt);
    setAnswered(true);
    if (settings.sound) play('flip');
  }

  function reveal() {
    if (answered || lock.current) return;
    setAnswered(true);
    if (settings.sound) play('flip');
  }

  function rate(grade) {
    if (!answered || lock.current || !g) return;
    lock.current = true;
    onRate(g.id, grade, item.isNew);
    if (settings.sound) play(grade);

    setStats((s) => ({
      fresh: s.fresh + (item.isNew ? 1 : 0),
      rev: s.rev + (item.isNew ? 0 : 1),
      ok: s.ok + (grade === 'again' ? 0 : 1),
    }));

    const next = [...queue];
    if (grade === 'again' && !retried.current.has(g.id)) {
      retried.current.add(g.id);
      next.push({ id: g.id, isNew: false });
    }

    setLeaving(true);
    setTimeout(() => {
      setQueue(next);
      setPos((p) => p + 1);
      setAnswered(false);
      setPicked(null);
      setLeaving(false);
      lock.current = false;
    }, 190);
  }

  if (teach && !done) {
    return (
      <div className="study lesson-run">
        <div className="study-head">
          <button className="round-btn" onClick={onExit} aria-label="返回语法">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
          </button>
          <div className="study-meta">
            <span>语法讲解</span>
            <b>{lessons.length} 个点</b>
          </div>
          <div className="mode-pill">先看</div>
        </div>

        <div className="lesson-scroll">
          <p className="lesson-lead">这一轮先看语法，再做题。规则和例句都在下面。</p>
          {lessons.map((l) => (
            <div className="lesson-item" key={l.tag}>
              <span className="g-tag">{l.tag}</span>
              {l.items.map((it, i) => (
                <div className="lesson-rule-block" key={i}>
                  <p className="lesson-rule">{it.explain}</p>
                  <p className="lesson-ex">{it.full}</p>
                  <p className="lesson-zh">{it.zh}</p>
                </div>
              ))}
            </div>
          ))}
        </div>

        <button className="primary lesson-start" onClick={() => setTeach(false)}>开始做题</button>
      </div>
    );
  }

  if (done) {
    const total = stats.fresh + stats.rev;
    const acc = total ? Math.round((stats.ok / total) * 100) : 0;
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">语法完成</p>
          <h1>{stats.fresh > 0 ? '今天的语法练完了' : '语法复习完成'}</h1>
          <p className="done-sub">
            {stats.fresh > 0 ? `${stats.fresh} 张新卡` : ''}
            {stats.fresh > 0 && stats.rev > 0 ? ' · ' : ''}
            {stats.rev > 0 ? `${stats.rev} 张复习` : ''}
          </p>
          <div className="done-grid">
            <div><b>{stats.fresh > 0 ? stats.fresh : stats.rev}</b><span>{stats.fresh > 0 ? '新卡' : '复习'}</span></div>
            <div><b>{acc}%</b><span>记住率</span></div>
            <div><b>{streak}</b><span>连续天数</span></div>
          </div>
          <button className="primary" onClick={onExit}>回到语法</button>
          <p className="done-note">语法卡和单词卡分开记；忘记的十分钟后会再来一次。</p>
        </div>
      </div>
    );
  }

  if (!g) return null;

  const wrong = picked && picked !== g.answer;

  return (
    <div className="study grammar-run">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回语法">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>{kind === 'daily' ? '今日语法' : '语法复习'}</span>
          <b>{Math.min(pos + 1, queue.length)} / {queue.length}</b>
        </div>
        <div className={`mode-pill g-pill ${item.isNew ? '' : 'review'}`}>
          {item.isNew ? '新卡' : '复习'}
        </div>
      </div>

      <div className="study-progress g-progress-line">
        <i style={{ width: `${(pos / Math.max(1, queue.length)) * 100}%` }} />
      </div>

      <div className={`gpivot ${leaving ? 'g-leave' : ''}`} key={pos}>
        <div className={`gcard ${answered ? 'is-answered' : ''}`}>
          <div className="gcard-top">
            <span className="tier-chip g-tag">{g.tag}</span>
            <button className="audio small" onClick={() => speak(full)} aria-label="朗读例句">
              <SpeakerIcon />
            </button>
          </div>

          <div className="gbody">
            <p className="g-prompt">{g.prompt}</p>
            {grammarZh(g) && <p className="g-zh">{grammarZh(g)}</p>}
            {g.hint && <p className="g-hint">基础形式：{g.hint}</p>}

            {g.type === 'choice' && (
              <div className="g-options">
                {g.options.map((opt) => {
                  const isRight = answered && opt === g.answer;
                  const isWrong = answered && picked === opt && opt !== g.answer;
                  return (
                    <button
                      key={opt}
                      className={`g-option ${isRight ? 'right' : ''} ${isWrong ? 'wrong' : ''}`}
                      onClick={() => pick(opt)}
                      disabled={answered}
                    >
                      {opt}
                      {isRight && <em>✓</em>}
                    </button>
                  );
                })}
              </div>
            )}

            {g.type === 'reveal' && !answered && (
              <button className="g-reveal" onClick={reveal}>
                看答案
                <span>先在心里补全</span>
              </button>
            )}

            {answered && (
              <div className="g-answer">
                <span className="g-answer-label">{wrong ? '正确答案' : '答案'}</span>
                <p className="g-answer-text">{g.answer}</p>
                <p className="g-full">{full}</p>
                <p className="g-explain">{g.explain}</p>
              </div>
            )}
          </div>

          <p className="g-foot">
            {g.type === 'choice' ? (answered ? '看懂解释再自评' : '选一个') : (answered ? '看懂解释再自评' : '先补全，再看答案')}
          </p>
        </div>
      </div>

      <div className="rate-bar">
        {answered ? (
          <div className="rate-grid">
            {GRADES.map((r) => (
              <button key={r.id} className="rate-btn" data-tone={r.tone} onClick={() => rate(r.id)}>
                <b>{r.label}</b>
                <span>{nextGap(r.id, rec?.lv || 0)}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="g-wait">{g.type === 'choice' ? '选一个答案' : '想好之后看答案'}</p>
        )}
      </div>
    </div>
  );
}
