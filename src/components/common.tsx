import { useState, type ReactNode } from 'react'
import { speak } from '../lib/speech'
import { useRoute } from '../lib/router'

export function AudioButton({ text, rate, label = 'Play audio', size }: { text: string; rate?: number; label?: string; size?: number }) {
  const [on, setOn] = useState(false)
  return (
    <button
      type="button"
      className={'audio' + (on ? ' is-on' : '')}
      aria-label={label}
      title={label}
      style={size ? { width: size, height: size } : undefined}
      onClick={(e) => {
        e.stopPropagation()
        speak(text, rate)
        setOn(true)
        window.setTimeout(() => setOn(false), Math.min(2400, 500 + text.length * 120))
      }}
    >
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
        <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M12.3 3.6a6 6 0 0 1 0 8.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </button>
  )
}

export function TopBar({ right }: { right?: ReactNode }) {
  const { name } = useRoute()
  const link = (to: string, label: string, match: string[]) => (
    <a href={'#/' + to} aria-current={match.includes(name) ? 'page' : undefined}>
      {label}
    </a>
  )
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <a href="#/" className="brand">
          <span className="brand-mark" lang="ja">
            漢
          </span>
          <span className="brand-name">Kanji N5</span>
        </a>
        <nav className="nav">
          {link('', 'Today', ['home'])}
          {link('library', 'Library', ['library', 'kanji'])}
          {link('speak', 'Speak', ['speak'])}
          {right}
        </nav>
      </div>
    </header>
  )
}

/** Renders the story text, bolding the CAPITALISED keyword. */
export function Story({ text }: { text: string }) {
  const parts = text.split(/(\b[A-Z][A-Z'-]{1,}(?:\s[A-Z][A-Z'-]+)*\b)/g)
  return (
    <p className="prose">
      {parts.map((p, i) => (i % 2 ? <b key={i}>{p.toLowerCase()}</b> : p))}
    </p>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd>{children}</kbd>
}
