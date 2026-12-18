import { useEffect, useRef, useState } from 'react';
import { WORDS, TOTAL } from './words.js';
import { nextGap } from './store.js';
import { speak } from './speech.js';
import { play } from './sound.js';
import WordTabs from './WordTabs.jsx';
import { wordNotes } from './word-notes.js';

const GRADES = [
  { id: 'again', label: '忘记', tone: 'bad' },
  { id: 'hard', label: '模糊', tone: 'warn' },
  { id: 'good', label: '记住', tone: 'good' },
];

function wordSize(text) {
  const n = [...text].length;
  if (n > 16) return 26;
  if (n > 13) return 30;
  if (n > 10) return 36;
  if (n > 7) return 44;
  return 56;
}


function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
      <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
    </svg>
  );
}

export default function Study({ queue: initialQueue, kind, state, streak, settings, backlog = 0, onRate, onExit }) {
  const [queue, setQueue] = useState(initialQueue);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [done, setDone] = useState(false);
  const [stats, setStats] = useState({ fresh: 0, rev: 0, ok: 0 });
  const lock = useRef(false);
  const retried = useRef(new Set());
  const spokenFor = useRef(-1);

  const item = queue[pos];
  const word = item ? WORDS[item.i] : null;
  const notes = word ? wordNotes(word.plain) : [];
  const card = word ? state.cards[word.plain] : null;

  useEffect(() => {
    if (!done && queue.length > 0 && pos >= queue.length) setDone(true);
  }, [pos, queue.length, done]);

  useEffect(() => {
    if (!word) return;
    setFlipped(false);
    if (settings.speak && spokenFor.current !== pos) {
      spokenFor.current = pos;
      const id = setTimeout(() => speak(word.plain), 260);
      return () => clearTimeout(id);
    }
  }, [pos]);


  useEffect(() => {
    if (done && settings.sound) play('finish');
  }, [done]);

  function flip() {
    if (lock.current || done || !word) return;
    setFlipped((f) => !f);
    if (settings.sound) play('flip');
  }

  function rate(grade) {
    if (lock.current || !flipped || !item) return;
    lock.current = true;
    const isNew = item.isNew;
    onRate(item.key, grade, isNew);
    if (settings.sound) play(grade);

    setStats((s) => ({
      fresh: s.fresh + (isNew ? 1 : 0),
      rev: s.rev + (isNew ? 0 : 1),
      ok: s.ok + (grade === 'again' ? 0 : 1),
    }));

    const next = [...queue];
    if (grade === 'again' && !retried.current.has(item.key)) {
      retried.current.add(item.key);
      next.push({ i: item.i, key: item.key, isNew: false });
    }

    setLeaving(grade);
    setTimeout(() => {
      setQueue(next);
      setPos((p) => p + 1);
      setFlipped(false);
      setLeaving(null);
      lock.current = false;
    }, 190);
  }

  if (done) {
    const total = stats.fresh + stats.rev;
    const acc = total ? Math.round((stats.ok / total) * 100) : 0;
    const courseDone = state.nextIndex >= TOTAL;
    return (
      <div className="study done-wrap">
        <div className="done">
          <div className="done-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 25.5 20.5 33 35.5 16" /></svg>
          </div>
          <p className="kicker">今日完成</p>
          <h1>{kind === 'mistake' ? '总忘的词练完了' : courseDone && stats.fresh > 0 ? `全部 ${TOTAL} 个词，学完了` : stats.fresh > 0 ? '今天的新词学完了' : '复习完成'}</h1>
          <p className="done-sub">
            {kind === 'mistake' ? (
              `${stats.rev} 次总忘练习`
            ) : (
              <>
                {stats.fresh > 0 ? `${stats.fresh} 个新词` : ''}
                {stats.fresh > 0 && stats.rev > 0 ? ' · ' : ''}
                {stats.rev > 0 ? `${stats.rev} 次复习` : ''}
              </>
            )}
          </p>

          <div className="done-grid">
            <div><b>{kind === 'mistake' ? stats.rev : stats.fresh > 0 ? stats.fresh : stats.rev}</b><span>{kind === 'mistake' ? '练习' : stats.fresh > 0 ? '新词' : '复习'}</span></div>
            <div><b>{acc}%</b><span>记住率</span></div>
            <div><b>{streak}</b><span>连续天数</span></div>
          </div>

          {backlog > 0 && (
            <p className="done-backlog">还有 {backlog} 个到期没处理，下次继续。</p>
          )}

          <button className="primary" onClick={onExit}>回到首页</button>
          <p className="done-note">
            {kind === 'mistake'
              ? '总忘练习只记录自己的结果，不改变记忆曲线；这个词之后仍按原来的复习时间回来。'
              : '忘记的词十分钟后还会再来；其余按记忆曲线回来。'}
          </p>
        </div>
      </div>
    );
  }

  if (!word) return null;

  return (
    <div className="study">
      <div className="study-head">
        <button className="round-btn" onClick={onExit} aria-label="返回首页">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
        </button>
        <div className="study-meta">
          <span>{kind === 'daily' ? '今日学习' : kind === 'mistake' ? '总忘练习' : '复习'}</span>
          <b>{Math.min(pos + 1, queue.length)} / {queue.length}</b>
        </div>
        <div className={`mode-pill ${kind === 'daily' ? '' : 'review'}`}>
          {item.isNew ? '新词' : '复习'}
        </div>
      </div>

      <div className="study-progress">
        <i style={{ width: `${(pos / Math.max(1, queue.length)) * 100}%` }} />
      </div>

      <div className={`pivot ${leaving ? `leave-${leaving}` : ''}`} key={pos}>
        <div className={`card ${flipped ? 'is-flipped' : ''}`} onClick={flip}>
          <div className="face front" aria-hidden={flipped}>
            <div className="word" style={{ fontSize: wordSize(word.ru) }}>{word.ru}</div>
          </div>

          <div className="face back" aria-hidden={!flipped}>
            <WordTabs
              key={word.plain}
              variant="study"
              word={word}
              header={
                <div className="back-top">
                  <div>
                    <div className="back-word">{word.ru}</div>
                    <div className="back-pos">{word.posLabel}</div>
                  </div>
                  <button
                    className="audio small"
                    onClick={(e) => { e.stopPropagation(); speak(word.plain); }}
                    aria-label="朗读"
                  >
                    <SpeakerIcon />
                  </button>
                </div>
              }
              meaning={
                <>
                  <div className="wt-zh">{word.zh}</div>
                  {word.ex && (
                    <div className="example">
                      <p className="ex-ru">{word.ex}</p>
                      <p className="ex-zh">{word.exZh}</p>
                    </div>
                  )}
                  {notes.length > 0 && (
                    <>
                      <p className="wt-h">笔记</p>
                      <ul className="wt-notes">
                        {notes.map((note, k) => <li key={k}>{note}</li>)}
                      </ul>
                    </>
                  )}
                </>
              }
            />
          </div>
        </div>
      </div>

      <div className="rate-bar">
        {flipped ? (
          <div className="rate-grid">
            {GRADES.map((g) => (
              <button
                key={g.id}
                className="rate-btn"
                data-tone={g.tone}
                onClick={() => rate(g.id)}
              >
                <b>{g.label}</b>
                <span>{kind === 'mistake' ? '只记总忘练习' : nextGap(g.id, card?.lv || 0)}</span>
              </button>
            ))}
          </div>
        ) : (
          <button className="reveal-btn" onClick={flip}>
            显示释义
            <span>先在心里想一遍</span>
          </button>
        )}
      </div>

    </div>
  );
}
