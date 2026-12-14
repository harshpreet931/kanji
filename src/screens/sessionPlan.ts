import { BY_K, KANJI, LESSONS } from '../data'
import type { Kanji, Vocab } from '../lib/types'
import { canSpeak } from '../lib/speech'
import { parseRuby } from '../components/Ruby'

export const NEW_PER_SESSION = 5
export const MAX_REVIEWS = 40
export const NEW_BLOCK_AT = 30

export type ExType = 'meaning' | 'produce' | 'listen' | 'read' | 'speak' | 'cloze'

export type Item = {
  id: number
  k: string
  type: ExType
  isNew: boolean
  retry?: boolean
}

const shuffle = <T,>(a: T[]) => {
  const b = a.slice()
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
export { shuffle }

export function typesForStage(stage: number): ExType[] {
  const t: ExType[] = ['meaning', 'produce']
  if (canSpeak()) t.push('listen')
  if (stage >= 3) t.push('read', 'speak', 'cloze')
  if (stage >= 5) return t.filter((x) => x !== 'meaning') // recognition is too easy by now
  return t
}

export function pickType(stage: number, avoid?: string): ExType {
  const opts = typesForStage(stage).filter((t) => t !== avoid)
  // weight production & speaking higher once available
  const weighted = opts.flatMap((t) => (t === 'read' || t === 'speak' || t === 'produce' ? [t, t] : [t]))
  return weighted[Math.floor(Math.random() * weighted.length)]
}

/** Vocab unlocks with stage: anchor word first, more words as the kanji matures. */
export function vocabFor(k: Kanji, stage: number): Vocab {
  const n = stage <= 2 ? 1 : stage <= 4 ? 2 : k.vocab.length
  const pool = k.vocab.slice(0, Math.max(1, n))
  return pool[Math.floor(Math.random() * pool.length)]
}

const lessonOf = (k: Kanji) => LESSONS.findIndex((l) => l.id === k.group)

/** Distractor kanji: lookalikes → shared parts → same lesson → anything. */
export function distractorKanji(k: Kanji, n: number): Kanji[] {
  const out: Kanji[] = []
  const add = (c?: Kanji) => {
    if (c && c.k !== k.k && !out.includes(c) && !out.some((o) => o.keyword === c.keyword)) out.push(c)
  }
  shuffle(k.lookalikes).forEach((c) => add(BY_K.get(c)))
  const parts = new Set(k.parts.map((p) => p.c))
  shuffle(KANJI.filter((o) => o.parts.some((p) => parts.has(p.c)) || parts.has(o.k))).forEach(add)
  shuffle(KANJI.filter((o) => o.group === k.group)).forEach(add)
  shuffle(KANJI.filter((o) => Math.abs(lessonOf(o) - lessonOf(k)) <= 1)).forEach(add)
  shuffle(KANJI).forEach(add)
  return out.slice(0, n)
}

/** Distractor words for listen / cloze: words of lookalike + same-lesson kanji. */
export function distractorWords(k: Kanji, target: string, n: number): string[] {
  const out: string[] = []
  const add = (w: string) => {
    if (w !== target && !out.includes(w) && !w.includes('〜')) out.push(w)
  }
  const near = distractorKanji(k, 8)
  for (const o of near) {
    const v = o.vocab[Math.floor(Math.random() * Math.min(2, o.vocab.length))]
    if (v) add(v.w)
    if (out.length >= n) break
  }
  // a word containing the same kanji is a great hard distractor
  shuffle(k.vocab.map((v) => v.w)).forEach((w) => out.length < n + 1 && add(w))
  return shuffle(out).slice(0, n)
}

/** Find the bracketed word in a sentence that contains the kanji. */
export function clozeTarget(k: Kanji) {
  for (const s of shuffle(k.sentences)) {
    const segs = parseRuby(s.jp)
    const idx = segs.findIndex((x) => x.r && x.t.includes(k.k))
    if (idx >= 0) return { sentence: s, segs, idx }
  }
  return null
}

let nextId = 1
export const mkItem = (k: string, type: ExType, isNew: boolean, retry = false): Item => ({ id: nextId++, k, type, isNew, retry })
