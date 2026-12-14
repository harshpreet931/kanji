export type Vocab = { w: string; r: string; m: string; irr?: boolean }
export type Sentence = { jp: string; en: string }
export type Part = { c: string; n: string }

export type Kanji = {
  k: string
  keyword: string
  meanings: string[]
  strokes: number
  on: string[]
  kun: string[]
  origin: string
  parts: Part[]
  story: string
  readingHook: string
  readingTip: string
  vocab: Vocab[]
  sentences: Sentence[]
  lookalikes: string[]
  group: string
}
