import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import strokes from '../data/strokes.json'

type StrokeData = { paths: string[]; labels: number[][] }
const DATA = strokes as Record<string, StrokeData>

export type StrokeHandle = { play: () => void }

/**
 * Draws a kanji from KanjiVG stroke paths. `play()` animates the strokes in
 * order, like a brush. Paths use pathLength=1 so dash math is length-independent.
 */
export function StrokeKanji({
  k,
  size = 240,
  autoplay = false,
  numbers = false,
  grid = true,
  ref,
}: {
  k: string
  size?: number
  autoplay?: boolean
  numbers?: boolean
  grid?: boolean
  ref?: Ref<StrokeHandle>
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [playing, setPlaying] = useState(false)
  const data = DATA[k]

  const play = () => {
    const svg = svgRef.current
    if (!svg) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('.stroke-ink'))
    paths.forEach((p) => p.getAnimations().forEach((a) => a.cancel()))
    setPlaying(true)
    let t = 120
    paths.forEach((p, i) => {
      // longer strokes take a little longer; brush has a short lift between strokes
      const len = p.getTotalLength()
      const dur = reduce ? 0 : Math.min(620, 220 + len * 5.2)
      p.animate(
        // hidden until its turn: round caps would otherwise leave a dot at each stroke start
        [
          { strokeDashoffset: 1, opacity: 0 },
          { strokeDashoffset: 0.97, opacity: 1, offset: 0.04 },
          { strokeDashoffset: 0, opacity: 1 },
        ],
        { duration: dur, delay: reduce ? 0 : t, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'backwards' },
      )
      t += dur + 90
      if (i === paths.length - 1) window.setTimeout(() => setPlaying(false), reduce ? 0 : t)
    })
  }

  useImperativeHandle(ref, () => ({ play }))

  useEffect(() => {
    if (autoplay) play()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, autoplay])

  if (!data) {
    return (
      <div className="stroke-fallback" style={{ width: size, height: size, fontSize: size * 0.78 }}>
        {k}
      </div>
    )
  }

  return (
    <svg
      ref={svgRef}
      className={'stroke-kanji' + (playing ? ' is-playing' : '')}
      viewBox="0 0 109 109"
      width={size}
      height={size}
      role="img"
      aria-label={k}
    >
      {grid && (
        <g className="stroke-grid" aria-hidden>
          <rect x="0.5" y="0.5" width="108" height="108" />
          <line x1="54.5" y1="0" x2="54.5" y2="109" />
          <line x1="0" y1="54.5" x2="109" y2="54.5" />
        </g>
      )}
      <g className="stroke-ghost">
        {data.paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g className="stroke-ink-g">
        {data.paths.map((d, i) => (
          <path key={i} d={d} className="stroke-ink" pathLength={1} />
        ))}
      </g>
      {numbers && (
        <g className="stroke-num" aria-hidden>
          {data.labels.map(([x, y], i) => (
            <text key={i} x={x} y={y}>
              {i + 1}
            </text>
          ))}
        </g>
      )}
    </svg>
  )
}
