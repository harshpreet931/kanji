import { useEffect, useRef, type ReactNode } from 'react'
import type { Kanji } from '../lib/types'
import { BY_K } from '../data'
import { StrokeKanji, type StrokeHandle } from './StrokeKanji'
import { AudioButton, Story, Kbd } from './common'
import { Ruby, rubyToKana } from './Ruby'
import { speak } from '../lib/speech'
import { sayOf } from '../lib/words'

/**
 * The full picture of one kanji. In `learn` mode, information is revealed step by
 * step (shape → parts → keyword+story → anchor word → sentence) for better encoding.
 * In `detail` mode everything is shown at once.
 */
export const LEARN_STEPS = 5

export function KanjiView({
  k,
  mode,
  step = LEARN_STEPS,
  strokeRef,
}: {
  k: Kanji
  mode: 'learn' | 'detail'
  step?: number
  strokeRef?: React.RefObject<StrokeHandle | null>
}) {
  const localRef = useRef<StrokeHandle>(null)
  const ref = strokeRef ?? localRef
  const anchor = k.vocab[0]

  // autoplay the anchor word when it is revealed during learning
  useEffect(() => {
    if (mode === 'learn' && step === 3 && anchor) speak(sayOf(anchor))
  }, [mode, step, anchor])

  const show = (n: number) => mode === 'detail' || step >= n

  const keyword = (
    <section className="step" key="kw">
      <div className="label">Keyword</div>
      <h1 className="keyword">{k.keyword}</h1>
      {k.meanings.length > 1 && <div className="meanings">{k.meanings.join(' · ')}</div>}
      <div style={{ marginTop: 20 }}>
        <Story text={k.story} />
      </div>
    </section>
  )

  const origin = (
    <section className="step" key="origin">
      <div className="label section-title">Where it comes from</div>
      <p className="prose" style={{ fontSize: 15 }}>
        {k.origin}
      </p>
      {k.parts.length > 0 && (
        <div className="parts">
          {k.parts.map((p, i) => {
            const linked = BY_K.has(p.c) && p.c !== k.k
            const inner = (
              <>
                <span className="mincho" lang="ja">
                  {p.c}
                </span>
                {p.n}
              </>
            )
            return linked ? (
              <a key={i} className="part" href={'#/kanji/' + p.c}>
                {inner}
              </a>
            ) : (
              <span key={i} className="part">
                {inner}
              </span>
            )
          })}
        </div>
      )}
    </section>
  )

  const anchorWord = anchor && (
    <section className="step" key="anchor">
      <div className="label section-title">{mode === 'learn' ? 'Your first word' : 'Readings'}</div>
      {mode === 'detail' && <ReadingTable k={k} />}
      {mode === 'learn' && (
        <div className="vocab">
          <VocabRow v={anchor} />
        </div>
      )}
      <div className="hook">
        <b>Sound hook.</b> {k.readingHook}
      </div>
    </section>
  )

  const vocab = (
    <section className="step" key="vocab">
      <div className="label section-title">Words</div>
      <div className="vocab">
        {k.vocab.map((v) => (
          <VocabRow key={v.w} v={v} />
        ))}
      </div>
      <p className="prose" style={{ fontSize: 14, marginTop: 14 }}>
        {k.readingTip}
      </p>
    </section>
  )

  const sentences = (all: boolean) => (
    <section className="step" key="sent">
      <div className="label section-title">{all ? 'Say it' : 'Say it out loud'}</div>
      <div>
        {(all ? k.sentences : k.sentences.slice(0, 1)).map((s) => (
          <div className="sentence" key={s.jp}>
            <AudioButton text={rubyToKana(s.jp)} label="Play sentence" />
            <div>
              <div className="jp-line" lang="ja">
                <Ruby src={s.jp} mark={k.k} />
              </div>
              <div className="en">{s.en}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )

  const looks = k.lookalikes.length > 0 && (
    <section className="step" key="look">
      <div className="label section-title">Don't confuse with</div>
      <div className="lookalikes">
        {k.lookalikes.map((c) => {
          const o = BY_K.get(c)
          return (
            <a className="look" href={'#/kanji/' + c} key={c}>
              <span className="mincho" lang="ja">
                {c}
              </span>
              <span>
                {o?.keyword}
                <small>{o?.strokes} strokes</small>
              </span>
            </a>
          )
        })}
      </div>
    </section>
  )

  let body: ReactNode
  if (mode === 'detail') {
    body = (
      <>
        {keyword}
        {origin}
        {anchorWord}
        {vocab}
        {sentences(true)}
        {looks}
      </>
    )
  } else {
    body = (
      <>
        {step === 0 && (
          <section className="step">
            <div className="label section-title">New kanji</div>
            <p className="guess">Look at the shape for a moment. What could it be a picture of?</p>
          </section>
        )}
        {show(1) && origin}
        {show(2) && keyword}
        {show(3) && anchorWord}
        {show(4) && sentences(false)}
        {show(4) && looks}
        {show(4) && (
          <details className="more step">
            <summary>All words, readings and the second sentence</summary>
            <div>
              <section>
                <div className="label section-title">Readings</div>
                <ReadingTable k={k} />
              </section>
              {vocab}
              {k.sentences.length > 1 && sentences(true)}
            </div>
          </details>
        )}
      </>
    )
  }

  return (
    <div className="learn">
      <div className="learn-visual">
        <div className="sheet">
          <StrokeKanji k={k.k} ref={ref} autoplay numbers={mode === 'detail' || step >= 1} size={360} />
        </div>
        <div className="visual-tools">
          <button className="btn btn-quiet" onClick={() => ref.current?.play()}>
            Replay strokes <Kbd>R</Kbd>
          </button>
          <span className="muted num" style={{ fontSize: 13 }}>
            {k.strokes} stroke{k.strokes > 1 ? 's' : ''}
          </span>
        </div>
      </div>
      <div className="learn-body">{body}</div>
    </div>
  )
}

export function VocabRow({ v }: { v: Kanji['vocab'][number] }) {
  return (
    <div className="vrow">
      <div>
        <div className="w" lang="ja">
          {v.w}
        </div>
        <div className="r" lang="ja">
          {v.r}
          {v.irr && <span className="irr">special</span>}
        </div>
      </div>
      <div className="m">{v.m}</div>
      <AudioButton text={sayOf(v)} label={`Play ${v.w}`} />
    </div>
  )
}

function ReadingTable({ k }: { k: Kanji }) {
  const list = (xs: string[]) =>
    xs.length ? (
      xs.map((r, i) => (
        <span key={r}>
          {i > 0 && <span className="reading-sep">/</span>}
          {r.replace('.', '')}
        </span>
      ))
    ) : (
      <span className="muted">—</span>
    )
  return (
    <div className="readings">
      <div className="muted" style={{ fontSize: 13 }}>
        Native
        <br />
        <span style={{ fontSize: 11 }}>kun'yomi</span>
      </div>
      <div className="jp" lang="ja">
        {list(k.kun)}
      </div>
      <div className="muted" style={{ fontSize: 13 }}>
        Chinese
        <br />
        <span style={{ fontSize: 11 }}>on'yomi</span>
      </div>
      <div className="jp" lang="ja">
        {list(k.on)}
      </div>
    </div>
  )
}
