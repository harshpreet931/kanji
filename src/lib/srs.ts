// Forgiving 8-stage SRS. Stage 0 = not learned yet.
const H = 3600_000
const D = 24 * H
export const INTERVALS = [0, 4 * H, 1 * D, 3 * D, 7 * D, 14 * D, 30 * D, 60 * D, 120 * D]
export const TIERS = ['new', 'seen', 'seen', 'known', 'known', 'solid', 'solid', 'solid', 'mastered'] as const
export type Tier = (typeof TIERS)[number]

export type Card = { stage: number; due: number; misses: number; lastType?: string; learnedAt?: number }
export type Grade = 'good' | 'shaky' | 'miss'

export type Store = {
  cards: Record<string, Card>
  days: string[] // ISO dates studied
  seen: Record<string, number> // learn-card views
}

const KEY = 'kanji-n5:v1'

export function load(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { cards: {}, days: [], seen: {}, ...JSON.parse(raw) }
  } catch {
    /* fall through to empty */
  }
  return { cards: {}, days: [], seen: {} }
}

export function save(s: Store) {
  localStorage.setItem(KEY, JSON.stringify(s))
}

const jitter = (ms: number) => ms * (0.9 + Math.random() * 0.2)

export function tierOf(card?: Card): Tier {
  return TIERS[card?.stage ?? 0]
}

export function learn(card: Card | undefined, now = Date.now()): Card {
  return { stage: 1, due: now + INTERVALS[1], misses: card?.misses ?? 0, learnedAt: now }
}

export function grade(card: Card, g: Grade, now = Date.now()): Card {
  if (g === 'good') {
    const stage = Math.min(8, card.stage + 1)
    return { ...card, stage, due: now + jitter(INTERVALS[stage]) }
  }
  if (g === 'shaky') {
    return { ...card, due: now + jitter(INTERVALS[card.stage] / 2) }
  }
  const drop = card.stage >= 5 ? 2 : 1
  const stage = Math.max(1, card.stage - drop)
  return { ...card, stage, misses: card.misses + 1, due: now + jitter(INTERVALS[stage]) }
}

export const isDue = (c: Card | undefined, now = Date.now()) => !!c && c.stage > 0 && c.due <= now

export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function nextDueIn(cards: Record<string, Card>, now = Date.now()) {
  const next = Object.values(cards)
    .filter((c) => c.stage > 0 && c.due > now)
    .reduce((m, c) => Math.min(m, c.due), Infinity)
  return next === Infinity ? null : next - now
}

export function humanizeMs(ms: number) {
  const m = Math.round(ms / 60000)
  if (m < 60) return `${Math.max(1, m)} min`
  const h = Math.round(m / 60)
  if (h < 36) return `${h} h`
  return `${Math.round(h / 24)} days`
}
