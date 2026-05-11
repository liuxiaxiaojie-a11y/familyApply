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

  // ── Popup lifecycle ─────────────────────────────────────────────────────────

  function removePopup() {
    document.getElementById(POPUP_ID)?.remove();
  }

  function createPopup() {
    removePopup();
    const el = document.createElement('div');
    el.id = POPUP_ID;
    el.setAttribute('role', 'tooltip');
    document.documentElement.appendChild(el);
    return el;
  }

  function positionPopup(el, anchorRect) {
    const GAP = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Try below first, fall back to above
    let top = anchorRect.bottom + GAP;
    if (top + el.offsetHeight > vh - GAP) {
      top = anchorRect.top - el.offsetHeight - GAP;
    }

    let left = anchorRect.left + anchorRect.width / 2 - el.offsetWidth / 2;
    left = Math.max(GAP, Math.min(left, vw - el.offsetWidth - GAP));

    el.style.top = `${top + window.scrollY}px`;
    el.style.left = `${left + window.scrollX}px`;
  }

  // ── DOM builders (no innerHTML to avoid XSS) ───────────────────────────────

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderLoading(popup, word) {
    const wrap = el('div', 'wdp-loading');
    const spinner = el('div', 'wdp-spinner');
    const label = el('span', null, `「${word}」を検索中…`);
    wrap.append(spinner, label);
    popup.append(wrap);
  }

  function renderError(popup, message) {
    popup.append(el('p', 'wdp-error', message));
  }

  function renderEnglish(popup, data) {
    // Header
    const header = el('div', 'wdp-header');
    header.append(el('span', 'wdp-word', data.word));
    if (data.phonetic) header.append(el('span', 'wdp-phonetic', data.phonetic));
    popup.append(header);

    // Meanings
    data.meanings.forEach(m => {
      const block = el('div', 'wdp-sense');
      if (m.partOfSpeech) block.append(el('span', 'wdp-pos', m.partOfSpeech));
      block.append(el('p', 'wdp-def', m.definition));
      if (m.example) {
        const ex = el('div', 'wdp-example');
        ex.append(el('span', 'wdp-ex-label', '例文 '));
        ex.append(document.createTextNode(m.example));
        block.append(ex);
      }
      popup.append(block);
    });
  }

  function renderJapanese(popup, data) {
    // Header
    const header = el('div', 'wdp-header');
    header.append(el('span', 'wdp-word', data.word));
    if (data.reading && data.reading !== data.word) {
      header.append(el('span', 'wdp-phonetic', data.reading));
    }
    popup.append(header);

    // Senses
    data.senses.forEach(s => {
      const block = el('div', 'wdp-sense');
      if (s.pos) block.append(el('span', 'wdp-pos', s.pos));
      block.append(el('p', 'wdp-def', s.definitions));
      popup.append(block);
    });
  }

  // ── Double-click handler ────────────────────────────────────────────────────

  document.addEventListener('dblclick', () => {
    const sel = window.getSelection();
    const word = sel?.toString().trim();

    if (!word || word.length > MAX_WORD_LEN || /\s/.test(word)) return;

    const wordType = detectType(word);
    if (!wordType) return;

    const range = sel.getRangeAt(0);
    const anchorRect = range.getBoundingClientRect();

    const popup = createPopup();
    popup.classList.add('wdp-visible');
    renderLoading(popup, word);

    // Measure & position after paint
    requestAnimationFrame(() => positionPopup(popup, anchorRect));

    chrome.runtime.sendMessage(
      { type: 'lookup', word, isJapanese: wordType === 'japanese' },
      result => {
        if (chrome.runtime.lastError) {
          renderError(popup, 'バックグラウンドとの通信に失敗しました');
          return;
        }
        popup.textContent = ''; // clear loading
        if (result.error) {
          renderError(popup, result.error);
        } else if (result.type === 'japanese') {
          renderJapanese(popup, result);
        } else {
          renderEnglish(popup, result);
        }
        requestAnimationFrame(() => positionPopup(popup, anchorRect));
      }
    );
  });

  // ── Dismiss on outside click ────────────────────────────────────────────────

  document.addEventListener('click', e => {
    const popup = document.getElementById(POPUP_ID);
    if (popup && !popup.contains(e.target)) removePopup();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') removePopup();
  });
})();
