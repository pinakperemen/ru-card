import { useEffect, useMemo, useState } from 'react';
import { WORDS, TIERS, TOTAL, TOTAL_DAYS, TIER_SIZE, PER_DAY, BY_KEY, EXAMPLES } from './words.js';
import {
  loadState, saveState, defaultState, dayKey, applyRating, dueKeys,
  streakOf, learnedCount, masteredCount, reviewBatch, MISTAKE_THRESHOLD, isMistakeCleared, applyMistakePractice,
} from './store.js';
import Study from './Study.jsx';
import Browse from './Browse.jsx';
import Me from './Me.jsx';
import Grammar from './Grammar.jsx';
import Listening from './Listening.jsx';
import Forms from './Forms.jsx';
import FormsDrill from './FormsDrill.jsx';
import GovernmentDrill from './GovernmentDrill.jsx';
import AspectDrill from './AspectDrill.jsx';
import Sentences from './Sentences.jsx';
import SentenceDrill from './SentenceDrill.jsx';
import Writing from './Writing.jsx';
import MemoryChart from './MemoryChart.jsx';
import MemoryLevelChart from './MemoryLevelChart.jsx';
import GrammarStudy from './GrammarStudy.jsx';
import Reading from './Reading.jsx';
import Feedback from './Feedback.jsx';
import Alphabet from './Alphabet.jsx';
import IndepQuiz from './IndepQuiz.jsx';
import { recordIndep } from './indep.js';
import {
  dueGrammar, grammarNewIds, applyGrammarRating, GRAMMAR_PER_DAY,
} from './grammarStore.js';
import { ensureWritingPlan, markWriting, DEFAULT_WRITING_COUNT } from './writing.js';
import { play } from './sound.js';
import './style.css';

const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function Ring({ value, size = 96, stroke = 8 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className="ring-value"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-label">{Math.round(pct * 100)}<i>%</i></span>
    </div>
  );
}

function Icon({ name }) {
  if (name === 'today') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.2" y="5" width="13.6" height="16" rx="3" />
        <path d="M8.4 2.6v5M17.6 8.4H21v10.2a2.4 2.4 0 0 1-2.4 2.4H9" />
      </svg>
    );
  }
  if (name === 'grammar') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20l4.2-1 9.6-9.6a2 2 0 0 0 0-2.8l-.4-.4a2 2 0 0 0-2.8 0L5 15.8z" />
        <path d="M13.5 6.5l4 4" />
      </svg>
    );
  }
  if (name === 'forms') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2.6" />
        <path d="M3.6 9.4h16.8M9.8 9.4v10" />
      </svg>
    );
  }
  if (name === 'sentences') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4.5 19.5h15M4.5 19.5l1-4L16 5a2.1 2.1 0 0 1 3 3L8.5 18.5z" />
      </svg>
    );
  }
  if (name === 'reading') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H11v16H6.2A2.2 2.2 0 0 0 4 21.2z" />
        <path d="M20 5.2A2.2 2.2 0 0 0 17.8 3H13v16h4.8A2.2 2.2 0 0 1 20 21.2z" />
      </svg>
    );
  }
  if (name === 'words') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 4.6A2.6 2.6 0 0 1 6.6 2H20v17.4H6.6A2.6 2.6 0 0 0 4 22z" />
        <path d="M4 19.4A2.6 2.6 0 0 1 6.6 22H20M8.4 7h7.2M8.4 11h5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.4 21a7.6 7.6 0 0 1 15.2 0" />
    </svg>
  );
}

