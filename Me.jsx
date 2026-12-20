import { useEffect, useMemo, useRef, useState } from 'react';
import { VERSION } from './version.js';
import { TOTAL, TOTAL_DAYS, TIERS } from './words.js';
import { recentDays } from './store.js';
import {
  exportCsv, exportFileName, exportJson, mergeStates, parseImport, saveFile,
} from './backup.js';
import {
  feedbackCounts, wrongbookCsv, wrongbookFileName, wrongbookJson,
} from './feedback.js';
import { indepTotals, fmtIndepDay } from './indep.js';

const WD = ['日', '一', '二', '三', '四', '五', '六'];

function Row({ title, sub, children }) {
  return (
    <div className="set-row">
      <div className="set-copy">
        <b>{title}</b>
        {sub && <span>{sub}</span>}
      </div>
      {children}
    </div>
  );
}

export default function Me({ state, streak, learned, mastered, due, mistakes = [], clearedMistakes = [], onPracticeMistakes, onOpenIndep, onFeedback, onSettings, onReset, onRestore }) {
  const [confirm, setConfirm] = useState(false);
  const pendingKeys = useMemo(() => mistakes.map((m) => m.key), [mistakes]);
  const [selected, setSelected] = useState(() => new Set(pendingKeys));
  const timer = useRef(null);
  const fileRef = useRef(null);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(null);
  const [fallback, setFallback] = useState(null);
  const [wbNotice, setWbNotice] = useState('');
  const [wbFallback, setWbFallback] = useState(null);
  const fbCounts = feedbackCounts();
  const indep = indepTotals(state);
  const week = useMemo(() => recentDays(state, 7), [state]);
  const max = Math.max(1, ...week.map((d) => d.n));
  const totalOk = useMemo(() => {
    let ok = 0;
    let all = 0;
    for (const k in state.days) {
      ok += state.days[k].ok || 0;
      all += (state.days[k].n || 0) + (state.days[k].r || 0);
    }
    return all ? Math.round((ok / all) * 100) : 0;
  }, [state.days]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function armReset() {
    if (!confirm) {
      setConfirm(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setConfirm(false), 4000);
      return;
    }
    clearTimeout(timer.current);
    setConfirm(false);
    onReset();
  }

  function afterSave(how, name, text, okText) {
    if (how === 'cancel') {
      setNotice('已取消。');
      return;
    }
    setFallback(null);
    if (how === 'share') {
      setNotice(`${okText}，存到你选的位置了。`);
    } else if (how === 'download') {
      setNotice(`${okText}，文件名 ${name}。去「文件 → 下载」里找。`);
    } else {
      setNotice('这台设备不让直接存文件。下面就是要存的内容，长按全选、复制，存到笔记里也一样。');
      setFallback({ name, text });
    }
  }

  /// 存文件：先给「在准备」的反馈，两秒半还没结果就把内容摊开，
  /// 免得系统面板没弹出来时按钮像死了一样。
  async function doSave(kind) {
    const text = kind === 'json' ? exportJson(state) : exportCsv(state);
    const name = exportFileName(kind);
    const mime = kind === 'json' ? 'application/json' : 'text/csv';
    setFallback(null);
    setNotice('正在准备文件…');
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      setFallback({ name, text });
      setNotice('没等到系统面板。内容在下面，长按全选复制也能存下来。');
    }, 2500);
    const how = await saveFile(name, text, mime);
    settled = true;
    clearTimeout(timer);
    afterSave(how, name, text, kind === 'json' ? `已导出进度：${learned} 个学过的词` : '已导出表格，可以用 Excel 或 Numbers 打开');
  }

  async function copyJson() {
    const text = exportJson(state);
    setFallback({ name: exportFileName('json'), text });
    try {
      await navigator.clipboard.writeText(text);
      setNotice('进度内容已复制，粘到备忘录里就是一份备份。');
    } catch {
      setNotice('复制不了，长按下面的内容全选吧。');
    }
  }

  function pickImport() {
    setNotice('');
    setPending(null);
    if (fileRef.current) fileRef.current.click();
  }

  function onPickFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseImport(reader.result);
      if (!res.ok) {
        setPending(null);
        setNotice(res.error);
        return;
      }
      setNotice('');
      setPending({ name: file.name, ...res });
    };
    reader.onerror = () => setNotice('这个文件读不出来。');
    reader.readAsText(file);
  }

  function applyImport(mode) {
    if (!pending) return;
    const next = mode === 'merge' ? mergeStates(state, pending.state) : pending.state;
    onRestore(next);
    setPending(null);
    const count = Object.keys(next.cards || {}).filter((k) => next.cards[k].seen > 0).length;
    setNotice(mode === 'merge' ? `已合并，现在学过 ${count} 个词。` : `已恢复，学过 ${count} 个词。`);
  }

  async function copyFallback() {
    if (!fallback) return;
    try {
      await navigator.clipboard.writeText(fallback.text);
      setNotice('已复制。粘到备忘录里存着就行。');
    } catch {
      setNotice('复制不了，长按下面的内容全选吧。');
    }
  }

  async function doWrongbook(kind) {
    setWbNotice('正在准备错词本…');
    setWbFallback(null);
    const text = kind === 'json' ? wrongbookJson(state) : wrongbookCsv(state);
    const name = wrongbookFileName(kind);
    const mime = kind === 'json' ? 'application/json' : 'text/csv';
    const how = await saveFile(name, text, mime);
    if (how === 'cancel') { setWbNotice('已取消。'); return; }
    if (how === 'share') { setWbNotice('错词本已生成，存到你选的位置了。'); return; }
    if (how === 'download') { setWbNotice(`错词本已生成，文件名 ${name}。去「文件 → 下载」里找。`); return; }
    setWbFallback({ name, text });
    setWbNotice('这台设备不让直接存文件。内容在下面，长按全选复制也能存下来。');
  }

  async function copyWrongbook() {
    if (!wbFallback) return;
    try {
      await navigator.clipboard.writeText(wbFallback.text);
      setWbNotice('错词本内容已复制。');
    } catch {
      setWbNotice('复制不了，长按下面的内容全选吧。');
    }
  }

  function fmtDay(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const allSelected = pendingKeys.length > 0 && pendingKeys.every((k) => selected.has(k));  const selectedList = mistakes.filter((m) => selected.has(m.key));
  const chosen = selectedList.slice(0, 30);

  function toggleMistake(key) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAllMistakes() {
    setSelected(allSelected ? new Set() : new Set(pendingKeys));
  }

  return (
    <div className="page me">
      <header className="page-head">
        <div>
          <p className="kicker">学习记录</p>
          <h1>我的俄语</h1>
        </div>
        <button className="me-feedback-btn" onClick={() => onFeedback && onFeedback({ module: '我的', page: '我的' })}>反馈</button>
      </header>

      <section className="streak-card">
        <div className="streak-main">
          <span className="streak-num">{streak}</span>
          <div>
            <b>连续学习</b>
            <span>{streak > 0 ? '天，别断了' : '今天开个头吧'}</span>
          </div>
        </div>
        <div className="week">
          {week.map((d) => {
            const isToday = d.key === week[week.length - 1].key;
            return (
              <div className="week-col" key={d.key}>
                <div className="bar-track">
                  <i
                    className={isToday ? 'is-today' : ''}
                    style={{ height: `${d.n ? 8 + (d.n / max) * 46 : 4}px` }}
                  />
                </div>
                <span className={isToday ? 'is-today' : ''}>{isToday ? '今' : WD[d.date.getDay()]}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="stat-grid">
        <div><b>{learned}</b><span>学过的词</span></div>
        <div><b>{mastered}</b><span>已掌握</span></div>
        <div><b>{due}</b><span>待复习</span></div>
        <div><b>{totalOk}%</b><span>总体记住率</span></div>
      </section>

      <section className="panel backup feedback-panel">
        <div className="panel-head"><h2>反馈与错词本</h2><span>离线可用</span></div>
        <p className="panel-note">
          发现重音、翻译、例句或阅读哪里不对，可以写反馈：先预览，再复制、系统分享或用邮件发出；
          不会自动带学习记录。错词本导出历史上忘过 3 次以上的词，阅读页的轻量反馈也会一起放进 JSON。
        </p>
        <div className="backup-actions">
          <button className="backup-btn" onClick={() => onFeedback && onFeedback({ module: '我的', page: '我的' })}>写反馈</button>
          <button className="backup-btn is-ghost" onClick={() => doWrongbook('json')}>导出错词本 JSON</button>
          <button className="backup-btn is-ghost" onClick={() => doWrongbook('csv')}>导出错词本 CSV</button>
        </div>
        <p className="panel-note">
          {fbCounts.reading ? `本机已存 ${fbCounts.reading} 条阅读反馈` : '还没有阅读反馈'}{fbCounts.drafts ? ` · 反馈草稿 ${fbCounts.drafts} 条` : ''}。
        </p>
        {wbNotice && <p className="backup-notice">{wbNotice}</p>}
        {wbFallback && (
          <div className="backup-fallback">
            <p className="backup-hint">文件名 {wbFallback.name}</p>
            <textarea
              className="backup-text"
              readOnly
              value={wbFallback.text}
              onFocus={(e) => e.target.select()}
              rows={6}
            />
            <div className="backup-actions">
              <button className="backup-btn is-ghost" onClick={copyWrongbook}>复制内容</button>
              <button className="backup-btn is-ghost" onClick={() => setWbFallback(null)}>收起</button>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>总忘的词</h2>
          <span>{mistakes.length} 个待练{clearedMistakes.length ? ` · ${clearedMistakes.length} 个已练` : ''}</span>
        </div>

        {mistakes.length === 0 && clearedMistakes.length === 0 && (
          <p className="panel-note">还没有忘过三次以上的词。反复忘的词会自动归到这里。</p>
        )}

        {mistakes.length === 0 && clearedMistakes.length > 0 && (
          <p className="panel-note">待练的都练完了；复习又忘或总忘练错会重新出现。</p>
        )}

        {mistakes.length > 0 && (
          <>
            <p className="panel-note">历史上忘过 3 次以上。总忘练习单独计数，练完标绿，不再计入待练；复习又忘或总忘练错会重新出现。</p>
            <div className="mistake-tools">
              <button className="mistake-select-all" onClick={toggleAllMistakes}>
                {allSelected ? '全不选' : '全选'}
              </button>
              <span className="mistake-sel-count">已选 {selectedList.length} / {mistakes.length}</span>
            </div>
            <div className="mistake-list">
              {mistakes.map(({ key, lapses, mistakeSeen, word }) => {
                const on = selected.has(key);
                return (
                  <button
                    className={`mistake-row ${on ? 'is-on' : ''}`}
                    key={key}
                    onClick={() => toggleMistake(key)}
                    aria-pressed={on}
                  >
                    <span className={`mistake-check ${on ? 'on' : ''}`} aria-hidden="true">{on ? '✓' : ''}</span>
                    <b>{word.ru}</b>
                    <span className="mistake-zh">{word.zh}</span>
                    <em>忘 {lapses} 次{mistakeSeen ? ` · 练 ${mistakeSeen} 次` : ''}</em>
                  </button>
                );
              })}
            </div>
            <button
              className="mistake-btn"
              disabled={chosen.length === 0}
              onClick={() => onPracticeMistakes(chosen.map((m) => m.key))}
            >
              {selectedList.length === 0 ? '先选要练的词' : selectedList.length > 30 ? '先练前 30 个' : `练选中的 ${selectedList.length} 个`}
            </button>
          </>
        )}

        {clearedMistakes.length > 0 && (
          <div className="mistake-done">
            <div className="mistake-done-head"><span>已练过</span><em>{clearedMistakes.length} 个</em></div>
            {clearedMistakes.map(({ key, lapses, mistakeSeen, word }) => (
              <div className="mistake-row is-done" key={key}>
                <span className="mistake-check done" aria-hidden="true">✓</span>
                <b>{word.ru}</b>
                <span className="mistake-zh">{word.zh}</span>
                <em>忘 {lapses} 次{mistakeSeen ? ` · 练 ${mistakeSeen} 次` : ''} · 已练</em>
                <button className="mistake-redo" onClick={() => onPracticeMistakes([key])}>再练</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel indep-panel">
        <div className="panel-head"><h2>无提示独立</h2><span>闭卷小测 · 不计 SRS</span></div>
        <div className="indep-rows">
          {[['俄→中', indep.r2c], ['中→俄', indep.c2r]].map(([label, d]) => (
            <div className="indep-row" key={label}>
              <b>{label}</b>
              <div>
                <span>{d.seen} 次测试 · 答对 {d.right} 次</span>
                <em>{d.enough ? `正确率 ${d.rate}%` : '样本不足'}</em>
                <small>最近测试：{fmtIndepDay(d.last)}</small>
              </div>
            </div>
          ))}
          <div className="indep-row is-total">
            <b>合计</b>
            <div>
              <span>{indep.seen} 次测试 · 答对 {indep.right} 次</span>
              <em>{indep.enough ? `正确率 ${indep.rate}%` : '样本不足'}</em>
              <small>最近测试：{fmtIndepDay(indep.last)}</small>
            </div>
          </div>
        </div>
        <p className="panel-note">只统计作答前没看提示、没看答案、没听读音的独立作答；有提示的练习仍记在原来的练习统计里。</p>
        <button className="backup-btn is-ghost indep-go" onClick={() => onOpenIndep && onOpenIndep()}>去闭卷小测</button>
      </section>

      <section className="panel">
        <div className="panel-head"><h2>每天的新词</h2><span>{TOTAL} 词 ÷ {state.settings.dailyNew} ≈ {Math.floor(TOTAL / state.settings.dailyNew) + (TOTAL % state.settings.dailyNew >= 15 ? 1 : 0)} 课</span></div>
        <div className="seg">
          {[10, 20, 30, 40].map((n) => (
            <button
              key={n}
              className={state.settings.dailyNew === n ? 'on' : ''}
              onClick={() => onSettings({ dailyNew: n })}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="panel-note">默认 30 个。改小一点，课程会拉长；复习仍然按记忆曲线排。</p>
      </section>

      <section className="panel settings">
        <div className="panel-head"><h2>偏好</h2></div>
        <Row title="自动发音" sub="翻到新卡时朗读俄语">
          <button
            className={`switch ${state.settings.speak ? 'on' : ''}`}
            role="switch"
            aria-checked={state.settings.speak}
            onClick={() => onSettings({ speak: !state.settings.speak })}
          >
            <i />
          </button>
        </Row>
        <Row title="提示音" sub="答对、答错和翻卡的轻响">
          <button
            className={`switch ${state.settings.sound ? 'on' : ''}`}
            role="switch"
            aria-checked={state.settings.sound}
            onClick={() => onSettings({ sound: !state.settings.sound })}
          >
            <i />
          </button>
        </Row>
      </section>

      <section className="panel backup">
        <div className="panel-head"><h2>进度备份</h2><span>导出 / 导入</span></div>
        <p className="panel-note">
          学习记录只在这台设备上，删 App 或清缓存就没了。换设备之前先导出一份，存到「文件」里。
        </p>
        <div className="backup-actions">
          <button className="backup-btn" onClick={() => doSave('json')}>导出进度</button>
          <button className="backup-btn is-ghost" onClick={() => doSave('csv')}>导出表格</button>
          <label className="backup-btn is-ghost backup-pick">
            导入进度
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json,text/plain"
              className="backup-file"
              onChange={onPickFile}
            />
          </label>
          <button className="backup-btn is-ghost" onClick={copyJson}>复制进度文本</button>
        </div>
        {notice && <p className="backup-notice">{notice}</p>}

        {pending && (
          <div className="backup-confirm">
            <p>
              读到了 <b>{pending.name}</b>：{pending.summary.learned} 个学过的词、
              {pending.summary.grammar} 张语法卡
              {pending.summary.exportedAt ? `，导出于 ${fmtDay(pending.summary.exportedAt)}` : ''}
              {pending.summary.version ? `（版本 ${pending.summary.version}）` : ''}。
            </p>
            <div className="backup-actions">
              <button className="backup-btn" onClick={() => applyImport('merge')}>合并进来</button>
              <button className="backup-btn is-ghost" onClick={() => applyImport('overwrite')}>覆盖当前进度</button>
              <button className="backup-btn is-ghost" onClick={() => setPending(null)}>取消</button>
            </div>
            <p className="backup-hint">
              合并：两边的卡都在，同一张卡取最近复习过的那条，不会用旧进度盖掉新进度。
              覆盖：完全变成文件里的样子。
            </p>
          </div>
        )}

        {fallback && (
          <div className="backup-fallback">
            <p className="backup-hint">文件名 {fallback.name}</p>
            <textarea
              className="backup-text"
              readOnly
              value={fallback.text}
              onFocus={(e) => e.target.select()}
              rows={6}
            />
            <div className="backup-actions">
              <button className="backup-btn is-ghost" onClick={copyFallback}>复制内容</button>
              <button className="backup-btn is-ghost" onClick={() => setFallback(null)}>收起</button>
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head"><h2>关于词库</h2></div>
        <p className="panel-note">
          五个难度层，共 {TOTAL} 词：基础、日常、进阶、高级、文学。
          俄语单词标了重音，附中文释义；前三层都带例句，后两层等学到再补。
        </p>
        <p className="panel-note version-note">
          版本 {VERSION} · 每改一版日期加一天，这个日期只是版本号，不是真实日期。
        </p>
      </section>

      <button className={`reset ${confirm ? 'armed' : ''}`} onClick={armReset}>
        {confirm ? '再点一次，清空全部学习记录' : '重置学习进度'}
      </button>

      <p className="foot-note">所有记录只存在这台设备上 · 删除 App 即删除</p>
    </div>
  );
}
