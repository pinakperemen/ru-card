import { useMemo, useState } from 'react';
import {
  FEEDBACK_TYPES, buildFeedbackText, buildMailto, ctxKey, deleteDraft, loadDraft, saveDraft,
} from './feedback.js';

export default function Feedback({ ctx, onClose }) {
  const key = ctxKey(ctx);
  const initial = useMemo(() => loadDraft(key), [key]);
  const [type, setType] = useState(initial?.type || '');
  const [text, setText] = useState(initial?.text || '');
  const [contact, setContact] = useState(initial?.contact || '');
  const [sentAt, setSentAt] = useState(initial?.sentAt || 0);
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState(initial?.sentAt ? '上次这条草稿已发出或复制过，可以修改后再发一次。' : '');

  const built = useMemo(
    () => buildFeedbackText({ ctx, type, text, contact }),
    [ctx, type, text, contact],
  );

  function persist(next = {}) {
    const draft = {
      ctx,
      type: next.type !== undefined ? next.type : type,
      text: next.text !== undefined ? next.text : text,
      contact: next.contact !== undefined ? next.contact : contact,
      sentAt: next.sentAt !== undefined ? next.sentAt : sentAt,
      updatedAt: Date.now(),
    };
    const hasContent = draft.type || draft.text.trim() || draft.contact.trim();
    if (hasContent) saveDraft(key, draft);
    else deleteDraft(key);
  }

  function editType(v) {
    setType(v); setSentAt(0); setPreview(false); setNotice('');
    persist({ type: v, sentAt: 0 });
  }

  function editText(v) {
    setText(v); setSentAt(0);
    persist({ text: v, sentAt: 0 });
  }

  function editContact(v) {
    setContact(v); setSentAt(0);
    persist({ contact: v, sentAt: 0 });
  }

  function goPreview() {
    if (!type) { setNotice('先选一个反馈类型。'); return; }
    if (!text.trim()) { setNotice('再用一两句话说明一下问题。'); return; }
    setNotice('');
    setPreview(true);
  }

  function markSent(msg) {
    const at = Date.now();
    setSentAt(at);
    persist({ sentAt: at });
    setNotice(msg);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(built);
      markSent('已复制。粘到微信或邮件里发给我就行。');
    } catch {
      setNotice('复制失败，长按上面的预览文字全选复制也可以。');
    }
  }

  async function shareText() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: '俄语单词卡反馈', text: built });
        markSent('已打开系统分享。');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    await copyText();
  }

  function sendMail() {
    try {
      window.location.href = buildMailto(built, type);
      markSent('已尝试打开邮件 App；没弹出来的话，用「复制反馈文本」或「系统分享」。');
    } catch {
      setNotice('这台设备打不开邮件，用「复制反馈文本」或「系统分享」。');
    }
  }

  function clearDraft() {
    setType(''); setText(''); setContact(''); setSentAt(0); setPreview(false); setNotice('草稿已清空。');
    deleteDraft(key);
  }

  const contextBits = [];
  if (ctx?.module) contextBits.push(ctx.module);
  if (ctx?.page) contextBits.push(ctx.page);
  if (ctx?.wordKey) contextBits.push(`词条 ${ctx.wordRu || ctx.wordKey}`);
  if (ctx?.articleId) contextBits.push(`文章 Day ${ctx.articleDay || '?'} · ${ctx.articleTitle || ctx.articleId}`);

  return (
    <div className="word-modal-backdrop fb-backdrop" onClick={onClose}>
      <div className="fb-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="反馈">
        <div className="fb-head">
          <div>
            <span className="fb-kicker">反馈</span>
            <h2>说说哪里不对</h2>
          </div>
          <button className="fb-x" onClick={onClose} aria-label="关闭">✕</button>
        </div>

        <div className="fb-body">
          {contextBits.length > 0 && (
            <p className="fb-context">{contextBits.join(' · ')}</p>
          )}
          <p className="fb-note">只会带上版本号、模块、当前词条或文章和时间，不会自动收集你的学习记录。</p>

          {!preview && (
            <>
              <div className="fb-label">类型</div>
              <div className="fb-types">
                {FEEDBACK_TYPES.map((t) => (
                  <button
                    key={t}
                    className={`fb-chip ${type === t ? 'on' : ''}`}
                    onClick={() => editType(t)}
                    aria-pressed={type === t}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <label className="fb-label" htmlFor="fb-text">说明</label>
              <textarea
                id="fb-text"
                className="fb-text"
                value={text}
                onChange={(e) => editText(e.target.value.slice(0, 1000))}
                placeholder="哪里不对、希望怎么改；一两句话就行"
                rows={4}
              />
              <div className="fb-count">{text.length}/1000</div>

              <label className="fb-label" htmlFor="fb-contact">联系方式（可不填）</label>
              <input
                id="fb-contact"
                className="fb-input"
                value={contact}
                onChange={(e) => editContact(e.target.value.slice(0, 80))}
                placeholder="邮箱或微信，方便我回复你"
                autoComplete="off"
              />

              {notice && <p className="fb-notice">{notice}</p>}

              <div className="fb-actions">
                <button className="fb-btn" onClick={goPreview}>预览</button>
                <button className="fb-btn is-ghost" onClick={onClose}>先存着</button>
              </div>
            </>
          )}

          {preview && (
            <>
              <div className="fb-label">发送前确认</div>
              <textarea
                className="fb-preview"
                readOnly
                value={built}
                rows={10}
                onFocus={(e) => e.target.select()}
              />
              {notice && <p className="fb-notice">{notice}</p>}
              <div className="fb-actions">
                <button className="fb-btn" onClick={copyText}>复制反馈文本</button>
                <button className="fb-btn is-ghost" onClick={shareText}>系统分享</button>
              </div>
              <div className="fb-actions">
                <button className="fb-btn is-ghost" onClick={sendMail}>用邮件发送（可选）</button>
                <button className="fb-btn is-text" onClick={() => setPreview(false)}>返回修改</button>
              </div>
              <p className="fb-hint">邮件会发到 {`3358616091@qq.com`}；没反应就用复制或系统分享。</p>
            </>
          )}
        </div>

        <div className="fb-foot">
          <button className="fb-clear" onClick={clearDraft}>清空草稿</button>
          <span>草稿只存在这台手机上</span>
        </div>
      </div>
    </div>
  );
}
