# Kanji entry schema (JSON array of these objects)

{
  "k": "日",                       // the kanji
  "keyword": "sun",                // ONE primary English keyword, lowercase, unique across the set
  "meanings": ["sun", "day"],     // 1-4 meanings
  "strokes": 4,
  "on": ["ニチ", "ジツ"],           // katakana, most common first, N5-relevant only (max 3)
  "kun": ["ひ", "び", "か"],        // hiragana; okurigana separated with a dot e.g. "み.る" (max 3)
  "origin": "A pictograph of the sun: a circle with a dot in the middle, squared off by the brush.", // 1-2 sentences, honest etymology. If the popular story is folk etymology, write the most useful visual reading and keep it truthful.
  "parts": [ { "c": "口", "n": "mouth" } ],   // visual components/primitives (can be empty for pure pictographs). Use other N5 kanji as parts when possible.
  "story": "…",                    // vivid 1-2 sentence mnemonic that links the SHAPE to the KEYWORD. Use the keyword in CAPS once. Concrete, visual, a bit funny ok. No more than 35 words.
  "readingHook": "…",              // short mnemonic for the MOST useful reading (often the one in the top vocab), e.g. 'NICHI — "Nichi-nichi" ...'. Max 25 words. Use an English sound-alike.
  "readingTip": "…",               // when to use on vs kun in practice, 1 sentence. e.g. "Alone it's ひ; in compounds like 日本 and 毎日 it's ニチ/ニ."
  "vocab": [                        // 4-5 words, all genuinely common & useful for a beginner, ideally JLPT N5. Mix readings. Mark irregular readings (jukujikun like 今日) with "irr": true.
    { "w": "日本", "r": "にほん", "m": "Japan" },
    { "w": "今日", "r": "きょう", "m": "today", "irr": true }
  ],
  "sentences": [                    // 2 short natural sentences a learner would actually SAY, N5 grammar (です/ます, を, に, が, は, て-form ok). Ruby markup: [漢字|かな] for every kanji word; kana text stays plain.
    { "jp": "[今日|きょう]は[日曜日|にちようび]です。", "en": "Today is Sunday." }
  ],
  "lookalikes": ["目", "白"],       // N5 kanji that are easily confused with this one (may be empty)
  "group": "numbers"               // given in your task
}

RULES
- Accuracy over flair: readings, stroke counts, and vocab must be correct (standard Jōyō data). Double-check stroke counts.
- Ruby markup: every kanji in a sentence must be inside [..|..]. Each bracket = one word or kanji run with its reading. Prefer using kanji only from the N5 set inside sentences; write other words in kana.
- Output: valid JSON (no comments, no trailing commas), UTF-8, written with the Write tool to the path given. Then validate with: node -e "JSON.parse(require('fs').readFileSync(PATH,'utf8'))" and print the count.
