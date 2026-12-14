import { useSyncExternalStore } from 'react'

const sub = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export function useRoute() {
  const hash = useSyncExternalStore(sub, () => window.location.hash)
  const parts = decodeURIComponent(hash.replace(/^#\/?/, '')).split('/').filter(Boolean)
  return { name: parts[0] ?? 'home', arg: parts[1] }
}

export function go(path: string) {
  window.location.hash = '/' + path
}
