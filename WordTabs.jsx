// 词条资料：上面一张大卡，卡片里的内容由下面一排胶囊切换。
// 学习卡背面（variant="study"）和词库弹层（variant="sheet"）共用这一套。
import { useState } from 'react';
import FormsView from './FormsView.jsx';
import { aspectFor } from './aspects.js';
import { aspectFormsFor } from './aspect-forms.js';
import { governmentFor } from './government.js';
import { reflexiveInfo } from './reflexive.js';
import { reflexiveFormsFor } from './reflexive-forms.js';
import { comparativeFor } from './comparatives.js';

function isFormed(word) {
  if (!word) return false;
  return word.pos === 'adj' || word.pos.startsWith('n ') || word.pos.startsWith('v ');
}

/// 这个词实际有哪些资料，就出哪几个键；没有的项不出现。
export function tabsFor(word) {
  const tabs = [];
  if (!word) return tabs;
  if (isFormed(word)) {
    tabs.push({ id: 'forms', label: word.pos.startsWith('v ') ? '变位' : '变格' });
  }
  if (word.pos === 'adj' && comparativeFor(word.plain)) tabs.push({ id: 'comp', label: '比较' });
  if (aspectFor(word.plain)) tabs.push({ id: 'aspect', label: '体' });
  if (governmentFor(word.plain)) tabs.push({ id: 'gov', label: '支配' });
  if (reflexiveInfo(word.plain)) tabs.push({ id: 'refl', label: '反身' });
  return tabs;
}

function AspectPanel({ word }) {
  const a = aspectFor(word.plain);
  const pairForms = a && !a.none ? aspectFormsFor(a.pair) : null;
  return (
    <>
      <p className="wt-kv"><span>体</span><b>{a.label}</b></p>
      {a.none ? (
        <p className="wt-note">这个词没有体对子。</p>
      ) : (
        <p className="wt-kv"><span>对子</span><b>{a.pair} · {a.pairLabel}</b></p>
      )}
      {a.note && <p className="wt-note">{a.note}</p>}
      {pairForms && (
        <>
          <p className="wt-sub">{a.pair} 的变位</p>
          <FormsView word={word} form={pairForms} />
        </>
      )}
    </>
  );
}

function GovPanel({ word }) {
  const g = governmentFor(word.plain);
  return (
    <>
      {g.patterns.map((p, i) => (
        <p className="wt-kv" key={i}>
          <span>{p.q}</span>
          <b>{p.prep ? `${p.prep} + ${p.label}` : p.label}</b>
        </p>
      ))}
      <p className="wt-note">格不对，句子就不对；背动词时把这个一起记住。</p>
    </>
  );
}

function ReflPanel({ word }) {
  const info = reflexiveInfo(word.plain);
  const forms = reflexiveFormsFor(info.form);
  const ru = word.ru || '';
  const accForm = ru ? (ru.endsWith('ти') ? `${ru}сь` : `${ru}ся`) : info.form;
  return (
    <>
      <p className="wt-kv"><span>反身</span><b>{accForm}</b></p>
      {info.gloss && <p className="wt-kv"><span>意思</span><b>{info.gloss}</b></p>}
      {info.note && <p className="wt-note">{info.note}</p>}
      {forms && (
        <>
          <p className="wt-sub">{accForm} 的变位</p>
          <FormsView word={word} form={forms} />
        </>
      )}
    </>
  );
}


function CompPanel({ word }) {
  const c = comparativeFor(word.plain);
  const noneSimple = !c.comp && !c.supr;
  const missing = [];
  if (!c.comp) missing.push('比较级');
  if (!c.supr) missing.push('最高级');
  return (
    <>
      <p className="wt-sub">比较级</p>
      <p className="wt-kv"><span>简单式</span><b>{c.comp || '—'}</b></p>
      <p className="wt-kv"><span>复合式</span><b>бо́лее {word.ru}</b></p>
      <p className="wt-sub">最高级</p>
      <p className="wt-kv"><span>简单式</span><b>{c.supr || '—'}</b></p>
      <p className="wt-kv"><span>复合式</span><b>са́мый {word.ru}</b></p>
      {noneSimple ? (
        <p className="wt-note">这个词一般不用简单式，比较级和最高级都用 бо́лее / са́мый 的复合式。</p>
      ) : missing.length > 0 ? (
        <p className="wt-note">{missing.join('和')}一般不用简单式，用 бо́лее / са́мый 的复合式。</p>
      ) : null}
      <p className="wt-note">简单式不带重音。比较级后接 чем 表示“比……”，最高级的简单式多用于书面语。</p>
    </>
  );
}

function Panel({ word, tab }) {
  if (tab === 'forms') return <FormsView word={word} />;
  if (tab === 'comp') return <CompPanel word={word} />;

  if (tab === 'aspect') return <AspectPanel word={word} />;
  if (tab === 'gov') return <GovPanel word={word} />;
  if (tab === 'refl') return <ReflPanel word={word} />;
  return null;
}

/// header：卡片上那部分固定的（层级、收藏、大字词、词性、释义）。
/// meaning：如果传了，就多一个「释义」键，内容用这个；没传就只切换下面的资料。
export default function WordTabs({ word, header, meaning, footer, variant = 'sheet' }) {
  const tabs = tabsFor(word);
  const hasMeaning = meaning !== undefined && meaning !== null;
  const items = hasMeaning ? [{ id: 'meaning', label: '释义' }, ...tabs] : tabs;
  const [tab, setTab] = useState(items.length ? items[0].id : 'meaning');

  const body = tab === 'meaning' ? meaning : <Panel word={word} tab={tab} />;

  const bar = items.length > 0 && (
    <div className="wt-dock">
      <div className="wt-tabs">
      {items.map((t) => (
        <button
          key={t.id}
          className={`wt-tab ${tab === t.id ? 'on' : ''}`}
          onClick={(e) => { e.stopPropagation(); setTab(t.id); }}
        >
          {t.label}
        </button>
        ))}
      </div>
    </div>
  );

  const study = variant === 'study';

  if (study) {
    return (
      <div className="wt wt--study" onClick={(e) => e.stopPropagation()}>
        {header}
        <div className="wt-scroll">{body}</div>
        <div className="wt-fade" aria-hidden="true" />
        {bar}
      </div>
    );
  }

  return (
    <div className="wt wd-card">
      {header}
      <div className="wt-stage">
        <div className="wt-scroll">{body}</div>
        <div className="wt-fade" aria-hidden="true" />
        {bar}
      </div>
      {footer}
    </div>
  );
}
