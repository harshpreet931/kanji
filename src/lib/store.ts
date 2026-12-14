import { useSyncExternalStore } from 'react'
import { load, save, type Store } from './srs'

let state: Store = load()
const subs = new Set<() => void>()

export function getStore() {
  return state
}

export function setStore(fn: (s: Store) => Store) {
  state = fn(state)
  save(state)
  subs.forEach((f) => f())
}

export function useStore() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => state,
  )
}

export function resetStore() {
  setStore(() => ({ cards: {}, days: [], seen: {} }))
}
