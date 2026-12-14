import { Fragment } from 'react'

// Parses "[今日|きょう]は[日曜日|にちようび]です。" into ruby markup.
const RE = /\[([^|\]]+)\|([^\]]+)\]/g

export function parseRuby(src: string) {
  const out: { t: string; r?: string }[] = []
  let last = 0
  for (const m of src.matchAll(RE)) {
    if (m.index! > last) out.push({ t: src.slice(last, m.index) })
    out.push({ t: m[1], r: m[2] })
    last = m.index! + m[0].length
  }
  if (last < src.length) out.push({ t: src.slice(last) })
  return out
}

/** Plain text for speech: use readings so TTS never misreads. */
export const rubyToKana = (src: string) => parseRuby(src).map((s) => s.r ?? s.t).join('')
export const rubyToText = (src: string) => parseRuby(src).map((s) => s.t).join('')

export function Ruby({ src, hide = false, mark }: { src: string; hide?: boolean; mark?: string }) {
  return (
    <span className={hide ? 'ruby ruby--hidden' : 'ruby'}>
      {parseRuby(src).map((s, i) =>
        s.r ? (
          <ruby key={i} className={mark && s.t.includes(mark) ? 'ruby-mark' : undefined}>
            {s.t}
            <rt>{s.r}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{s.t}</Fragment>
        ),
      )}
    </span>
  )
}
