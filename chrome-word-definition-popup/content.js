(() => {
  const POPUP_ID = 'wdp-popup';
  const MAX_WORD_LEN = 40;

  // ── Language detection ──────────────────────────────────────────────────────

  const JP_RE = /[぀-ゟ゠-ヿ一-鿿＀-￯]/;
  const EN_RE = /^[a-zA-Z'-]+$/;

  function detectType(word) {
    if (JP_RE.test(word)) return 'japanese';
    if (EN_RE.test(word)) return 'english';
    return null;
  }

  // ── Word extraction ─────────────────────────────────────────────────────────

  // Get the word under the pointer using caret position (trackpad / Alt+click)
  function getWordAtPoint(x, y) {
    const range = document.caretRangeFromPoint(x, y);
    if (!range) return null;

    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return null;

    const text = node.textContent;
    let start = range.startOffset;
    let end = range.startOffset;

    // Expand left to word boundary
    while (start > 0 && !/\s/.test(text[start - 1])) start--;
    // Expand right to word boundary
    while (end < text.length && !/\s/.test(text[end])) end++;

    const word = text.slice(start, end).trim();
    if (!word || word.length > MAX_WORD_LEN) return null;

    // Build a range for positioning the popup
    const wordRange = document.createRange();
    wordRange.setStart(node, start);
    wordRange.setEnd(node, end);

    return { word, rect: wordRange.getBoundingClientRect() };
  }

  // Get word from current text selection (dblclick)
  function getWordFromSelection() {
    const sel = window.getSelection();
    const word = sel?.toString().trim();
    if (!word || word.length > MAX_WORD_LEN || /\s/.test(word)) return null;

    const range = sel.getRangeAt(0);
    return { word, rect: range.getBoundingClientRect() };
  }

  // ── Popup lifecycle ─────────────────────────────────────────────────────────

  function removePopup() {
    document.getElementById(POPUP_ID)?.remove();
  }

  function createPopup() {
    removePopup();
    const node = document.createElement('div');
    node.id = POPUP_ID;
    node.setAttribute('role', 'tooltip');
    document.documentElement.appendChild(node);
    return node;
  }

  function positionPopup(node, anchorRect) {
    const GAP = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top = anchorRect.bottom + GAP;
    if (top + node.offsetHeight > vh - GAP) {
      top = anchorRect.top - node.offsetHeight - GAP;
    }

    let left = anchorRect.left + anchorRect.width / 2 - node.offsetWidth / 2;
    left = Math.max(GAP, Math.min(left, vw - node.offsetWidth - GAP));

    node.style.top = `${top + window.scrollY}px`;
    node.style.left = `${left + window.scrollX}px`;
  }

  // ── DOM builders ───────────────────────────────────────────────────────────

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderLoading(popup, word) {
    const wrap = el('div', 'wdp-loading');
    wrap.append(el('div', 'wdp-spinner'), el('span', null, `「${word}」を検索中…`));
    popup.append(wrap);
  }

  function renderError(popup, message) {
    popup.append(el('p', 'wdp-error', message));
  }

  function renderEnglish(popup, data) {
    const header = el('div', 'wdp-header');
    header.append(el('span', 'wdp-word', data.word));
    if (data.phonetic) header.append(el('span', 'wdp-phonetic', data.phonetic));
    popup.append(header);

    data.meanings.forEach(m => {
      const block = el('div', 'wdp-sense');
      if (m.partOfSpeech) block.append(el('span', 'wdp-pos', m.partOfSpeech));
      block.append(el('p', 'wdp-def', m.definition));
      if (m.example) {
        const ex = el('div', 'wdp-example');
        ex.append(el('span', 'wdp-ex-label', '例文 '));
        ex.append(el('span', 'wdp-example-en', m.example));
        if (m.exampleJa) ex.append(el('span', 'wdp-example-ja', m.exampleJa));
        block.append(ex);
      }
      popup.append(block);
    });
  }

  function renderJapanese(popup, data) {
    const header = el('div', 'wdp-header');
    header.append(el('span', 'wdp-word', data.word));
    if (data.reading && data.reading !== data.word) {
      header.append(el('span', 'wdp-phonetic', data.reading));
    }
    popup.append(header);

    data.senses.forEach(s => {
      const block = el('div', 'wdp-sense');
      if (s.pos) block.append(el('span', 'wdp-pos', s.pos));
      block.append(el('p', 'wdp-def', s.definitions));
      popup.append(block);
    });
  }

  // ── Shared lookup trigger ───────────────────────────────────────────────────

  function triggerLookup(wordInfo) {
    const { word, rect } = wordInfo;
    const wordType = detectType(word);
    if (!wordType) return;

    const popup = createPopup();
    popup.classList.add('wdp-visible');
    renderLoading(popup, word);
    requestAnimationFrame(() => positionPopup(popup, rect));

    chrome.runtime.sendMessage(
      { type: 'lookup', word, isJapanese: wordType === 'japanese' },
      result => {
        if (chrome.runtime.lastError) {
          renderError(popup, 'バックグラウンドとの通信に失敗しました');
          return;
        }
        popup.textContent = '';
        if (result.error) {
          renderError(popup, result.error);
        } else if (result.type === 'japanese') {
          renderJapanese(popup, result);
        } else {
          renderEnglish(popup, result);
        }
        requestAnimationFrame(() => positionPopup(popup, rect));
      }
    );
  }

  // ── Trigger 1: Double-click (mouse & trackpad double-tap) ───────────────────

  document.addEventListener('dblclick', () => {
    const wordInfo = getWordFromSelection();
    if (wordInfo) triggerLookup(wordInfo);
  });

  // ── Trigger 2: Alt+click / Option+click (trackpad single-tap) ──────────────

  document.addEventListener('click', e => {
    const popup = document.getElementById(POPUP_ID);

    if (e.altKey) {
      e.preventDefault();
      const wordInfo = getWordAtPoint(e.clientX, e.clientY);
      if (wordInfo) triggerLookup(wordInfo);
      return;
    }

    if (popup && !popup.contains(e.target)) removePopup();
  });

  // ── Dismiss on Escape ───────────────────────────────────────────────────────

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') removePopup();
  });

  // ── Hint tooltip on first use ───────────────────────────────────────────────

  chrome.storage.local.get('hintShown', ({ hintShown }) => {
    if (hintShown) return;
    chrome.storage.local.set({ hintShown: true });

    const hint = document.createElement('div');
    hint.id = 'wdp-hint';
    hint.textContent = '💡 単語をダブルクリック または Alt+クリック で意味を調べられます';
    document.documentElement.appendChild(hint);
    setTimeout(() => hint.remove(), 4000);
  });
})();
