chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type !== 'lookup') return;

  const fn = request.isJapanese ? lookupJapanese : lookupEnglish;
  fn(request.word)
    .then(sendResponse)
    .catch(err => sendResponse({ error: err.message }));

  return true; // keep channel open for async response
});

// ── Translation ─────────────────────────────────────────────────────────────

async function translate(text) {
  if (!text) return '';
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|ja`;
  const res = await fetch(url);
  if (!res.ok) return text; // fall back to original on error
  const data = await res.json();
  return data?.responseData?.translatedText ?? text;
}

// ── English lookup ───────────────────────────────────────────────────────────

async function lookupEnglish(word) {
  const res = await fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
  );
  if (res.status === 404) throw new Error('単語が見つかりませんでした');
  if (!res.ok) throw new Error(`取得エラー (${res.status})`);

  const [entry] = await res.json();
  const phonetic = entry.phonetics?.find(p => p.text)?.text ?? '';

  // Collect up to 2 meanings
  const raw = (entry.meanings ?? []).slice(0, 2).map(m => ({
    partOfSpeech: m.partOfSpeech ?? '',
    definition: m.definitions?.[0]?.definition ?? '',
    example: m.definitions?.[0]?.example ?? '',
  }));

  // Translate part-of-speech labels
  const posMap = {
    noun: '名詞', verb: '動詞', adjective: '形容詞', adverb: '副詞',
    pronoun: '代名詞', preposition: '前置詞', conjunction: '接続詞',
    interjection: '感動詞', exclamation: '感動詞', article: '冠詞',
    determiner: '限定詞', numeral: '数詞', abbreviation: '略語',
  };

  // Translate all definitions and examples in parallel
  const translations = await Promise.all(
    raw.flatMap(m => [translate(m.definition), translate(m.example)])
  );

  const meanings = raw.map((m, i) => ({
    partOfSpeech: posMap[m.partOfSpeech] ?? m.partOfSpeech,
    definition: translations[i * 2],
    example: m.example,                  // keep original example in English
    exampleJa: translations[i * 2 + 1], // translated example
  }));

  return { type: 'english', word: entry.word, phonetic, meanings };
}

// ── Japanese lookup ──────────────────────────────────────────────────────────

async function lookupJapanese(word) {
  const res = await fetch(
    `https://jisho.org/api/v1/search/words?keyword=${encodeURIComponent(word)}`
  );
  if (!res.ok) throw new Error(`取得エラー (${res.status})`);

  const { data } = await res.json();
  if (!data?.length) throw new Error('単語が見つかりませんでした');

  const entry = data[0];
  const { word: kanji, reading } = entry.japanese?.[0] ?? {};

  const senses = (entry.senses ?? []).slice(0, 3).map(s => ({
    pos: (s.parts_of_speech ?? []).slice(0, 2).join('・'),
    definitions: (s.english_definitions ?? []).slice(0, 3).join(', '),
  }));

  return { type: 'japanese', word: kanji ?? word, reading: reading ?? '', senses };
}
