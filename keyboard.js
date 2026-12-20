(function () {
  if (window.__ruKeyboard) return;

  var KEYS = [
    { ru: 'ё', hint: '~', code: 'Backquote' },
    { ru: 'й', hint: 'Q', code: 'KeyQ' }, { ru: 'ц', hint: 'W', code: 'KeyW' }, { ru: 'у', hint: 'E', code: 'KeyE' },
    { ru: 'к', hint: 'R', code: 'KeyR' }, { ru: 'е', hint: 'T', code: 'KeyT' }, { ru: 'н', hint: 'Y', code: 'KeyY' },
    { ru: 'г', hint: 'U', code: 'KeyU' }, { ru: 'ш', hint: 'I', code: 'KeyI' }, { ru: 'щ', hint: 'O', code: 'KeyO' },
    { ru: 'з', hint: 'P', code: 'KeyP' }, { ru: 'х', hint: '[', code: 'BracketLeft' }, { ru: 'ъ', hint: ']', code: 'BracketRight' },
    { ru: 'ф', hint: 'A', code: 'KeyA' }, { ru: 'ы', hint: 'S', code: 'KeyS' }, { ru: 'в', hint: 'D', code: 'KeyD' },
    { ru: 'а', hint: 'F', code: 'KeyF' }, { ru: 'п', hint: 'G', code: 'KeyG' }, { ru: 'р', hint: 'H', code: 'KeyH' },
    { ru: 'о', hint: 'J', code: 'KeyJ' }, { ru: 'л', hint: 'K', code: 'KeyK' }, { ru: 'д', hint: 'L', code: 'KeyL' },
    { ru: 'ж', hint: ';', code: 'Semicolon' }, { ru: 'э', hint: "'", code: 'Quote' },
    { ru: 'я', hint: 'Z', code: 'KeyZ' }, { ru: 'ч', hint: 'X', code: 'KeyX' }, { ru: 'с', hint: 'C', code: 'KeyC' },
    { ru: 'м', hint: 'V', code: 'KeyV' }, { ru: 'и', hint: 'B', code: 'KeyB' }, { ru: 'т', hint: 'N', code: 'KeyN' },
    { ru: 'ь', hint: 'M', code: 'KeyM' }, { ru: 'б', hint: ',', code: 'Comma' }, { ru: 'ю', hint: '.', code: 'Period' },
  ];
  var ROWS = [
    ['Backquote', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
    ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
    ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period'],
  ];
  var byCode = {};
  KEYS.forEach(function (k) { byCode[k.code] = k; });

  var overlay = null;
  var board = null;
  var targetNode = null;
  var statusNode = null;
  var fieldNode = null;
  var fab = null;
  var tabs = [];
  var mode = 'learn';
  var lastInput = null;
  var targetKey = null;
  var targetTimer = null;

  function isEditable(el) {
    if (!el || !el.matches) return false;
    if (!el.matches('input, textarea')) return false;
    var type = (el.getAttribute('type') || 'text').toLowerCase();
    return ['button', 'checkbox', 'radio', 'file', 'hidden', 'image', 'submit', 'reset'].indexOf(type) < 0;
  }

  function targetLabel(el) {
    if (!el) return '输入框';
    if (el.id === 'rs-kb-field') return '试用输入';
    if (el.closest('.iq-page')) return '闭卷小测 · 中→俄';
    if (el.closest('.sentence-run') || el.closest('.sentence-page')) return '句子练习';
    if (el.closest('.study')) return '练习输入';
    return '输入框';
  }

  function setStatus(text) {
    if (statusNode) statusNode.innerHTML = text;
  }

  function makeKey(k) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rs-kb-key';
    b.setAttribute('data-code', k.code);
    b.setAttribute('data-ru', k.ru);
    b.setAttribute('aria-label', k.ru + '，英文键 ' + k.hint);
    b.innerHTML = '<span class="rs-kb-ru">' + k.ru + '</span><span class="rs-kb-hint">' + k.hint + '</span>';
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { onKey(k, 'click'); });
    return b;
  }

  function build() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'rs-kb-backdrop';
    overlay.id = 'rs-kb-backdrop';
    overlay.innerHTML =
      '<div class="rs-kb-panel" role="dialog" aria-modal="true" aria-label="俄语键盘">' +
        '<div class="rs-kb-head">' +
          '<div class="rs-kb-title"><span class="rs-kb-kicker">ЙЦУКЕН</span><b>俄语键盘</b></div>' +
          '<div class="rs-kb-tabs">' +
            '<button type="button" class="rs-kb-tab on" data-mode="learn">键位教学</button>' +
            '<button type="button" class="rs-kb-tab" data-mode="type">屏幕输入</button>' +
          '</div>' +
          '<button type="button" class="rs-kb-close" aria-label="关闭">✕</button>' +
        '</div>' +
        '<p class="rs-kb-note">在 Windows 里增加俄语布局：<b>设置 → 时间和语言 → 语言和区域 → 添加语言 → 俄语</b>，然后用 <b>Win + Space</b> 切换。没装系统俄语布局也可以在这里用屏幕键盘。</p>' +
        '<div class="rs-kb-target" id="rs-kb-target"></div>' +
        '<textarea class="rs-kb-field" id="rs-kb-field" placeholder="在这里试用屏幕键盘；也可以先点页面上的小测 / 造句输入框，再打开俄语键盘。"></textarea>' +
        '<div class="rs-kb-board" id="rs-kb-board"></div>' +
        '<div class="rs-kb-actions">' +
          '<button type="button" class="rs-kb-action" data-action="backspace">退格</button>' +
          '<button type="button" class="rs-kb-action" data-action="space">空格</button>' +
          '<button type="button" class="rs-kb-action" data-action="clear">清空输入</button>' +
          '<span class="rs-kb-status" id="rs-kb-status"></span>' +
        '</div>' +
        '<p class="rs-kb-hintline">键位教学会随机出一个字母；按英文键盘上对应的物理键，或点屏幕上的键。屏幕输入模式下，点字母会写入当前输入框。</p>' +
      '</div>';
    document.body.appendChild(overlay);

    board = overlay.querySelector('#rs-kb-board');
    targetNode = overlay.querySelector('#rs-kb-target');
    statusNode = overlay.querySelector('#rs-kb-status');
    fieldNode = overlay.querySelector('#rs-kb-field');
    tabs = Array.prototype.slice.call(overlay.querySelectorAll('.rs-kb-tab'));

    ROWS.forEach(function (row) {
      var rowEl = document.createElement('div');
      rowEl.className = 'rs-kb-row';
      row.forEach(function (code) { rowEl.appendChild(makeKey(byCode[code])); });
      board.appendChild(rowEl);
    });

    overlay.querySelector('.rs-kb-close').addEventListener('click', close);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    tabs.forEach(function (tab) { tab.addEventListener('click', function () { setMode(tab.getAttribute('data-mode')); }); });
    overlay.querySelectorAll('.rs-kb-action').forEach(function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { onAction(b.getAttribute('data-action')); });
    });

    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'rs-kb-fab';
    fab.id = 'rs-kb-fab';
    fab.setAttribute('aria-label', '打开俄语键盘');
    fab.innerHTML = '<span class="rs-kb-fab-mark">ЙЦ</span><span>俄语键盘</span>';
    fab.addEventListener('click', function () { open(); });
    document.body.appendChild(fab);

    document.addEventListener('keydown', function (e) {
      if (!overlay || !overlay.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (mode === 'learn') {
        var k = byCode[e.code];
        if (k) { e.preventDefault(); onKey(k, 'physical'); }
      }
    }, true);

    fieldNode.addEventListener('focus', function () { lastInput = fieldNode; });
  }

  function updatePractice() {
    if (!board) return;
    board.querySelectorAll('.rs-kb-key').forEach(function (el) {
      el.classList.toggle('is-target', el.getAttribute('data-code') === targetKey);
      el.classList.remove('is-hit');
    });
    targetNode.innerHTML = '<b>' + targetKey + '</b><div class="rs-kb-target-copy">找到这个字母，按物理键盘上对应的键，或点下面的屏幕键。<span class="rs-kb-current">按实际键位练习，不需要先装俄语布局</span></div>';
  }

  function esc(s) {
    return String(s).replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; });
  }

  function renderTypeTarget() {
    if (!targetNode) return;
    board.querySelectorAll('.rs-kb-key').forEach(function (el) {
      el.classList.remove('is-target', 'is-hit', 'is-wrong');
    });
    if (lastInput && isEditable(lastInput)) {
      var val = lastInput.value || '';
      targetNode.innerHTML = '<div class="rs-kb-target-copy">当前的输入目标：<b class="rs-kb-current">' + targetLabel(lastInput) + '</b><span class="rs-kb-current">' + (val ? '当前内容：' + esc(val.slice(-80)) : '还没有输入') + '</span></div>';
      fieldNode.classList.remove('is-visible');
    } else {
      targetNode.innerHTML = '<div class="rs-kb-target-copy">先在页面里点一下小测或造句的输入框，再打开俄语键盘；也可以在下面的试用框里点着打。</div>';
      fieldNode.classList.add('is-visible');
      lastInput = fieldNode;
    }
  }

  function renderTarget() {
    if (!targetNode) return;
    if (mode === 'learn') {
      if (!targetKey) pickTarget();
      else updatePractice();
    } else {
      renderTypeTarget();
    }
  }

  function setMode(next) {
    mode = next === 'type' ? 'type' : 'learn';
    tabs.forEach(function (tab) { tab.classList.toggle('on', tab.getAttribute('data-mode') === mode); });
    if (mode === 'learn') {
      fieldNode.classList.remove('is-visible');
      pickTarget();
    } else {
      renderTypeTarget();
    }
  }

  function pickTarget() {
    clearTimeout(targetTimer);
    var pool = KEYS;
    if (targetKey) pool = KEYS.filter(function (k) { return k.ru !== targetKey; });
    targetKey = pool[Math.floor(Math.random() * pool.length)].ru;
    updatePractice();
  }

  function flash(el, cls) {
    if (!el) return;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, 450);
  }

  function onKey(k, source) {
    if (mode === 'type') {
      insertText(k.ru);
      return;
    }
    if (!targetKey) { pickTarget(); return; }
    if (k.ru === targetKey) {
      var el = board.querySelector('[data-code="' + k.code + '"]');
      if (el) el.classList.add('is-hit');
      setStatus('✓ 对了：英文键 ' + k.hint + ' → ' + k.ru);
      targetTimer = setTimeout(pickTarget, 450);
    } else {
      var typed = board.querySelector('[data-code="' + k.code + '"]');
      flash(typed, 'is-wrong');
      setStatus('再找找：这个键是 ' + k.ru + '（英文键 ' + k.hint + '）。');
    }
  }

  function insertText(text) {
    var el = lastInput;
    if (!el || !isEditable(el) || !el.isConnected) {
      if (fieldNode) { fieldNode.classList.add('is-visible'); fieldNode.focus(); lastInput = fieldNode; }
      return;
    }
    var start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
    var end = typeof el.selectionEnd === 'number' ? el.selectionEnd : start;
    var value = el.value || '';
    var next = value.slice(0, start) + text + value.slice(end);
    var caret = start + text.length;
    setNativeValue(el, next);
    try { el.setSelectionRange(caret, caret); } catch (e) {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (mode === 'type') renderTypeTarget();
  }

  function backspace() {
    var el = lastInput;
    if (!el || !isEditable(el) || !el.isConnected) return;
    var start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
    var end = typeof el.selectionEnd === 'number' ? el.selectionEnd : start;
    if (start === 0 && end === 0) return;
    var from = start === end ? Math.max(0, start - 1) : start;
    var next = el.value.slice(0, from) + el.value.slice(end);
    setNativeValue(el, next);
    try { el.setSelectionRange(from, from); } catch (e) {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (mode === 'type') renderTypeTarget();
  }

  function clearInput() {
    var el = lastInput;
    if (!el || !isEditable(el) || !el.isConnected) return;
    setNativeValue(el, '');
    try { el.setSelectionRange(0, 0); } catch (e) {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (mode === 'type') renderTypeTarget();
  }

  function setNativeValue(el, value) {
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, value);
    else el.value = value;
  }

  function onAction(action) {
    if (action === 'backspace') backspace();
    else if (action === 'space') insertText(' ');
    else if (action === 'clear') clearInput();
  }

  function open(nextMode) {
    build();
    if (nextMode !== 'learn' && nextMode !== 'type') {
      nextMode = (lastInput && isEditable(lastInput) && lastInput.isConnected) ? 'type' : 'learn';
    }
    overlay.classList.add('is-open');
    document.body.classList.add('rs-kb-open');
    setMode(nextMode);
    if (mode === 'type' && (!lastInput || !isEditable(lastInput))) {
      fieldNode.classList.add('is-visible');
      fieldNode.focus();
    }
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove('is-open');
    document.body.classList.remove('rs-kb-open');
    clearTimeout(targetTimer);
    if (lastInput && isEditable(lastInput) && lastInput.isConnected && lastInput.id !== 'rs-kb-field') {
      try { lastInput.focus(); } catch (e) {}
    }
  }

  document.addEventListener('focusin', function (e) {
    if (isEditable(e.target)) lastInput = e.target;
  }, true);

  build();
  window.__ruKeyboard = function (nextMode) { open(nextMode); };
})();
