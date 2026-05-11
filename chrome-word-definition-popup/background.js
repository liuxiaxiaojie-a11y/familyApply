chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type !== 'lookup') return;

  const fn = request.isJapanese ? lookupJapanese : lookupEnglish;
  fn(request.word)
    .then(sendResponse)
    .catch(err => sendResponse({ error: err.message }));

  return true; // keep channel open for async response
});

async function lookupEnglish(word) {
  const res = await fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
  );
  if (res.status === 404) throw new Error('単語が見つかりませんでした');
  if (!res.ok) throw new Error(`取得エラー (${res.status})`);

  const [entry] = await res.json();

  const phonetic = entry.phonetics?.find(p => p.text)?.text ?? '';

  const meanings = (entry.meanings ?? []).slice(0, 2).map(m => ({
    partOfSpeech: m.partOfSpeech ?? '',
    definition: m.definitions?.[0]?.definition ?? '',
    example: m.definitions?.[0]?.example ?? '',
  }));

  return { type: 'english', word: entry.word, phonetic, meanings };
}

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