export default function App() {
  const [state, setState] = useState(loadState);
  const [tab, setTab] = useState('today');
  const [session, setSession] = useState(null);
  const [gsession, setGsession] = useState(null);
  const [listening, setListening] = useState(false);
  const [formsMode, setFormsMode] = useState(null);
  const [grammarDrill, setGrammarDrill] = useState(null);
  const [sentenceMode, setSentenceMode] = useState(null);
  const [writingMode, setWritingMode] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [alphabetOpen, setAlphabetOpen] = useState(false);
  const [indepOpen, setIndepOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const now = Date.now();
  const today = dayKey();
  const todayStats = { n: 0, r: 0, ok: 0, ...(state.days[today] || {}) };
  const target = state.settings.dailyNew;
  const due = dueKeys(state, now);
  const duePlan = reviewBatch(due.length);
  const backlog = Math.max(0, due.length - duePlan);
  const gdue = dueGrammar(state, now);
  const streak = streakOf(state.days);
  const learned = learnedCount(state);
  const mastered = masteredCount(state);
  const finishedAll = state.nextIndex >= TOTAL || learned >= TOTAL;
  const totalLessons = Math.floor(TOTAL / target) + (TOTAL % target >= 15 ? 1 : 0);
  const currentLesson = Math.min(totalLessons, Math.floor(Math.min(TOTAL - 1, state.nextIndex) / target) + 1);
  const newLeft = finishedAll ? 0 : Math.max(0, target - todayStats.n);

  const allMistakes = useMemo(() => {
    return Object.keys(state.cards)
      .filter((k) => state.cards[k].lapses >= MISTAKE_THRESHOLD && BY_KEY[k])
      .sort((a, b) => state.cards[b].lapses - state.cards[a].lapses)
      .map((key) => ({ key, lapses: state.cards[key].lapses, mistakeSeen: state.cards[key].mistakeSeen || 0, mistakeWrong: state.cards[key].mistakeWrong || 0, word: BY_KEY[key], cleared: isMistakeCleared(state.cards[key]) }));
  }, [state.cards]);
  const mistakes = useMemo(() => allMistakes.filter((m) => !m.cleared), [allMistakes]);
  const clearedMistakes = useMemo(() => allMistakes.filter((m) => m.cleared), [allMistakes]);

  const tierLearned = useMemo(() => {
    const counts = new Array(TIERS.length).fill(0);
    for (const k in state.cards) {
      const w = BY_KEY[k];
      if (w && state.cards[k].seen > 0) counts[w.tier] += 1;
    }
    return counts;
  }, [state.cards]);

  // 两个入口分开：'daily' 只出新词，'review' 只出到期复习，互不混在一起。
  function beginSession(kind) {
    const at = Date.now();
    const dueNow = dueKeys(state, at);
    const fresh = [];
    if (kind === 'daily') {
      const done = (state.days[dayKey()] || {}).n || 0;
      const need = Math.max(0, target - done);
      for (let i = state.nextIndex; i < WORDS.length && fresh.length < need; i += 1) {
        const w = WORDS[i];
        const c = state.cards[w.plain];
        if (!c || !c.seen) fresh.push({ i, key: w.plain, isNew: true });
      }
      if (!fresh.length) return;
      setSession({ kind, queue: fresh, backlog: 0 });
      return;
    }
    if (!dueNow.length) return;
    const reviews = dueNow
      .slice(0, reviewBatch(dueNow.length))
      .map((k) => ({ i: BY_KEY[k].i, key: k, isNew: false }));
    setSession({
      kind: 'review',
      queue: reviews,
      backlog: Math.max(0, dueNow.length - reviews.length),
    });
  }

  function handleRate(key, grade, isNew, reverse) {
    setState((s) => {
      // 总忘练习完全独立：不碰复习次数、记忆等级、到期时间、最近评分。
      if (session?.kind === 'mistake') {
        return applyMistakePractice(s, key, grade);
      }
      const next = applyRating(s, key, grade, isNew, reverse);
      const i = BY_KEY[key] ? BY_KEY[key].i : -1;
      // 新词只有真正答过才算学过，中途退出不会白占进度。
      return isNew && i >= next.nextIndex ? { ...next, nextIndex: i + 1 } : next;
    });
    if (state.settings.sound) play(grade);
  }

  function beginGrammar(kind, level = 'all') {
    const at = Date.now();
    const dueNow = dueGrammar(state, at, level);
    let fresh = [];
    if (kind === 'daily') {
      const done = (state.days[dayKey()] || {}).gn || 0;
      const need = Math.max(0, GRAMMAR_PER_DAY - done);
      fresh = grammarNewIds(state, need, level);
    }
    if (!fresh.length && !dueNow.length) return;
    const reviews = dueNow.slice(0, 30).map((id) => ({ id, isNew: false }));
    setGsession({
      kind,
      queue: [...fresh.map((id) => ({ id, isNew: true })), ...reviews],
    });
  }

  function practiceMistakes(keys) {
    const chosen = (Array.isArray(keys) ? keys : [])
      .filter((key) => BY_KEY[key] && state.cards[key] && state.cards[key].lapses >= MISTAKE_THRESHOLD)
      .slice(0, 30);
    const queue = chosen.map((key) => ({
      i: BY_KEY[key].i,
      key,
      isNew: false,
    }));
    if (!queue.length) return;
    setSession({ kind: 'mistake', queue, backlog: 0 });
  }

  function handleGrammarRate(id, grade, isNew) {
    setState((s) => applyGrammarRating(s, id, grade, isNew));
  }

  /// 开造句：先把今天这一批定下来存进状态，界面直接读，重进也是同一批。
  function beginWriting() {
    const count = state.settings.writingCount || DEFAULT_WRITING_COUNT;
    setState((s) => ensureWritingPlan(s, dayKey(), count));
    setWritingMode(true);
  }

  function toggleFav(key) {
    setState((s) => ({
      ...s,
      fav: s.fav.includes(key) ? s.fav.filter((x) => x !== key) : [...s.fav, key],
    }));
  }

  function updateSettings(patch) {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }

  if (session) {
    return (
      <Study
        queue={session.queue}
        kind={session.kind}
        state={state}
        streak={streak}
        settings={state.settings}
        backlog={session.backlog || 0}
        onRate={handleRate}
        onExit={() => setSession(null)}
      />
    );
  }

  if (gsession) {
    return (
      <GrammarStudy
        queue={gsession.queue}
        kind={gsession.kind}
        state={state}
        streak={streak}
        settings={state.settings}
        onRate={handleGrammarRate}
        onExit={() => setGsession(null)}
      />
    );
  }

  if (listening) {
    return <Listening onExit={() => setListening(false)} />;
  }

  if (formsMode) {
    return <FormsDrill mode={formsMode} onExit={() => setFormsMode(null)} />;
  }

  if (grammarDrill === 'gov') {
    return <GovernmentDrill state={state} onExit={() => setGrammarDrill(null)} />;
  }

  if (grammarDrill === 'aspect') {
    return <AspectDrill onExit={() => setGrammarDrill(null)} />;
  }

  if (sentenceMode) {
    return <SentenceDrill mode={sentenceMode} onExit={() => setSentenceMode(null)} state={state} />;
  }

  if (alphabetOpen) {
    return <Alphabet onBack={() => setAlphabetOpen(false)} />;
  }

  if (indepOpen) {
    return (
      <IndepQuiz
        state={state}
        onRecord={(key, dir, right, hintUsed) => setState((s) => recordIndep(s, key, dir, right, { hintUsed }))}
        onExit={() => setIndepOpen(false)}
      />
    );
  }

  if (writingMode) {
    return (
      <Writing
        state={state}
        onExit={() => setWritingMode(false)}
        onMark={(key, ok) => setState((s) => markWriting(s, dayKey(), key, ok))}
      />
    );
  }

  const date = new Date();
  const newCta = finishedAll
    ? '全部词都学完了'
    : newLeft > 0
      ? (todayStats.n > 0 ? `继续学新词 ${newLeft} 个` : `学新词 ${newLeft} 个`)
      : '今天的新词学完了';
  const reviewCta = due.length
    ? `复习 ${duePlan} 个到期词`
    : '今天没有到期的';

  const minutesLow = Math.max(3, Math.round(newLeft * 0.5));
  const minutesHigh = Math.max(minutesLow + 2, Math.round(newLeft * 0.8));

  return (
    <div className="shell">
      {tab === 'today' && (
        <div className="page home">
          <header className="home-head">
            <p className="kicker">
              {date.getMonth() + 1} 月 {date.getDate()} 日 · {WEEKDAY[date.getDay()]} · Урок {currentLesson} / {totalLessons}
            </p>
            <h1 className="home-title">俄语，<em>每天{({10:'十',20:'二十',30:'三十',40:'四十'})[target] || target}个</em></h1>
          </header>

          <section className="hero">
            <div className="hero-top">
              <div className="hero-copy">
                <span className="hero-label">
                  {finishedAll ? '课程已学完' : newLeft > 0 ? '今日新词' : '今日新词已完成'}
                </span>
                <div className="hero-num">
                  {finishedAll ? TOTAL : Math.min(todayStats.n, target)}
                  <span>/{finishedAll ? TOTAL : target}</span>
                </div>
                <p className="hero-note">
                  {finishedAll
                    ? (due.length ? `${due.length} 个词到期，复习一下` : '保持复习，别让它们溜走')
                    : newLeft > 0
                      ? (due.length > 0
                        ? `还剩 ${newLeft} 个新词`
                        : `还剩 ${newLeft} 个，约 ${minutesLow}–${minutesHigh} 分钟`)
                      : `明天再记新的 ${target} 个`}
                </p>
                {backlog > 0 && (
                  <p className="hero-backlog">
                    今天复习 {duePlan} 个 · 还剩 {backlog} 个到期
                  </p>
                )}
              </div>
              <Ring value={finishedAll ? 1 : target ? todayStats.n / target : 0} />
            </div>

            <div className="hero-stats">
              <div><b>{due.length}</b><span>待复习</span></div>
              <div><b>{streak}</b><span>连续天数</span></div>
              <div><b>{learned}</b><span>已学单词</span></div>
            </div>

            <div className="hero-actions">
              <button className="hero-btn" onClick={() => beginSession('daily')} disabled={finishedAll || newLeft === 0}>
                <span>{newCta}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
              </button>
              <button className="hero-btn is-secondary" onClick={() => beginSession('review')} disabled={due.length === 0}>
                <span>{reviewCta}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" /></svg>
              </button>
            </div>
          </section>

          <section className="panel alphabet-entry">
            <div className="panel-head">
              <h2>字母表</h2>
              <span>33 个字母 · 发音规则</span>
            </div>
            <p className="panel-note">刚开始学先把字母认下来：点字母听名称，点例词听读音；下面把重音、弱化、清浊同化这些发音规则都列全了。</p>
            <button className="listen alpha-open" onClick={() => setAlphabetOpen(true)}>打开字母表</button>
          </section>

          <section className="panel iq-entry">
            <div className="panel-head">
              <h2>闭卷小测</h2>
              <span>无提示独立 · 俄↔中</span>
            </div>
            <p className="panel-note">从学过且至少隔 1 天的词里抽 10–20 个，先作答再看答案；俄→中、中→俄两个方向分开统计，默认混合、不自动读音。</p>
            <button className="listen" onClick={() => setIndepOpen(true)}>开始闭卷小测</button>
          </section>

          <section className="panel keyboard-entry">
            <div className="panel-head">
              <h2>俄语键盘</h2>
              <span>ЙЦУКЕН · 键位与输入</span>
            </div>
            <p className="panel-note">没装俄语键盘也能学：看键位、做小练习，或用屏幕键盘把俄语字母输入到中→俄小测和造句里。</p>
            <button className="listen" onClick={() => window.__ruKeyboard && window.__ruKeyboard()}>打开俄语键盘</button>
          </section>

          <MemoryChart cards={state.cards} />
          <MemoryLevelChart cards={state.cards} />

          <section className="panel">
            <div className="panel-head">
              <h2>课程路线</h2>
              <span>{TOTAL} 词 · {totalLessons} 课</span>
            </div>
            <div className="route">
              {TIERS.map((tier, k) => {
                const pct = TIER_SIZE[k] ? tierLearned[k] / TIER_SIZE[k] : 0;
                return (
                  <div className="route-seg" key={tier.code} title={tier.name}>
                    <i style={{ width: `${pct * 100}%`, background: tier.color }} />
                  </div>
                );
              })}
            </div>
            <div className="route-labels">
              {TIERS.map((tier, k) => (
                <span key={tier.code} className={k === Math.min(TIERS.length - 1, Math.floor(state.nextIndex / TIER_SIZE[0])) ? 'is-current' : ''}>
                  {tier.name}
                </span>
              ))}
            </div>
            <p className="panel-note">
              {finishedAll
                ? `全部 ${TOTAL} 个词都走完了。接下来是把它们记住——复习卡会按 1、3、7、16、35、75 天回来找你。`
                : `从最常用的${TIERS[0].name}词开始，一层层走到${TIERS[TIERS.length - 1].name}的书面语。当前：${TIERS[Math.floor(state.nextIndex / TIER_SIZE[0])]?.name || TIERS[TIERS.length - 1].name} · ${TIERS[Math.floor(state.nextIndex / TIER_SIZE[0])]?.code || TIERS[TIERS.length - 1].code}`}
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>听句子</h2>
              <span>{EXAMPLES.length} 句</span>
            </div>
            <p className="panel-note">先听，自己念一遍，再看原文核对。用前三层的例句练重音和整句。</p>
            <button className="listen-start" onClick={() => setListening(true)}>听一句</button>
          </section>

          <section className="panel tip">
            <div className="panel-head">
              <h2>怎么记</h2>
            </div>
            <p>
              翻面想意思，再选「忘记 / 模糊 / 记住」。忘记的词十分钟后会再出现一次；
              记住的词按 <b>1 → 3 → 7 → 16 → 35 → 75</b> 天拉开距离。新词和复习分成两个入口：新词每天 {target} 个，到期的走「复习」，两边各算各的。
            </p>
          </section>

          <p className="foot-note">数据只保存在这台设备上 · 语音用内置离线音频或系统语音</p>
        </div>
      )}

      {tab === 'grammar' && (
        <Grammar
          state={state}
          due={gdue}
          onStart={beginGrammar}
          onStartGovernment={() => setGrammarDrill('gov')}
          onStartAspect={() => setGrammarDrill('aspect')}
        />
      )}

      {tab === 'forms' && (
        <Forms onStart={(mode) => setFormsMode(mode)} />
      )}

      {tab === 'sentences' && (
        <Sentences
          onStart={(mode) => setSentenceMode(mode)}
          onStartWriting={beginWriting}
          onSettings={updateSettings}
          state={state}
        />
      )}

      {tab === 'reading' && (
        <Reading />
      )}

      {tab === 'words' && (
        <Browse state={state} onToggleFav={toggleFav} onFeedback={setFeedback} />
      )}

      {tab === 'me' && (
        <Me
          state={state}
          streak={streak}
          learned={learned}
          mastered={mastered}
          due={due.length}
          mistakes={mistakes}
          clearedMistakes={clearedMistakes}
          onPracticeMistakes={practiceMistakes}
          onOpenIndep={() => setIndepOpen(true)}
          onFeedback={setFeedback}
          onSettings={updateSettings}
          onRestore={(next) => setState(next)}
          onReset={() => { setState(defaultState()); setTab('today'); }}
        />
      )}

      <nav className="tabbar">
        {[
          ['today', '学习'],
          ['grammar', '语法'],
          ['words', '词库'],
          ['reading', '阅读'],
          ['forms', '变形'],
          ['sentences', '句子'],
          ['me', '我的'],
        ].map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? 'on' : ''}
            onClick={() => setTab(id)}
            aria-label={label}
          >
            <Icon name={id} />
            <span>{label}</span>
            {id === 'grammar' && gdue.length > 0 && <i className="tab-dot" />}
          </button>
        ))}
      </nav>

      {feedback && (
        <Feedback ctx={feedback} onClose={() => setFeedback(null)} />
      )}
    </div>
  );
}
