import raw from './kanji.json'
import type { Kanji } from '../lib/types'

export const LESSONS = [
  { id: 'numbers', title: 'Numbers', jp: '数', blurb: 'Counting, money, and the first strokes.' },
  { id: 'nature', title: 'Nature', jp: '自然', blurb: 'Sun, moon, fire, water — and the days of the week.' },
  { id: 'people', title: 'People', jp: '人', blurb: 'Bodies, family, friends.' },
  { id: 'position', title: 'Position', jp: '位置', blurb: 'Up, down, inside, before — and the compass.' },
  { id: 'qualities', title: 'Qualities', jp: '形', blurb: 'Big, small, new, old, cheap, tall.' },
  { id: 'time', title: 'Time', jp: '時間', blurb: 'Telling time, every day, this week.' },
  { id: 'school', title: 'School', jp: '学校', blurb: 'Books, students, teachers, names.' },
  { id: 'actions', title: 'Actions', jp: '動', blurb: 'See, hear, read, eat, go, come.' },
  { id: 'places', title: 'Places', jp: '場所', blurb: 'Countries, trains, shops, stations.' },
] as const

const order = new Map<string, number>(LESSONS.map((l, i) => [l.id, i]))

export const KANJI: Kanji[] = (raw as Kanji[])
  .slice()
  .sort((a, b) => (order.get(a.group) ?? 99) - (order.get(b.group) ?? 99))

export const BY_K = new Map(KANJI.map((k) => [k.k, k]))
export const INDEX = new Map(KANJI.map((k, i) => [k.k, i]))
export const SET = new Set(KANJI.map((k) => k.k))

export const byLesson = (id: string) => KANJI.filter((k) => k.group === id)

/** Every vocab word across the set, with its owning kanji. */
export const ALL_WORDS = KANJI.flatMap((k) => k.vocab.map((v) => ({ ...v, owner: k.k })))

/** A word is "readable" when every kanji in it is from the N5 set and known. */
export function readableWords(known: (k: string) => boolean) {
  const seen = new Set<string>()
  const out: typeof ALL_WORDS = []
  for (const w of ALL_WORDS) {
    if (seen.has(w.w)) continue
    const kanjiChars = [...w.w].filter((c) => /[一-龯々]/.test(c))
    if (!kanjiChars.length) continue
    if (kanjiChars.every((c) => c === '々' || (SET.has(c) && known(c)))) {
      seen.add(w.w)
      out.push(w)
    }
  }
  return out
}
