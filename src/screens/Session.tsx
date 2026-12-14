import { useEffect, useMemo, useRef, useState } from 'react'
import { BY_K, KANJI, readableWords } from '../data'
import type { Kanji, Vocab } from '../lib/types'
import { getStore, setStore } from '../lib/store'
import { grade, humanizeMs, isDue, learn, nextDueIn, today, type Grade } from '../lib/srs'
import { go } from '../lib/router'
import { useKeys } from '../lib/useKeys'
import { speak } from '../lib/speech'
import { norm, toKana } from '../lib/kana'
import { readingsOf, sayOf } from '../lib/words'
import { KanjiView, LEARN_STEPS } from '../components/KanjiView'
import type { StrokeHandle } from '../components/StrokeKanji'
import { AudioButton, Kbd } from '../components/common'
import { Ruby, rubyToKana } from '../components/Ruby'
import {
  MAX_REVIEWS,
  NEW_BLOCK_AT,
  NEW_PER_SESSION,
  clozeTarget,
  distractorKanji,
  distractorWords,
  mkItem,
  pickType,
  shuffle,
  vocabFor,
  type ExType,
  type Item,
} from './sessionPlan'

type Phase = 'learn' | 'quiz' | 'done'

function plan() {
  const s = getStore()
  const now = Date.now()
  const due = KANJI.filter((k) => isDue(s.cards[k.k], now))
    .sort((a, b) => s.cards[a.k].due - s.cards[b.k].due)
    .slice(0, MAX_REVIEWS)
  const fresh =
    due.length >= NEW_BLOCK_AT ? [] : KANJI.filter((k) => !s.cards[k.k]?.stage).slice(0, NEW_PER_SESSION)

  // New kanji: recognition first, then production later in the queue.
  const firstPass = fresh.map((k) => mkItem(k.k, 'meaning', true))
  const reviews = due.map((k) => mkItem(k.k, pickType(s.cards[k.k].stage, s.cards[k.k].lastType), false))
  const head = shuffle([...reviews, ...firstPass])
  const second = fresh.map((k) => mkItem(k.k, Math.random() < 0.7 ? 'produce' : 'listen', true))
  return { fresh, queue: [...head, ...second], reviewCount: due.length }
}

