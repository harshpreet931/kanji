# Kanji N5

Learn the 105 JLPT N5 kanji well enough to read, say, and use them.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## How it teaches
- **Learn card** (5 new kanji per session), revealed step by step: shape (stroke-order animation) → where it comes from → keyword + story → first word with audio → a sentence to say out loud.
- **Quiz** right after, interleaved with due reviews: meaning, pick-the-kanji, listen-and-pick, type-the-reading, read-aloud (self-graded, with slow shadowing audio), fill-the-gap. Harder types unlock as a kanji matures.
- **Spaced repetition**: 8 stages (4h → 1d → 3d → 7d → 14d → 30d → 60d → 120d). Misses drop 1–2 stages; nothing punishes lateness.
- **Speak** tab: shadowing drill over every sentence of the kanji you've learned.

Progress lives in `localStorage` (`kanji-n5:v1`).

## Content
- `research/data-*.json` → merged by `node scripts/merge-data.mjs` into `src/data/kanji.json` (validates ruby markup, stroke counts, unique keywords).
- `src/data/strokes.json` — stroke paths from [KanjiVG](https://kanjivg.tagaini.net/) by Ulrich Apel, CC BY-SA 3.0.
- Audio uses the browser's Japanese voice (Web Speech API). On macOS, installing a premium Japanese voice (System Settings → Accessibility → Spoken Content) makes it sound much better.

Adding N4 later: write `research/data-5.json`… with the same schema (`research/SCHEMA.md`), add lessons in `src/data/index.ts`, fetch strokes for the new kanji.
