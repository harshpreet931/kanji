import { useRef } from 'react'
import { BY_K, INDEX, KANJI, LESSONS } from '../data'
import { useStore, setStore } from '../lib/store'
import { humanizeMs, tierOf } from '../lib/srs'
import { go } from '../lib/router'
import { useKeys } from '../lib/useKeys'
import { KanjiView } from '../components/KanjiView'
import { TopBar } from '../components/common'
import type { StrokeHandle } from '../components/StrokeKanji'

export default function Detail({ k: c }: { k?: string }) {
  const store = useStore()
  const k = c ? BY_K.get(c) : undefined
  const ref = useRef<StrokeHandle>(null)
  const i = k ? INDEX.get(k.k)! : 0
  const prev = KANJI[i - 1]
  const next = KANJI[i + 1]
  useKeys({
    ArrowLeft: () => prev && go('kanji/' + prev.k),
    ArrowRight: () => next && go('kanji/' + next.k),
    r: () => ref.current?.play(),
    Escape: () => history.back(),
  })
  if (!k) {
    return (
      <>
        <TopBar />
        <main className="wrap empty">That kanji isn't in the N5 set.</main>
      </>
    )
  }
  const card = store.cards[k.k]
  const lesson = LESSONS.find((l) => l.id === k.group)
  const tier = tierOf(card)
  const dueIn = card?.stage ? card.due - Date.now() : null

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="crumb">
          <a href="#/library">Library</a> <span className="reading-sep">/</span> {lesson?.title}{' '}
          <span className="reading-sep">/</span>{' '}
          <span className="num">
            {i + 1} of {KANJI.length}
          </span>
          <span className="reading-sep">·</span>
          <span>{tier === 'new' ? 'Not learned yet' : tier[0].toUpperCase() + tier.slice(1).replace('Solid', 'Remembered')}</span>
          {dueIn != null && <span> · {dueIn <= 0 ? 'review due now' : `next review in ${humanizeMs(dueIn)}`}</span>}
          {card?.stage ? (
            <button
              className="btn btn-quiet"
              style={{ height: 24, padding: '0 8px', marginLeft: 8, fontSize: 12 }}
              onClick={() =>
                setStore((s) => ({ ...s, cards: { ...s.cards, [k.k]: { ...s.cards[k.k], due: Date.now() } } }))
              }
            >
              Review soon
            </button>
          ) : null}
        </div>
        <KanjiView key={k.k} k={k} mode="detail" strokeRef={ref} />
        <nav className="pager">
          {prev ? (
            <a href={'#/kanji/' + prev.k}>
              ← <span className="mincho" lang="ja">{prev.k}</span> {prev.keyword}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={'#/kanji/' + next.k}>
              {next.keyword} <span className="mincho" lang="ja">{next.k}</span> →
            </a>
          )}
        </nav>
      </main>
    </>
  )
}