export default function Session() {
  const [initial] = useState(plan)
  const { fresh } = initial
  const [phase, setPhase] = useState<Phase>(fresh.length ? 'learn' : initial.queue.length ? 'quiz' : 'done')
  const [learnIdx, setLearnIdx] = useState(0)
  const [step, setStep] = useState(0)
  const [queue, setQueue] = useState<Item[]>(initial.queue)
  const queueLen = useRef(initial.queue.length) // mirrors queue length synchronously
  const [pos, setPos] = useState(0)
  const [stats, setStats] = useState({ right: 0, total: 0 })
  const missed = useRef(new Set<string>())
  const passes = useRef(new Map<string, number>()) // correct answers for new kanji
  const readableBefore = useRef(readableWords((c) => (getStore().cards[c]?.stage ?? 0) >= 3).map((w) => w.w))
  const strokeRef = useRef<StrokeHandle>(null)

  useEffect(() => {
    if (!fresh.length && !initial.queue.length) go('')
  }, [fresh.length, initial.queue.length])

  const markDay = () =>
    setStore((s) => (s.days.includes(today()) ? s : { ...s, days: [...s.days, today()].slice(-400) }))

  // ── learn phase ──
  const learning = fresh[learnIdx]
  const nextStep = () => {
    if (step < LEARN_STEPS - 1) return setStep(step + 1)
    if (learnIdx < fresh.length - 1) {
      setLearnIdx(learnIdx + 1)
      setStep(0)
      window.scrollTo({ top: 0 })
    } else {
      setPhase('quiz')
      window.scrollTo({ top: 0 })
    }
  }
  const prevStep = () => {
    if (step > 0) setStep(step - 1)
    else if (learnIdx > 0) {
      setLearnIdx(learnIdx - 1)
      setStep(LEARN_STEPS - 1)
    }
  }

  useKeys(
    phase === 'learn'
      ? {
          Space: nextStep,
          Enter: nextStep,
          ArrowRight: nextStep,
          ArrowLeft: prevStep,
          r: () => strokeRef.current?.play(),
          Escape: () => go(''),
        }
      : phase === 'done'
        ? { Enter: () => go(''), Escape: () => go('') }
        : {},
  )

  // ── quiz phase ──
  const item = queue[pos]

  const onAnswer = (ok: boolean, selfGrade?: Grade) => {
    const g: Grade = selfGrade ?? (ok ? 'good' : 'miss')
    markDay()
    setStats((s) => ({ right: s.right + (g === 'miss' ? 0 : 1), total: s.total + 1 }))
    const k = item.k
    const card = getStore().cards[k]

    if (item.isNew) {
      if (g === 'miss') {
        reinsert(k, true)
      } else {
        const n = (passes.current.get(k) ?? 0) + 1
        passes.current.set(k, n)
        const needed = 2
        if (n >= needed) setStore((s) => ({ ...s, cards: { ...s.cards, [k]: { ...learn(s.cards[k]), lastType: item.type } } }))
      }
      return
    }

    // review: the first answer decides the grade; re-asks are for practice only
    if (!item.retry && card) {
      setStore((s) => ({ ...s, cards: { ...s.cards, [k]: { ...grade(card, g), lastType: item.type } } }))
    }
    if (g === 'miss') {
      missed.current.add(k)
      reinsert(k, false)
    }
  }

  const reinsert = (k: string, isNew: boolean) => {
    const stage = getStore().cards[k]?.stage ?? 0
    const type = pickType(isNew ? 0 : stage, item.type)
    queueLen.current += 1
    setQueue((q) => {
      const at = Math.min(q.length, pos + 3 + Math.floor(Math.random() * 2))
      const copy = q.slice()
      copy.splice(at, 0, mkItem(k, type, isNew, true))
      return copy
    })
  }

  const advance = () => {
    if (pos + 1 >= queueLen.current) setPhase('done')
    else setPos(pos + 1)
  }

  const progress =
    phase === 'learn'
      ? ((learnIdx + step / LEARN_STEPS) / Math.max(1, fresh.length)) * 0.35
      : phase === 'quiz'
        ? (fresh.length ? 0.35 : 0) + (pos / Math.max(1, queue.length)) * (fresh.length ? 0.65 : 1)
        : 1

  return (
    <div className="session">
      <div className="progress" aria-hidden>
        <i style={{ transform: `scaleX(${progress})` }} />
      </div>
      <div className="wrap session-top">
        <button className="btn btn-quiet" onClick={() => go('')} aria-label="Exit session">
          ✕ <span className="muted">Exit</span>
        </button>
        <span className="muted num" style={{ fontSize: 13 }}>
          {phase === 'learn' && `New kanji ${learnIdx + 1} of ${fresh.length}`}
          {phase === 'quiz' && `${pos + 1} / ${queue.length}`}
        </span>
      </div>

      {phase === 'learn' && learning && (
        <main className="wrap">
          <KanjiView key={learning.k} k={learning} mode="learn" step={step} strokeRef={strokeRef} />
          <div className="learn-foot" style={{ paddingBottom: 64 }}>
            <button className="btn btn-quiet" onClick={prevStep} disabled={learnIdx === 0 && step === 0}>
              Back
            </button>
            <button className="btn btn-primary btn-lg" onClick={nextStep}>
              {step < LEARN_STEPS - 1
                ? ['Reveal its story', 'Show the keyword', 'Hear it in a word', 'Say it in a sentence'][step]
                : learnIdx < fresh.length - 1
                  ? 'Next kanji'
                  : 'Practise these'}
              <Kbd>Space</Kbd>
            </button>
          </div>
        </main>
      )}

      {phase === 'quiz' && item && (
        <main className="wrap session-main">
          <Exercise key={item.id} item={item} onAnswer={onAnswer} onNext={advance} />
        </main>
      )}

      {phase === 'done' && (
        <main className="wrap session-main">
          <Summary fresh={fresh} stats={stats} reviewed={initial.reviewCount} missed={missed.current} before={readableBefore.current} />
        </main>
      )}
    </div>
  )
}

