import { useEffect, useRef } from 'react'

type Map = Record<string, (e: KeyboardEvent) => void>

/** Global keyboard shortcuts. Ignored while typing in an input unless `allowInInput`. */
export function useKeys(map: Map, allowInInput: string[] = []) {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      const key = e.key === ' ' ? 'Space' : e.key
      if (typing && !allowInInput.includes(key)) return
      const fn = ref.current[key]
      if (fn) {
        // let focused buttons/links handle their own Enter/Space activation
        const activatable =
          (t.tagName === 'BUTTON' && !(t as HTMLButtonElement).disabled) || t.tagName === 'A' || t.tagName === 'SUMMARY'
        if (!typing && (key === 'Enter' || key === 'Space') && activatable) return
        e.preventDefault()
        fn(e)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [allowInInput.join()]) // eslint-disable-line react-hooks/exhaustive-deps
}
