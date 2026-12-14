// Browser text-to-speech in Japanese. Picks the best ja-JP voice available.
let cached: SpeechSynthesisVoice | null | undefined

function pickVoice(): SpeechSynthesisVoice | null {
  if (cached !== undefined && cached !== null) return cached
  const voices = window.speechSynthesis?.getVoices() ?? []
  const ja = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'))
  const rank = (v: SpeechSynthesisVoice) =>
    (/(premium|enhanced|natural|neural)/i.test(v.name) ? 4 : 0) +
    (/(kyoko|o-ren|otoya|google)/i.test(v.name) ? 2 : 0) +
    (v.localService ? 1 : 0)
  ja.sort((a, b) => rank(b) - rank(a))
  cached = ja[0] ?? null
  return cached
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cached = undefined
    pickVoice()
  }
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, rate = 0.9) {
  if (!canSpeak()) return
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  u.rate = rate
  const v = pickVoice()
  if (v) u.voice = v
  synth.speak(u)
}
