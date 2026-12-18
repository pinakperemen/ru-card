import { useMemo } from 'react';
import { INTERVALS } from './store.js';

const LEVELS = [0, 1, 2, 3, 4, 5, 6];

function intervalLabel(lv) {
  if (lv === 0) return `${Math.round(INTERVALS[0] * 24 * 60)} 分钟`;
  return `${INTERVALS[lv]} 天`;
}

export default function MemoryLevelChart({ cards }) {
  const { counts, total } = useMemo(() => {
    const c = new Array(7).fill(0);
    let t = 0;
    for (const k in cards) {
      const card = cards[k];
      if (!card || !card.seen) continue;
      const lv = Math.max(0, Math.min(6, card.lv || 0));
      c[lv] += 1;
      t += 1;
    }
    return { counts: c, total: t };
  }, [cards]);

  const rows = LEVELS.map((lv) => ({
    lv,
    label: `${lv} 级 · ${intervalLabel(lv)}`,
    n: counts[lv],
    pct: total ? Math.round((counts[lv] / total) * 100) : 0,
  }));

  let offset = 0;
  const segs = rows
    .filter((r) => r.n > 0)
    .map((r) => {
      const pct = total ? (r.n / total) * 100 : 0;
      const seg = { ...r, pct, offset };
      offset += pct;
      return seg;
    });

  return (
    <section className="panel memory-panel">
      <div className="panel-head">
        <h2>记忆等级</h2>
        <span>已学 {total} 词</span>
      </div>

      <div className="memory-body">
        <div className="memory-ring-wrap">
          <svg className="memory-ring" viewBox="0 0 42 42" aria-hidden="true">
            <circle className="memory-bg" cx="21" cy="21" r="15.915" />
            {segs.map((s) => (
              <circle
                key={s.lv}
                className={`memory-seg lv${s.lv}`}
                cx="21"
                cy="21"
                r="15.915"
                pathLength="100"
                strokeDasharray={`${s.pct} ${100 - s.pct}`}
                strokeDashoffset={-s.offset}
                transform="rotate(-90 21 21)"
              />
            ))}
          </svg>
          <div className="memory-center">
            <b>{total}</b>
            <span>学过</span>
          </div>
        </div>

        <div className="memory-legend">
          {rows.map((r) => (
            <div className="memory-row" key={r.lv}>
              <i className={`memory-dot lv${r.lv}`} />
              <b>{r.n}</b>
              <span>{r.label}</span>
              <em>{r.pct}%</em>
            </div>
          ))}
        </div>
      </div>

      <p className="panel-note">
        {total
          ? '按当前记忆等级统计；等级后面的时间是这个等级对应的复习间隔。'
          : '还没有学过的词，学完第一张卡后这里就会出现等级分布。'}
      </p>
    </section>
  );
}
