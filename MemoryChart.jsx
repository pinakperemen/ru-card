import { useMemo } from 'react';

const ROWS = [
  { key: 'good', label: '记住了' },
  { key: 'hard', label: '模糊' },
  { key: 'again', label: '没记住' },
  { key: 'none', label: '未记录' },
];

function gradeOf(c) {
  if (c.lastGrade === 'good' || c.lastGrade === 'hard' || c.lastGrade === 'again') return c.lastGrade;
  return 'none';
}

export default function MemoryChart({ cards }) {
  const { counts, total } = useMemo(() => {
    const c = { good: 0, hard: 0, again: 0, none: 0 };
    let t = 0;
    for (const k in cards) {
      const card = cards[k];
      if (!card || !card.seen) continue;
      c[gradeOf(card)] += 1;
      t += 1;
    }
    return { counts: c, total: t };
  }, [cards]);

  const rows = ROWS.map((r) => ({
    ...r,
    n: counts[r.key],
    pct: total ? Math.round((counts[r.key] / total) * 100) : 0,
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
        <h2>最近评分</h2>
        <span>已学 {total} 词</span>
      </div>

      <div className="memory-body">
        <div className="memory-ring-wrap">
          <svg className="memory-ring" viewBox="0 0 42 42" aria-hidden="true">
            <circle className="memory-bg" cx="21" cy="21" r="15.915" />
            {segs.map((s) => (
              <circle
                key={s.key}
                className={`memory-seg ${s.key}`}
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
            <div className="memory-row" key={r.key}>
              <i className={`memory-dot ${r.key}`} />
              <b>{r.n}</b>
              <span>{r.label}</span>
              <em>{r.pct}%</em>
            </div>
          ))}
        </div>
      </div>

      <p className="panel-note">
        {total
          ? '按最近一次评分统计；以前没记录过评分的旧卡归到「未记录」，复习一次后更新。'
          : '还没有学过的词，学完第一张卡后这里就会出现分布。'}
      </p>
    </section>
  );
}
