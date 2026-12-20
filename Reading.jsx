import { useEffect, useMemo, useRef, useState } from 'react';
import { READINGS, GLOSS } from './reading.js';
import { speak, hush, pauseSpeech, resumeSpeech, isSpeechPaused, canSpeak } from './speech.js';
import { READING_VERDICTS, loadReadingFeedback, saveReadingFeedback } from './feedback.js';

const plainOf = (s) => String(s)
  .normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
  .toLowerCase().replace(/ё/g, 'е');

const PARTS = /([\s.,!?;:—–()«»"…]+)/;

/// 把一段正文拆成「词 / 标点空格」，只给 GLOSS 里有的词挂点击。
function tokenize(text) {
  return String(text).split(PARTS).filter((x) => x !== '');
}

/// 本篇出现的生词（按原形去重），用来列篇末的词表。
function glossList(reading) {
  const seen = new Map();
  const texts = [
    ...(reading.paragraphs || []),
    ...((reading.dialogue || []).map((d) => d.ru)),
  ];
  for (const p of texts) {
    for (const tok of tokenize(p)) {
      if (PARTS.test(tok)) continue;
      const key = plainOf(tok).replace(/[^а-яё-]/g, '');
      const entry = GLOSS[key];
      if (!entry) continue;
      if (!seen.has(entry[0])) seen.set(entry[0], { lemma: entry[0], zh: entry[1], form: tok });
    }
  }
  return [...seen.values()];
}

/// 把一句话渲染成正文：GLOSS 里有的词变成可点的生词按钮。
function renderRich(text, onWord) {
  return tokenize(text).map((tok, k) => {
    if (PARTS.test(tok)) return tok;
    const key = plainOf(tok).replace(/[^а-яё-]/g, '');
    const entry = GLOSS[key];
    if (!entry) return tok;
    return (
      <button
        key={k}
        className="rd-word"
        onClick={(e) => { e.stopPropagation(); onWord({ form: tok, lemma: entry[0], zh: entry[1] }); }}
      >
        {tok}
      </button>
    );
  });
}

/// 篇末的生词表：原形 + 中文，点正文里的词也能看到同样的解释。
function GlossList({ items }) {
  if (!items.length) {
    return (
      <div className="reading-note-block">
        <h3>生词</h3>
        <p className="reading-empty">这篇用的都是你学过的词。</p>
      </div>
    );
  }
  return (
    <div className="reading-note-block">
      <h3>生词 · {items.length}</h3>
      <div className="rd-gloss">
        {items.map((it) => (
          <div className="rd-gloss-row" key={it.lemma}>
            <b>{it.lemma}</b>
            <span>{it.zh}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const glossCount = (r) => glossList(r).length;

function NoteList({ title, items, empty }) {
  return (
    <div className="reading-note-block">
      <h3>{title}</h3>
      {items.length ? (
        <ul>
          {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      ) : (
        <p className="reading-empty">{empty}</p>
      )}
    </div>
  );
}

/// 阅读页底部的轻量反馈：三个选项 + 可选文字，只存本机，随错词本 JSON 一起导出。
function ReadingFeedbackBlock({ reading }) {
  const initial = useMemo(() => loadReadingFeedback()[reading.id] || null, [reading.id]);
  const [verdict, setVerdict] = useState(initial?.verdict || '');
  const [text, setText] = useState(initial?.text || '');
  const [savedAt, setSavedAt] = useState(initial?.updatedAt || 0);
  const [notice, setNotice] = useState('');

  function save(v, t) {
    if (!v && !String(t || '').trim()) return;
    const rec = saveReadingFeedback(reading.id, {
      day: reading.day, title: reading.title, verdict: v, text: t,
    });
    setSavedAt(rec.updatedAt);
    setNotice('已记下，只存在这台设备上，会随错词本 JSON 导出。');
  }

  function pick(v) {
    setVerdict(v);
    setNotice('');
    save(v, text);
  }

  function saveText() {
    save(verdict, text);
  }

  return (
    <section className="panel reading-feedback">
      <div className="panel-head"><h2>这篇读得怎么样？</h2><span>{savedAt ? '已保存' : '只存本机'}</span></div>
      <div className="rf-opts">
        {READING_VERDICTS.map(([id, label]) => (
          <button
            key={id}
            className={`rf-opt ${verdict === id ? 'on' : ''}`}
            onClick={() => pick(id)}
            aria-pressed={verdict === id}
          >
            {label}
          </button>
        ))}
      </div>
      <textarea
        className="rf-text"
        value={text}
        onChange={(e) => { setText(e.target.value.slice(0, 500)); setNotice(''); }}
        placeholder="想多说一点也可以（可选）"
        rows={2}
      />
      <div className="rf-actions">
        <button className="rf-save" onClick={saveText}>保存文字</button>
      </div>
      {notice && <p className="rf-notice">{notice}</p>}
      <p className="rf-id">文章 ID：{reading.id}</p>
    </section>
  );
}

export default function Reading() {
  const [open, setOpen] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [tip, setTip] = useState(null);
  const [dlgAt, setDlgAt] = useState(-1);
  const runRef = useRef(0);
  const reading = open != null ? READINGS[open] : null;
  const glosses = useMemo(() => (reading ? glossList(reading) : []), [reading]);

  useEffect(() => () => { runRef.current += 1; hush(); }, []);

  function stopSpeech() {
    runRef.current += 1;
    hush();
    setSpeaking(false);
    setPaused(false);
    setDlgAt(-1);
  }

  function startRead() {
    if (!reading) return;
    runRef.current += 1;
    setDlgAt(-1);
    const ok = speak(reading.paragraphs.join(' '), 0.85, () => {
      setSpeaking(false);
      setPaused(false);
    });
    setSpeaking(ok);
    setPaused(false);
  }

  /// 整段对话连播：逐句播放，一句播完接下一句。
  function playDialogueFrom(start) {
    if (!reading?.dialogue?.length) return;
    setSpeaking(false);
    setPaused(false);
    const run = runRef.current + 1;
    runRef.current = run;
    const step = (i) => {
      if (runRef.current !== run) return;
      if (i >= reading.dialogue.length) {
        setDlgAt(-1);
        return;
      }
      setDlgAt(i);
      speak(reading.dialogue[i].ru, 0.85, () => {
        if (runRef.current !== run) return;
        setTimeout(() => step(i + 1), 260);
      });
    };
    step(start);
  }

  /// 点单句：只读这一句，并打断整段连播。
  function playSingleLine(i) {
    if (!reading?.dialogue?.[i]) return;
    setSpeaking(false);
    setPaused(false);
    const run = runRef.current + 1;
    runRef.current = run;
    setDlgAt(i);
    speak(reading.dialogue[i].ru, 0.85, () => {
      if (runRef.current !== run) return;
      setDlgAt(-1);
    });
  }

  function stopDialogue() {
    runRef.current += 1;
    hush();
    setDlgAt(-1);
  }

  function leaveReading() {
    stopSpeech();
    setTip(null);
    setOpen(null);
  }

  function togglePause() {
    if (!speaking) return;
    if (isSpeechPaused()) {
      resumeSpeech();
      setPaused(false);
    } else {
      pauseSpeech();
      setPaused(true);
    }
  }

  if (reading) {
    return (
      <div className="page reading-page">
        <header className="reading-head">
          <button className="round-btn" onClick={leaveReading} aria-label="返回阅读列表">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 6l-6 6 6 6" /></svg>
          </button>
          <div className="reading-head-copy">
            <span>День {reading.day}</span>
            <h1>{reading.title}</h1>
          </div>
          <div className="reading-audio-actions">
            <button className="listen reading-listen" onClick={startRead} disabled={!canSpeak}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
                <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
              </svg>
              朗读
            </button>
            <button
              className={`reading-pause ${paused ? 'paused' : ''}`}
              onClick={togglePause}
              disabled={!speaking || !canSpeak}
            >
              {paused ? '继续' : '暂停'}
            </button>
          </div>
        </header>

        <article className="reading-body" onClick={() => setTip(null)}>
          {reading.paragraphs.map((p, i) => (
            <p key={i}>{renderRich(p, setTip)}</p>
          ))}
        </article>

        {reading.dialogue?.length > 0 && (
          <section className="reading-dialogue" onClick={() => setTip(null)}>
            <div className="rd-dlg-head">
              <div className="rd-dlg-copy-head">
                <span className="kicker">对话 · Диало́г</span>
                <h2>今天这一篇的对话</h2>
                <p>跟正文同一个话题。点「播放对话」整段连听，点任意一句可以单听；点蓝字看生词。</p>
              </div>
              <button
                className={`rd-dlg-play ${dlgAt >= 0 ? 'playing' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dlgAt >= 0) stopDialogue();
                  else playDialogueFrom(0);
                }}
              >
                {dlgAt >= 0 ? '停止' : '播放对话'}
              </button>
            </div>
            <div className="rd-dlg-lines">
              {reading.dialogue.map((d, i) => (
                <div
                  key={i}
                  className={`rd-dlg-line ${dlgAt === i ? 'on' : ''}`}
                  onClick={(e) => { e.stopPropagation(); setDlgAt(-1); setTip(null); }}
                >
                  <button
                    className="rd-dlg-who"
                    onClick={(e) => { e.stopPropagation(); playSingleLine(i); }}
                    aria-label={`听 ${d.who} 这一句`}
                  >
                    {d.who}
                  </button>
                  <div className="rd-dlg-body">
                    <p
                      className="rd-dlg-ru"
                      onClick={(e) => { e.stopPropagation(); playSingleLine(i); }}
                    >
                      <span className="rd-dlg-dash">— </span>{renderRich(d.ru, setTip)}
                    </p>
                    <p className="rd-dlg-zh">{d.zh}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="reading-notes">
          <GlossList items={glosses} />
          <NoteList title="语法" items={reading.grammar} empty="无" />
          {reading.unlearnedGrammar?.length > 0 && (
            <NoteList title="未学语法 / 本篇难点" items={reading.unlearnedGrammar} empty="无" />
          )}
        </section>

        <ReadingFeedbackBlock key={reading.id} reading={reading} />

        {tip && (
          <div className="rd-tip" onClick={(e) => e.stopPropagation()}>
            <div className="rd-tip-top">
              <b>{tip.form}</b>
              <button className="rd-tip-x" onClick={() => setTip(null)} aria-label="关闭">✕</button>
            </div>
            <p className="rd-tip-lemma">{tip.lemma} · {tip.zh}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page reading-page">
      <header className="home-head">
        <p className="kicker">每日阅读 · Day 1–10</p>
        <h1 className="home-title">把学过<em>串起来</em></h1>
        <p className="page-sub">Day 1–3 合并一篇，Day 4–10 每天一篇。每篇正文后面跟一段同话题的日常对话，可以连听；篇末只列没学过的生词和本篇语法难点。</p>
      </header>

      <div className="reading-list">
        {READINGS.map((r, i) => (
          <button key={r.id} className="reading-card" onClick={() => setOpen(i)}>
            <span className="reading-card-day">День {r.day}</span>
            <b>{r.title}</b>
            <em>{r.paragraphs.length} 段 · {glossCount(r)} 个生词 · 对话 {r.dialogue?.length || 0} 句</em>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
          </button>
        ))}
      </div>
    </div>
  );
}
