import { useMemo, useState } from 'react'
import { KANJI, LESSONS, byLesson, readableWords } from '../data'
import { useStore } from '../lib/store'
import { humanizeMs, isDue, nextDueIn, tierOf, today } from '../lib/srs'
import { go } from '../lib/router'
import { TopBar, Kbd } from '../components/common'
import { useKeys } from '../lib/useKeys'
import { NEW_PER_SESSION, MAX_REVIEWS, NEW_BLOCK_AT } from './sessionPlan'

let waved = false // the grid wave plays once per page load, not on every visit

export default function Home() {
  const store = useStore()
  const now = Date.now()
  const [wave] = useState(() => {
    const first = !waved
    waved = true
    return first
  })

  const learned = KANJI.filter((k) => (store.cards[k.k]?.stage ?? 0) > 0)
  const due = KANJI.filter((k) => isDue(store.cards[k.k], now))
  const unlearned = KANJI.filter((k) => !store.cards[k.k]?.stage)
  const newCount = due.length >= NEW_BLOCK_AT ? 0 : Math.min(NEW_PER_SESSION, unlearned.length)
  const reviewCount = Math.min(MAX_REVIEWS, due.length)
  const total = newCount + reviewCount
  const nextNew = new Set(newCount ? unlearned.slice(0, newCount).map((k) => k.k) : [])
  const known = (c: string) => (store.cards[c]?.stage ?? 0) >= 3
  const words = useMemo(() => readableWords(known).length, [store]) // eslint-disable-line react-hooks/exhaustive-deps
  const solid = KANJI.filter((k) => (store.cards[k.k]?.stage ?? 0) >= 5).length
  const next = nextDueIn(store.cards, now)

  useKeys({ Enter: () => total && go('session') })

  const days = new Set(store.days)
  const strip = Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (29 - i))
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { iso, on: days.has(iso), isToday: iso === today() }
  })

  const first = learned.length === 0
  let i = 0

  return (
    <>
      <TopBar />
      <main className="wrap">
        <section className="hero">
          <div>
            <h1>
              {first ? (
                <>
                  Learn the 105 N5 kanji
                  <br />
                  <span className="muted">well enough to say them.</span>
                </>
              ) : (
                <>
                  {total ? 'Your study for today' : 'All caught up.'}
                </>
              )}
            </h1>
            <p>
              {first
                ? 'Five kanji at a time. Each one gets its shape, a story, the words it lives in, and a sentence you can say out loud. Then quick reviews, spaced out so you remember them for good.'
                : total
                  ? `${newCount ? `${newCount} new kanji` : 'No new kanji'}${reviewCount ? ` and ${reviewCount} review${reviewCount > 1 ? 's' : ''}` : ''}. About ${Math.max(2, Math.round(newCount * 2.5 + reviewCount * 0.4))} minutes.`
                  : next
                    ? `Your next review is in ${humanizeMs(next)}. Practise speaking in the meantime.`
                    : 'Every kanji is learned. Keep them fresh with speaking practice.'}
            </p>
          </div>
          <div className="today">
            {total ? (
              <button className="btn btn-primary btn-lg" onClick={() => go('session')}>
                {first ? 'Start the first lesson' : 'Begin'}
                <Kbd>↵</Kbd>
              </button>
            ) : (
              <button className="btn btn-ghost btn-lg" onClick={() => go('speak')}>
                Practise speaking
              </button>
            )}
            {!first && (
              <span className="today-line num">
                <b>{newCount}</b> new · <b>{reviewCount}</b> due
              </span>
            )}
          </div>
        </section>

        <section className="stats" aria-label="Progress">
          <div className="stat">
            <div className="label">Learned</div>
            <div className="stat-v">
              {learned.length}
              <small>/ {KANJI.length}</small>
            </div>
          </div>
          <div className="stat">
            <div className="label">Remembered</div>
            <div className="stat-v">{solid}</div>
          </div>
          <div className="stat">
            <div className="label">Words you can read</div>
            <div className="stat-v">{words}</div>
          </div>
          <div className="stat">
            <div className="label">Last 30 days</div>
            <div className="dots" aria-label={`${strip.filter((d) => d.on).length} study days`}>
              {strip.map((d) => (
                <i key={d.iso} className={'dot' + (d.on ? ' on' : d.isToday ? ' today' : '')} title={d.iso} />
              ))}
            </div>
          </div>
        </section>

        <div className="legend">
          <span><i style={{ background: 'transparent' }} />New</span>
          <span><i style={{ background: 'var(--surface-2)' }} />Seen</span>
          <span><i style={{ background: '#fff', borderColor: 'var(--ink-1)' }} />Known</span>
          <span><i style={{ background: 'var(--shu)', border: 0 }} />Remembered (2+ weeks)</span>
          <span><i style={{ background: 'var(--ink-1)', border: 0 }} />Mastered</span>
        </div>

        {LESSONS.map((l) => {
          const ks = byLesson(l.id)
          const done = ks.filter((k) => (store.cards[k.k]?.stage ?? 0) > 0).length
          return (
            <section className="lesson" key={l.id}>
              <div className="lesson-head">
                <h2>{l.title}</h2>
                <span className="jp" lang="ja">{l.jp}</span>
                <span className="count num">
                  {done} / {ks.length}
                </span>
              </div>
              <div className={'paper' + (wave ? ' wave' : '')}>
                {ks.map((k) => {
                  const c = store.cards[k.k]
                  const t = tierOf(c)
                  const idx = i++
                  return (
                    <a
                      key={k.k}
                      href={'#/kanji/' + k.k}
                      className="cell"
                      data-tier={t}
                      data-next={nextNew.has(k.k) || undefined}
                      lang="ja"
                      title={`${k.k} · ${k.keyword}`}
                      style={{ ['--i' as string]: Math.min(idx, 40) }}
                    >
                      <span>{k.k}</span>
                      {(t === 'solid' || t === 'mastered') && <i className="seal" aria-hidden>{k.k}</i>}
                    </a>
                  )
                })}
              </div>
            </section>
          )
        })}

        <footer className="footer">
          <span>Stroke order data from KanjiVG by Ulrich Apel, CC BY-SA 3.0.</span>
          <span>Progress is saved in this browser.</span>
        </footer>
      </main>
    </>
  )
}
