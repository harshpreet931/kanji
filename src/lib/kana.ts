// Minimal romaji → hiragana converter for typed answers (IME-free).
const T: Record<string, string> = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', shi: 'し', si: 'し', su: 'す', se: 'せ', so: 'そ', za: 'ざ', ji: 'じ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', chi: 'ち', ti: 'ち', tsu: 'つ', tu: 'つ', te: 'て', to: 'と', da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ', ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も', ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を', nn: 'ん', "n'": 'ん',
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ', hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  mya: 'みゃ', myu: 'みゅ', myo: 'みょ', rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  '-': 'ー',
}

export function toKana(input: string, final = false): string {
  const s = input.toLowerCase()
  let out = ''
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (!/[a-z'-]/.test(c)) { out += c; i++; continue }
    // small tsu for doubled consonants (not n)
    if (c === s[i + 1] && /[bcdfghjkmprstwyz]/.test(c)) { out += 'っ'; i++; continue }
    let hit = false
    for (const len of [3, 2, 1]) {
      const chunk = s.slice(i, i + len)
      if (T[chunk]) { out += T[chunk]; i += len; hit = true; break }
    }
    if (hit) continue
    // lone n before consonant (or at end when finalizing) → ん
    if (c === 'n' && ((s[i + 1] && !/[aiueoy]/.test(s[i + 1])) || (final && i === s.length - 1))) {
      out += 'ん'; i++; continue
    }
    out += c; i++
  }
  return out
}

const KATA_START = 0x30a1, KATA_END = 0x30f6
export const kataToHira = (s: string) =>
  s.replace(/[ァ-ヶ]/g, (ch) => {
    const cp = ch.charCodeAt(0)
    return cp >= KATA_START && cp <= KATA_END ? String.fromCharCode(cp - 0x60) : ch
  })

/** Normalize an answer for comparison. */
export const norm = (s: string) => kataToHira(toKana(s.trim(), true)).replace(/[\s.・。]/g, '')