/* ─────────────────────────── exercises ─────────────────────────── */

type ExProps = { item: Item; onAnswer: (ok: boolean, g?: Grade) => void; onNext: () => void }

function Exercise(props: ExProps) {
  const k = BY_K.get(props.item.k)!
  const stage = getStore().cards[k.k]?.stage ?? 0
  // fall back gracefully if a type can't be built for this kanji
  let type: ExType = props.item.type
  const cloze = useMemo(() => (type === 'cloze' ? clozeTarget(k) : null), []) // eslint-disable-line react-hooks/exhaustive-deps
  if (type === 'cloze' && !cloze) type = 'produce'

  switch (type) {
    case 'meaning':
      return <MeaningEx {...props} k={k} />
    case 'produce':
      return <ProduceEx {...props} k={k} />
    case 'listen':
      return <ListenEx {...props} k={k} stage={stage} />
    case 'read':
      return <ReadEx {...props} k={k} stage={stage} />
    case 'speak':
      return <SpeakEx {...props} k={k} />
    case 'cloze':
      return <ClozeEx {...props} k={k} target={cloze!} />
  }
}

type Opt = { id: string; label: string }

/** Shared multiple-choice frame. Keys 1–n answer instantly; Enter continues. */
function Choice({
  kind,
  prompt,
  options,
  correct,
  variant,
  onAnswer,
  onNext,
  feedback,
  extraKeys,
  onAnswered,
}: {
  kind: string
  prompt: React.ReactNode
  options: Opt[]
  correct: string
  variant?: 'jp' | 'k'
  onAnswer: ExProps['onAnswer']
  onNext: () => void
  feedback: React.ReactNode
  extraKeys?: Record<string, () => void>
  onAnswered?: () => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const pick = (id: string) => {
    if (picked) return
    setPicked(id)
    onAnswer(id === correct)
    onAnswered?.()
  }
  const keys: Record<string, () => void> = { ...extraKeys, Escape: () => go('') }
  options.forEach((o, i) => (keys[String(i + 1)] = () => pick(o.id)))
  if (picked) {
    keys.Enter = onNext
    keys.Space = onNext
  }
  useKeys(keys)

  const state = (id: string) =>
    !picked ? undefined : id === correct ? 'right' : id === picked ? 'wrong' : 'dim'

  return (
    <div className="card">
      <div className="card-kind">{kind}</div>
      {prompt}
      <div className={'choices' + (options.length > 4 ? ' six' : '')}>
        {options.map((o, i) => (
          <button
            key={o.id}
            className={'choice' + (variant === 'jp' ? ' jp-choice' : variant === 'k' ? ' k-choice' : '')}
            data-state={state(o.id)}
            disabled={!!picked}
            onClick={() => pick(o.id)}
            lang={variant ? 'ja' : undefined}
          >
            <span className="key">
              <Kbd>{i + 1}</Kbd>
            </span>
            {o.label}
          </button>
        ))}
      </div>
      {picked && (
        <>
          {feedback}
          <button className="btn btn-primary" onClick={onNext}>
            Continue <Kbd>↵</Kbd>
          </button>
        </>
      )}
    </div>
  )
}

function Feedback({ k, word }: { k: Kanji; word?: Vocab }) {
  const v = word ?? k.vocab[0]
  return (
    <div className="feedback">
      <div className="feedback-row">
        <a className="big" href={'#/kanji/' + k.k} lang="ja" style={{ textDecoration: 'none' }} target="_blank" rel="noreferrer">
          {k.k}
        </a>
        <div className="feedback-meta">
          <div className="kw">{k.keyword}</div>
          {v && (
            <div className="muted" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className="jp" lang="ja" style={{ color: 'var(--ink-1)', fontSize: 17 }}>
                {v.w}
              </span>
              <span className="jp" lang="ja">
                {v.r}
              </span>
              <span>· {v.m}</span>
              <AudioButton text={sayOf(v)} size={28} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MeaningEx({ k, onAnswer, onNext }: ExProps & { k: Kanji }) {
  const options = useMemo(
    () => shuffle([k, ...distractorKanji(k, 3)]).map((o) => ({ id: o.k, label: o.keyword })),
    [k],
  )
  return (
    <Choice
      kind="What does this mean?"
      prompt={
        <div className="prompt-kanji" lang="ja">
          {k.k}
        </div>
      }
      options={options}
      correct={k.k}
      onAnswer={onAnswer}
      onNext={onNext}
      onAnswered={() => k.vocab[0] && speak(sayOf(k.vocab[0]))}
      feedback={<Feedback k={k} />}
    />
  )
}

function ProduceEx({ k, onAnswer, onNext }: ExProps & { k: Kanji }) {
  const options = useMemo(
    () => shuffle([k, ...distractorKanji(k, 5)]).map((o) => ({ id: o.k, label: o.k })),
    [k],
  )
  return (
    <Choice
      kind="Which kanji is it?"
      prompt={
        <div>
          <div className="prompt-en">{k.keyword}</div>
          {k.meanings.length > 1 && (
            <div className="hint" style={{ marginTop: 8 }}>
              {k.meanings.filter((m) => m !== k.keyword).join(' · ')}
            </div>
          )}
        </div>
      }
      options={options}
      correct={k.k}
      variant="k"
      onAnswer={onAnswer}
      onNext={onNext}
      onAnswered={() => k.vocab[0] && speak(sayOf(k.vocab[0]))}
      feedback={<Feedback k={k} />}
    />
  )
}

function ListenEx({ k, stage, onAnswer, onNext }: ExProps & { k: Kanji; stage: number }) {
  const v = useMemo(() => vocabFor(k, stage), [k, stage])
  const options = useMemo(
    () => shuffle([v.w, ...distractorWords(k, v.w, 3)]).map((w) => ({ id: w, label: w })),
    [k, v],
  )
  const play = () => speak(sayOf(v))
  useEffect(() => {
    const t = window.setTimeout(play, 250)
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Choice
      kind="Listen. Which word was it?"
      prompt={
        <div style={{ display: 'grid', placeItems: 'center', gap: 10, padding: '24px 0' }}>
          <button className="audio" style={{ width: 88, height: 88 }} onClick={play} aria-label="Play again">
            <svg viewBox="0 0 16 16" fill="currentColor" style={{ width: 30, height: 30 }} aria-hidden>
              <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
              <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M12.3 3.6a6 6 0 0 1 0 8.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
          <span className="hint">
            <Kbd>R</Kbd> to replay
          </span>
        </div>
      }
      options={options}
      correct={v.w}
      variant="jp"
      extraKeys={{ r: play }}
      onAnswer={onAnswer}
      onNext={onNext}
      feedback={<Feedback k={k} word={v} />}
    />
  )
}

function ReadEx({ k, stage, onAnswer, onNext }: ExProps & { k: Kanji; stage: number }) {
  const v = useMemo(() => vocabFor(k, stage), [k, stage])
  const [value, setValue] = useState('')
  const [result, setResult] = useState<null | 'right' | 'wrong'>(null)
  const [shake, setShake] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const accepted = readingsOf(v).map(norm)

  const submit = () => {
    const a = norm(value)
    if (!a) {
      setShake((n) => n + 1)
      return
    }
    const ok = accepted.includes(a)
    if (!ok && !shake) {
      // a valid reading of the kanji, but not for this word: let them try once more
      const kanjiReadings = [...k.on, ...k.kun].map((r) => norm(r.replace(/\..*/, '')))
      if (kanjiReadings.some((r) => r && a.includes(r))) {
        setShake(1)
        return
      }
    }
    setResult(ok ? 'right' : 'wrong')
    speak(sayOf(v))
  }
  const finish = () => {
    onAnswer(result === 'right')
    onNext()
  }

  useKeys({ Enter: () => (result ? finish() : submit()), Escape: () => go('') }, ['Enter', 'Escape'])
  useEffect(() => input.current?.focus(), [])

  return (
    <div className="card">
      <div className="card-kind">Read this word</div>
      <div className="prompt-word" lang="ja">
        {v.w}
      </div>
      <div className="hint">{result ? v.m : 'Type the reading in romaji or kana'}</div>
      <input
        key={shake}
        ref={input}
        className={'answer-input' + (shake ? ' shake' : '')}
        data-state={result ?? undefined}
        value={value}
        readOnly={!!result}
        placeholder="よみかた"
        lang="ja"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(e) => setValue(toKana(e.target.value))}
        aria-label="Reading"
      />
      {shake > 0 && !result && <div className="hint">That's a reading of {k.k}, but not in this word. Try again.</div>}
      {result && (
        <>
          {result === 'wrong' && (
            <div className="jp" lang="ja" style={{ fontSize: 28 }}>
              {v.r}
            </div>
          )}
          <Feedback k={k} word={v} />
          <div className="actions">
            {result === 'wrong' && (
              <button className="btn btn-quiet" onClick={() => setResult('right')}>
                I made a typo
              </button>
            )}
            <button className="btn btn-primary" onClick={finish}>
              Continue <Kbd>↵</Kbd>
            </button>
          </div>
        </>
      )}
      {!result && (
        <button className="btn btn-primary" onClick={submit}>
          Check <Kbd>↵</Kbd>
        </button>
      )}
    </div>
  )
}

function SpeakEx({ k, onAnswer, onNext }: ExProps & { k: Kanji }) {
  const s = useMemo(() => k.sentences[Math.floor(Math.random() * k.sentences.length)], [k])
  const [revealed, setRevealed] = useState(false)
  const [graded, setGraded] = useState(false)
  const kana = rubyToKana(s.jp)
  const reveal = () => {
    if (revealed) return
    setRevealed(true)
    speak(kana)
  }
  const gradeIt = (g: Grade) => {
    if (!revealed || graded) return
    setGraded(true)
    onAnswer(g !== 'miss', g)
    onNext()
  }
  useKeys({
    Space: reveal,
    Enter: () => (revealed ? gradeIt('good') : reveal()),
    '1': () => gradeIt('good'),
    '2': () => gradeIt('shaky'),
    '3': () => gradeIt('miss'),
    s: () => revealed && speak(kana, 0.65),
    r: () => revealed && speak(kana),
    Escape: () => go(''),
  })
  return (
    <div className="card">
      <div className="card-kind">Read it out loud</div>
      <div className="prompt-sentence" lang="ja">
        <Ruby src={s.jp} hide={!revealed} mark={k.k} />
      </div>
      <div className="hint" style={{ minHeight: 24 }}>
        {revealed ? s.en : 'Say the whole sentence, then check yourself.'}
      </div>
      {!revealed ? (
        <button className="btn btn-primary btn-lg" onClick={reveal}>
          Reveal and listen <Kbd>Space</Kbd>
        </button>
      ) : (
        <>
          <div className="actions">
            <button className="btn btn-quiet" onClick={() => speak(kana)}>
              Again <Kbd>R</Kbd>
            </button>
            <button className="btn btn-quiet" onClick={() => speak(kana, 0.65)}>
              Slowly, to shadow <Kbd>S</Kbd>
            </button>
          </div>
          <div className="grade-row">
            <button className="btn btn-primary" onClick={() => gradeIt('good')}>
              Got it <Kbd>1</Kbd>
            </button>
            <button className="btn btn-ghost" onClick={() => gradeIt('shaky')}>
              Shaky <Kbd>2</Kbd>
            </button>
            <button className="btn btn-ghost" onClick={() => gradeIt('miss')}>
              Missed <Kbd>3</Kbd>
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function ClozeEx({
  k,
  target,
  onAnswer,
  onNext,
}: ExProps & { k: Kanji; target: NonNullable<ReturnType<typeof clozeTarget>> }) {
  const word = target.segs[target.idx].t
  // A single-kanji blank (e.g. [一|ひと]つ) needs single-kanji options, or "二つ" would read 二つつ.
  const options = useMemo(() => {
    const others =
      word.length === 1 ? distractorKanji(k, 3).map((o) => o.k) : distractorWords(k, word, 3)
    return shuffle([word, ...others]).map((w) => ({ id: w, label: w }))
  }, [k, word])
  const [done, setDone] = useState(false)
  return (
    <Choice
      kind="Fill the gap"
      prompt={
        <div>
          <div className="prompt-sentence" lang="ja">
            {target.segs.map((s, i) =>
              i === target.idx ? (
                <span key={i} className={'blank' + (done ? ' filled' : '')}>
                  {s.t}
                </span>
              ) : s.r ? (
                <ruby key={i}>
                  {s.t}
                  <rt>{s.r}</rt>
                </ruby>
              ) : (
                <span key={i}>{s.t}</span>
              ),
            )}
          </div>
          <div className="hint">{target.sentence.en}</div>
        </div>
      }
      options={options}
      correct={word}
      variant="jp"
      onAnswer={onAnswer}
      onAnswered={() => {
        setDone(true)
        speak(rubyToKana(target.sentence.jp))
      }}
      onNext={onNext}
      feedback={<Feedback k={k} word={k.vocab.find((v) => v.w === word)} />}
    />
  )
}

/* ─────────────────────────── summary ─────────────────────────── */

function Summary({
  fresh,
  stats,
  reviewed,
  missed,
  before,
}: {
  fresh: Kanji[]
  stats: { right: number; total: number }
  reviewed: number
  missed: Set<string>
  before: string[]
}) {
  const s = getStore()
  const now = readableWords((c) => (s.cards[c]?.stage ?? 0) >= 3)
  const newWords = now.filter((w) => !before.includes(w.w)).slice(0, 12)
  const next = nextDueIn(s.cards)
  const tomorrow = Object.values(s.cards).filter((c) => c.stage > 0 && c.due < Date.now() + 36 * 3600_000).length
  const pct = stats.total ? Math.round((stats.right / stats.total) * 100) : 100
  const learnedNow = fresh.filter((k) => (s.cards[k.k]?.stage ?? 0) > 0)
  const sealChar = learnedNow[0]?.k ?? '良'

  return (
    <div className="summary">
      <div className="big-seal" lang="ja" aria-hidden>
        {sealChar}
      </div>
      <h1>Done for now.</h1>
      <p className="summary-line">
        {learnedNow.length > 0 && `${learnedNow.length} new · `}
        {reviewed} reviewed · {pct}% right
        {next != null && ` · next review in ${humanizeMs(next)}`}
        {tomorrow > 0 && ` · ${tomorrow} due within a day`}
      </p>
      {learnedNow.length > 0 && (
        <div>
          <div className="label section-title">Learned today</div>
          <div className="chips">
            {learnedNow.map((k) => (
              <a key={k.k} className="chip" href={'#/kanji/' + k.k} lang="ja" style={{ textDecoration: 'none' }}>
                <span className="mincho" style={{ fontSize: 18 }}>
                  {k.k}
                </span>{' '}
                <span className="muted" style={{ fontSize: 13, fontFamily: 'var(--f-ui)' }}>
                  {k.keyword}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
      {newWords.length > 0 && (
        <div>
          <div className="label section-title">Now you can read</div>
          <div className="chips">
            {newWords.map((w) => (
              <span key={w.w} className="chip" lang="ja" title={`${w.r} · ${w.m}`}>
                {w.w}
              </span>
            ))}
          </div>
        </div>
      )}
      {missed.size > 0 && (
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>
          Worth another look:{' '}
          {[...missed].map((c) => (
            <a key={c} href={'#/kanji/' + c} className="mincho" style={{ fontSize: 18, marginRight: 8, color: 'var(--ink-1)' }}>
              {c}
            </a>
          ))}
        </p>
      )}
      <div className="actions">
        <button className="btn btn-primary btn-lg" onClick={() => go('')}>
          Back to overview <Kbd>↵</Kbd>
        </button>
        <button className="btn btn-ghost btn-lg" onClick={() => go('speak')}>
          Practise speaking
        </button>
      </div>
    </div>
  )
}
