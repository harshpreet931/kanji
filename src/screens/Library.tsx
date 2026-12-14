import { useMemo, useRef, useState } from 'react'
import { KANJI } from '../data'
import { useStore } from '../lib/store'
import { tierOf } from '../lib/srs'
import { TopBar, Kbd } from '../components/common'
import { useKeys } from '../lib/useKeys'
import { kataToHira, toKana } from '../lib/kana'

const FILTERS = ['all', 'new', 'learning', 'remembered'] as const

export default function Library() {
  const store = useStore()
  const [f, setF] = useState<(typeof FILTERS)[number]>('all')
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useKeys({ '/': () => input.current?.focus() })

  const list = useMemo(() => {
    const query = q.trim().toLowerCase()
    const kana = kataToHira(toKana(query, true))
    return KANJI.filter((k) => {
      const t = tierOf(store.cards[k.k])
      if (f === 'new' && t !== 'new') return false
      if (f === 'learning' && !(t === 'seen' || t === 'known')) return false
      if (f === 'remembered' && !(t === 'solid' || t === 'mastered')) return false
      if (!query) return true
      if (k.k === q.trim() || k.keyword.includes(query) || k.meanings.some((m) => m.toLowerCase().includes(query))) return true
      const rs = [...k.on, ...k.kun].map((r) => kataToHira(r.replace('.', '')))
      return rs.some((r) => r.startsWith(kana)) || k.vocab.some((v) => v.w.includes(q.trim()) || v.r.startsWith(kana))
    })
  }, [store, f, q])

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="lib-head">
          <h1>Library</h1>
          <input
            ref={input}
            className="search"
            placeholder="Search meaning, reading, kanji…  /"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && (setQ(''), e.currentTarget.blur())}
            aria-label="Search kanji"
          />
        </div>
        <div className="filters" style={{ marginBottom: 16 }}>
          {FILTERS.map((x) => (
            <button key={x} aria-pressed={f === x} onClick={() => setF(x)} style={{ textTransform: 'capitalize' }}>
              {x}
            </button>
          ))}
          <span className="muted num" style={{ marginLeft: 'auto', fontSize: 13 }}>
            {list.length} kanji
          </span>
        </div>
        <div className="rows">
          {list.map((k) => (
            <a key={k.k} className="row" href={'#/kanji/' + k.k}>
              <span className="mincho" lang="ja">
                {k.k}
              </span>
              <span className="kw">{k.keyword}</span>
              <span className="jp" lang="ja">
                {k.kun.map((r) => r.replace('.', '')).join('、') || '—'}
              </span>
              <span className="jp hide-sm" lang="ja">
                {k.on.join('、') || '—'}
              </span>
              <span className="tier hide-sm">{tierOf(store.cards[k.k]).replace('solid', 'remembered')}</span>
            </a>
          ))}
          {!list.length && (
            <div className="empty">
              Nothing matches “{q}”. <Kbd>Esc</Kbd> to clear.
            </div>
          )}
        </div>
        <div style={{ height: 96 }} />
      </main>
    </>
  )
}
