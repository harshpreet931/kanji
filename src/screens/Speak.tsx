import { useMemo, useState } from 'react'
import { KANJI } from '../data'
import { useStore } from '../lib/store'
import { speak } from '../lib/speech'
import { useKeys } from '../lib/useKeys'
import { TopBar, Kbd } from '../components/common'
import { Ruby, rubyToKana } from '../components/Ruby'
import { shuffle } from './sessionPlan'

/** Shadowing drill: read a sentence aloud, reveal, listen, repeat along slowly. */
export default function Speak() {
  const store = useStore()
  const learned = KANJI.filter((k) => (store.cards[k.k]?.stage ?? 0) > 0)
  const [scope, setScope] = useState<'learned' | 'all'>(learned.length >= 3 ? 'learned' : 'all')
  const pool = useMemo(() => {
    const src = scope === 'learned' && learned.length ? learned : KANJI
    const seen = new Set<string>()
    return shuffle(src.flatMap((k) => k.sentences.map((s) => ({ ...s, k: k.k })))).filter((s) =>
      seen.has(s.jp) ? false : (seen.add(s.jp), true),
    )
  }, [scope, learned.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const s = pool[i % pool.length]
  const kana = s ? rubyToKana(s.jp) : ''

  const reveal = () => {
    setRevealed(true)
    speak(kana)
  }
  const move = (d: number) => {
    setI((x) => (x + d + pool.length) % pool.length)
    setRevealed(false)
  }
  useKeys({
    Space: () => (revealed ? move(1) : reveal()),
    Enter: () => (revealed ? move(1) : reveal()),
    ArrowRight: () => move(1),
    ArrowLeft: () => move(-1),
    r: () => speak(kana),
    s: () => speak(kana, 0.65),
  })

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="speak">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <h1 className="page-title">Speak</h1>
            <p className="prose" style={{ fontSize: 15, maxWidth: 460 }}>
              Read the sentence out loud first. Then reveal it, listen, and say it again along with the voice. Saying it out loud is what makes a word yours.
            </p>
            <div className="toggle" role="group" aria-label="Sentence pool">
              <button aria-pressed={scope === 'learned'} onClick={() => (setScope('learned'), setI(0), setRevealed(false))} disabled={!learned.length}>
                Kanji I've learned
              </button>
              <button aria-pressed={scope === 'all'} onClick={() => (setScope('all'), setI(0), setRevealed(false))}>
                All N5
              </button>
            </div>
          </div>
          {s && (
            <>
              <div className="prompt-sentence" lang="ja" key={s.jp}>
                <Ruby src={s.jp} hide={!revealed} mark={s.k} />
              </div>
              <div className="speak-en">{revealed ? s.en : ''}</div>
              <div className="actions">
                {!revealed ? (
                  <button className="btn btn-primary btn-lg" onClick={reveal}>
                    Reveal and listen <Kbd>Space</Kbd>
                  </button>
                ) : (
                  <>
                    <button className="btn btn-ghost" onClick={() => speak(kana)}>
                      Again <Kbd>R</Kbd>
                    </button>
                    <button className="btn btn-ghost" onClick={() => speak(kana, 0.65)}>
                      Slowly <Kbd>S</Kbd>
                    </button>
                    <button className="btn btn-primary" onClick={() => move(1)}>
                      Next sentence <Kbd>Space</Kbd>
                    </button>
                  </>
                )}
              </div>
              <div className="speak-count num">
                <button className="btn btn-quiet" onClick={() => move(-1)} aria-label="Previous">
                  ←
                </button>
                {(i % pool.length) + 1} / {pool.length}
                <button className="btn btn-quiet" onClick={() => move(1)} aria-label="Next">
                  →
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  )
}
