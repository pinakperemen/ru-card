import { CASES, PRES_PERSON, PAST_PERSON } from './forms.js';
import { formsFor, ALL_FORM_WORDS } from './forms-auto.js';

export default function FormsView({ word, form }) {
  const f = form || formsFor(word);
  if (!f) {
    return (
      <div className="forms-view empty">
        <p className="form-empty">这个词的变形还在补。先记住原形，遇到句子再对照。</p>
        <p className="form-empty small">目前覆盖 {ALL_FORM_WORDS.length} 个 A1–B1 名词/代词、动词、形容词。</p>
      </div>
    );
  }

  if (f.kind === 'adj') {
    return (
      <div className="forms-view">
        <table className="form-table adj">
          <thead>
            <tr><th /><th>阳性</th><th>阴性</th><th>中性</th><th>复数</th></tr>
          </thead>
          <tbody>
            {CASES.map(([key, label]) => (
              <tr key={key}>
                <th>{label}</th>
                {f.cases[key].map((form, i) => <td key={i}>{form}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="form-note">宾格按动物/非动物变化；表里用非动物形式。</p>
        <p className="form-note">词形不带重音；重音以卡片正面的单词为准。</p>
        {f.auto && <p className="form-note auto">规则生成，未逐词校对；发现不对以词典为准。</p>}
      </div>
    );
  }

  if (f.kind === 'n') {
    return (
      <div className="forms-view">
        <table className="form-table">
          <thead>
            <tr><th /><th>单数</th><th>复数</th></tr>
          </thead>
          <tbody>
            {CASES.map(([key, label]) => (
              <tr key={key}>
                <th>{label}</th>
                <td>{f.cases[key][0]}</td>
                <td>{f.cases[key][1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="form-note">前置格只列普通前置格；в/на 的方位前置格（в году, в лесу, на мосту）见单词补充说明。</p>
        <p className="form-note">词形不带重音；重音以卡片正面的单词为准。</p>
      {f.auto && <p className="form-note auto">规则生成，未逐词校对；发现不对以词典为准。</p>}
      </div>
    );
  }

  return (
    <div className="forms-view">
      <p className="form-sub">{f.aspect === 'pf' ? '将来时' : '现在时'}</p>
      <table className="form-table">
        <tbody>
          {PRES_PERSON.map((p, i) => (
            <tr key={p}><th>{p}</th><td>{f.pres[i]}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="form-sub">过去时</p>
      <table className="form-table">
        <tbody>
          {PAST_PERSON.map((p, i) => (
            <tr key={p}><th>{p}</th><td>{f.past[i]}</td></tr>
          ))}
        </tbody>
      </table>
      {f.imp && (
        <>
          <p className="form-sub">命令式</p>
          <table className="form-table">
            <tbody>
              <tr><th>ты</th><td>{f.imp[0]}</td></tr>
              <tr><th>вы</th><td>{f.imp[1]}</td></tr>
            </tbody>
          </table>
        </>
      )}
      <p className="form-note">词形不带重音；重音以卡片正面的单词为准。</p>
      {f.auto && <p className="form-note auto">规则生成，未逐词校对；发现不对以词典为准。</p>}
    </div>
  );
}

