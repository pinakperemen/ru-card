import { useMemo, useState } from 'react';
import { WORDS, TIERS, TIER_SIZE, TOTAL } from './words.js';
import { speak } from './speech.js';
import WordTabs from './WordTabs.jsx';
import { wordNotes } from './word-notes.js';
import { getIndep, fmtIndepDay } from './indep.js';

const FILTERS = [
  ['all', '全部'],
  ['new', '未学'],
  ['learning', '学习中'],
  ['mastered', '已掌握'],
  ['fav', '收藏'],
];

const RESULT_LIMIT = 200;

function statusOf(state, word) {
  const c = state.cards[word.plain];
  if (!c || !c.seen) return 'new';
  if (c.lv >= 5) return 'mastered';
  return 'learning';
}

function dueText(ts) {
  const d = new Date(ts);
  const now = new Date();
  if (ts <= Date.now()) return '现在到期';
  if (d.toDateString() === now.toDateString()) return '今天';
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export default function Browse({ state, onToggleFav, onFeedback }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [zhMode, setZhMode] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());
  const currentTier = Math.min(TIERS.length - 1, Math.floor(state.nextIndex / TIER_SIZE[0]));
  const perDay = state.settings.dailyNew;
  const totalLessons = Math.floor(TOTAL / perDay) + (TOTAL % perDay >= 15 ? 1 : 0);
  const lessonOf = (i) => Math.min(totalLessons, Math.floor(i / perDay) + 1);
  const posInLesson = (i) => i - (lessonOf(i) - 1) * perDay + 1;
  const currentDay = lessonOf(Math.max(0, Math.min(TOTAL - 1, state.nextIndex)));
  const [expanded, setExpanded] = useState(() => new Set([currentTier]));
  const [openDay, setOpenDay] = useState(currentDay);

  const counts = useMemo(() => {
    const c = { all: TOTAL, new: 0, learning: 0, mastered: 0, fav: state.fav.length };
    for (const w of WORDS) c[statusOf(state, w)] += 1;
    return c;
  }, [state]);

  const tierDone = useMemo(() => {
    const done = new Array(TIERS.length).fill(0);
    for (const w of WORDS) {
      const c = state.cards[w.plain];
      if (c && c.seen > 0) done[w.tier] += 1;
    }
    return done;
  }, [state.cards]);

  const needle = query.trim().toLowerCase();
  const isFiltering = needle !== '' || filter !== 'all';

  const filtered = useMemo(() => {
    return WORDS.filter((w) => {
      if (filter === 'fav' && !state.fav.includes(w.plain)) return false;
      if (filter !== 'all' && filter !== 'fav' && statusOf(state, w) !== filter) return false;
      if (!needle) return true;
      return w.plain.toLowerCase().includes(needle) || w.ru.toLowerCase().includes(needle) || w.zh.includes(needle);
    });
  }, [needle, filter, state]);

  const visible = isFiltering ? filtered.slice(0, RESULT_LIMIT) : filtered;

  const groups = TIERS.map((tier, k) => ({
    tier,
    k,
    items: visible.filter((w) => w.tier === k),
  })).filter((g) => g.items.length > 0);

  const detail = open != null ? WORDS[open] : null;
  const detailCard = detail ? state.cards[detail.plain] : null;
  const detailStatus = detail ? statusOf(state, detail) : 'new';
  const detailNotes = detail ? wordNotes(detail.plain) : [];
  const isFav = detail ? state.fav.includes(detail.plain) : false;

  function toggleZh() {
    setZhMode((v) => !v);
    setRevealed(new Set());
  }

  function toggleTier(k) {
    setExpanded((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  }

  function toggleDay(d) {
    setOpenDay((cur) => (cur === d ? null : d));
  }

  function rowFor(w) {
    const st = statusOf(state, w);
    const hidden = zhMode && !revealed.has(w.plain);
    return (
      <button
        className={`row ${hidden ? 'is-zh' : ''}`}
        key={w.i}
        onClick={() => {
          if (hidden) {
            setRevealed((s) => {
              const next = new Set(s);
              next.add(w.plain);
              return next;
            });
            return;
          }
          setOpen(w.i);
        }}
      >
        <span className={`dot ${st}`} />
        <span className="row-text">
          <b>{hidden ? w.zh : w.ru}</b>
          <em>{hidden ? '点一下看俄语' : w.zh}</em>
        </span>
        <span className="row-pos">{w.posLabel}</span>
        {state.fav.includes(w.plain) && <span className="row-fav">★</span>}
        <span className="row-chev">›</span>
      </button>
    );
  }

  return (
    <div className="page browse">
      <header className="page-head">
        <div>
          <p className="kicker">全部词库</p>
          <h1>{TOTAL} 个词</h1>
        </div>
        <span className="head-badge">五层</span>
      </header>

      <div className="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.4" /><path d="m16 16 4.4 4.4" /></svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜俄语或中文"
          inputMode="search"
          autoComplete="off"
        />
        {query && <button onClick={() => setQuery('')} aria-label="清空">✕</button>}
      </div>

      <div className={`browse-flip ${zhMode ? 'on' : ''}`}>
        <button onClick={toggleZh}>
          {zhMode ? '全部翻回俄语' : '全部翻成中文'}
        </button>
        {zhMode && <span>点单词看俄语</span>}
      </div>

      <div className="chips">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            className={filter === id ? 'on' : ''}
            onClick={() => setFilter(id)}
          >
            {label}
            <em>{counts[id]}</em>
          </button>
        ))}
      </div>

      {groups.length === 0 && (
        <p className="empty">没有找到这样的词。</p>
      )}

      {groups.map(({ tier, k, items }) => {
        const isOpen = isFiltering || expanded.has(k);
        return (
          <section className="tier-block" key={tier.code}>
            <button
              className="tier-head"
              onClick={() => (isFiltering ? null : toggleTier(k))}
              aria-expanded={isOpen}
            >
              <span className="tier-dot" style={{ background: tier.color }} />
              <h2>{tier.name}</h2>
              <em>{tier.code}</em>
              <span className="tier-count">
                {isFiltering ? `${items.length} 个匹配` : `${tierDone[k]} / ${TIER_SIZE[k]}`}
              </span>
              <svg className={`tier-chev ${isOpen ? 'open' : ''}`} viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {isOpen && (() => {
              const byDay = new Map();
              for (const w of items) {
                const d = lessonOf(w.i);
                if (!byDay.has(d)) byDay.set(d, []);
                byDay.get(d).push(w);
              }
              const dayGroups = [...byDay.entries()].sort((a, b) => a[0] - b[0]);
              return (
                <div className="day-list">
                  {dayGroups.map(([d, list]) => {
                    const dayOpen = isFiltering || openDay === d;
                    return (
                      <div className="day-block" key={d}>
                        <button
                          className={`day-head ${dayOpen ? 'open' : ''}`}
                          onClick={() => (isFiltering ? null : toggleDay(d))}
                          aria-expanded={dayOpen}
                        >
                          <b>Урок {d}</b>
                          <svg className="day-chev" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </button>
                        {dayOpen && <div className="rows">{list.map((w) => rowFor(w))}</div>}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        );
      })}

      {isFiltering && filtered.length > RESULT_LIMIT && (
        <p className="list-note">
          找到 {filtered.length} 个，先显示前 {RESULT_LIMIT} 个；再输入一个字缩小范围。
        </p>
      )}

      {detail && (
        <div className="word-modal-backdrop" onClick={() => setOpen(null)}>
          <div className="word-modal" onClick={(e) => e.stopPropagation()}>
            <WordTabs
              key={detail.plain}
              word={detail}
              header={
                <>
                  <div className="wd-top">
                    <span className="tier-chip" style={{ '--tone': TIERS[detail.tier].color }}>
                      {TIERS[detail.tier].name} <em>{TIERS[detail.tier].code}</em>
                    </span>
                    <button
                      className={`star ${isFav ? 'on' : ''}`}
                      onClick={() => onToggleFav(detail.plain)}
                      aria-label={isFav ? '取消收藏' : '收藏'}
                    >
                      {isFav ? '★' : '☆'}
                    </button>
                  </div>

                  <div className="wd-word">{detail.ru}</div>
                  <div className="wd-pos">{detail.posLabel}</div>
                </>
              }
              meaning={
                <>
                  <div className="wt-zh">{detail.zh}</div>
                  {detail.ex && (
                    <div className="example">
                      <p className="ex-ru">{detail.ex}</p>
                      <p className="ex-zh">{detail.exZh}</p>
                    </div>
                  )}
                  {detailNotes.length > 0 && (
                    <>
                      <p className="wt-h">笔记</p>
                      <ul className="wt-notes">
                        {detailNotes.map((note, k) => <li key={k}>{note}</li>)}
                      </ul>
                    </>
                  )}
                </>
              }
              footer={
                <>
                  <div className="sheet-actions compact">
                    <button className="listen" onClick={() => speak(detail.plain)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
                        <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
                      </svg>
                      朗读
                    </button>
                    <span className="sheet-status">
                      {detailStatus === 'new' && '还没学过'}
                      {detailStatus === 'learning' && `复习第 ${detailCard.lv} 级 · 下次 ${dueText(detailCard.due)}`}
                      {detailStatus === 'mastered' && `已掌握 · 下次 ${dueText(detailCard.due)}`}
                    </span>
                  </div>
                  <p className="sheet-day">Урок {lessonOf(detail.i)} · 第 {posInLesson(detail.i)} 个</p>
                  {(() => {
                    const r2c = getIndep(detailCard, 'r2c');
                    const c2r = getIndep(detailCard, 'c2r');
                    return (
                      <div className="wd-indep">
                        <p>无提示回忆（俄→中）：{r2c.seen} 次，答对 {r2c.right} 次；最近一次：{fmtIndepDay(r2c.last)}</p>
                        <p>无提示回忆（中→俄）：{c2r.seen} 次，答对 {c2r.right} 次；最近一次：{fmtIndepDay(c2r.last)}</p>
                      </div>
                    );
                  })()}
                  <button
                    className="word-feedback-link"
                    onClick={() => onFeedback && onFeedback({
                      module: '词库',
                      page: '词条大卡',
                      wordKey: detail.plain,
                      wordRu: detail.ru,
                    })}
                  >
                    反馈这个词
                  </button>
                </>
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
