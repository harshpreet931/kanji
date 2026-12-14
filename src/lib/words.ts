import type { Vocab } from './types'
/** Some readings list alternatives, e.g. "なに / なん". */
export const readingsOf = (v: Vocab) => v.r.split(/\s*[/／]\s*/).filter(Boolean)
export const sayOf = (v: Vocab) => readingsOf(v)[0]
