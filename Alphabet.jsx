import { useEffect, useState } from 'react';
import { LETTERS, PRONUNCIATION_RULES } from './alphabet.js';
import { speak, hush } from './speech.js';

const GROUPS = [
  {
    key: 'basic',
    label: '基本元音',
    note: '俄语真正的基础元音音只有这 6 个：а э и о у ы。先从这一组开始认。',
  },
  {
    key: 'soft',
    label: '软元音',
    note: 'е ё ю я 不是新的元音音：在词首、元音后读 j + 元音，在辅音后让前面的辅音变软再读一个元音。',
  },
  {
    key: 'consonant',
    label: '辅音',
    note: '21 个辅音：б–п、в–ф、г–к、д–т、ж–ш、з–с 六对清浊成对；й л м н р 是浊音，х ц ч щ 是清音。',
  },
  {
    key: 'sign',
    label: '符号',
    note: 'ъ 和 ь 不发音，只影响前后的字母怎么读。',
  },
];

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9.4h3.4L12 5.6v12.8L7.4 14.6H4z" />
      <path d="M15.6 9a4.4 4.4 0 0 1 0 6M18.4 6.3a8 8 0 0 1 0 11.4" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 12H6M12 6l-6 6 6 6" />
    </svg>
  );
}

function LetterRow({ l }) {
  const groupLabel = GROUPS.find((g) => g.key === l.group)?.label || '';
  return (
    <div className="alpha-row">
      <button
        className="alpha-letter"
        onClick={() => speak(l.say)}
        aria-label={`听字母 ${l.up} 的名称`}
      >
        <b>{l.up} {l.low}</b>
        <em>{groupLabel}</em>
      </button>
      <div className="alpha-copy">
        <div className="alpha-name">
          <b>{l.name}</b>
          <span className="alpha-ipa">
            {l.ipa === '不发音' ? '不发音' : l.ipa.split(' / ').map((x) => `/${x}/`).join(' ')}
          </span>
        </div>
        <p>{l.hint}</p>
        <button
          className="alpha-example"
          onClick={() => speak(l.example)}
          aria-label={`听例词 ${l.example}`}
        >
          <SpeakerIcon />
          <b>{l.example}</b>
          <span>{l.exampleZh}</span>
        </button>
      </div>
    </div>
  );
}

export default function Alphabet({ onBack }) {
  const [filter, setFilter] = useState('all');
  useEffect(() => () => hush(), []);

  function leave() {
    hush();
    onBack();
  }

  const shownGroups = GROUPS.filter((g) => filter === 'all' || filter === g.key);

  return (
    <div className="page alphabet-page">
      <header className="reading-head alpha-head">
        <button className="round-btn" onClick={leave} aria-label="返回学习页">
          <BackIcon />
        </button>
        <div className="reading-head-copy">
          <span>从零开始</span>
          <h1>俄语字母表</h1>
        </div>
      </header>

      <p className="page-sub alpha-sub">
        33 个字母，每个都标了国际音标（IPA）。点字母听字母名，点例词听读音；下面的发音规则也配上国际音标，把重音、弱化、清浊同化这些都列全了。
      </p>

      <div className="alpha-filter" role="tablist" aria-label="按类别筛选字母">
        <button
          className={`alpha-filter-btn ${filter === 'all' ? 'on' : ''}`}
          onClick={() => setFilter('all')}
          aria-pressed={filter === 'all'}
        >
          全部 · 33
        </button>
        {GROUPS.map((g) => (
          <button
            key={g.key}
            className={`alpha-filter-btn ${filter === g.key ? 'on' : ''}`}
            onClick={() => setFilter(g.key)}
            aria-pressed={filter === g.key}
          >
            {g.label} · {LETTERS.filter((l) => l.group === g.key).length}
          </button>
        ))}
      </div>

      {shownGroups.map((g) => {
        const items = LETTERS.filter((l) => l.group === g.key);
        return (
          <section className="alpha-group" key={g.key}>
            <div className="alpha-group-head">
              <h2>{g.label} <span>{items.length} 个</span></h2>
              <p>{g.note}</p>
            </div>
            <div className="alpha-list">
              {items.map((l) => <LetterRow key={l.up} l={l} />)}
            </div>
          </section>
        );
      })}

      <section className="alpha-rules">
        <div className="alpha-rules-head">
          <p className="kicker">发音规则</p>
          <h2>读俄语前先看这几条</h2>
        </div>
        {PRONUNCIATION_RULES.map((rule) => (
          <article className="rule-card" key={rule.title}>
            <h3>{rule.title}</h3>
            {rule.ipa && <p className="rule-ipa"><b>国际音标</b> {rule.ipa}</p>}
            <ul>
              {rule.points.map((p, k) => <li key={k}>{p}</li>)}
            </ul>
          </article>
        ))}
      </section>
    </div>
  );
}
