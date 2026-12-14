// Merge research/data-*.json into src/data/kanji.json and validate.
import fs from 'node:fs'
const files = [1, 2, 3, 4].map((n) => `research/data-${n}.json`)
const all = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
const set = new Set(all.map((k) => k.k))
const strokes = JSON.parse(fs.readFileSync('src/data/strokes.json', 'utf8'))
const problems = []
const kw = new Map()
for (const k of all) {
  if (kw.has(k.keyword)) problems.push(`dup keyword "${k.keyword}": ${kw.get(k.keyword)} ${k.k}`)
  kw.set(k.keyword, k.k)
  if (strokes[k.k] && strokes[k.k].paths.length !== k.strokes)
    problems.push(`${k.k} strokes ${k.strokes} vs kanjivg ${strokes[k.k].paths.length} (fixed)`), (k.strokes = strokes[k.k].paths.length)
  k.lookalikes = (k.lookalikes || []).filter((c) => set.has(c) && c !== k.k)
  for (const s of k.sentences) {
    const bare = s.jp.replace(/\[[^\]]*\]/g, '')
    if (/[一-龯]/.test(bare)) problems.push(`${k.k} unbracketed kanji: ${s.jp}`)
    if (/\[[^|\]]*\]/.test(s.jp)) problems.push(`${k.k} bracket w/o reading: ${s.jp}`)
  }
  for (const v of k.vocab) if (!v.w || !v.r || !v.m) problems.push(`${k.k} bad vocab ${JSON.stringify(v)}`)
}
fs.writeFileSync('src/data/kanji.json', JSON.stringify(all))
console.log('total', all.length, 'unique', set.size)
console.log('missing strokes', [...set].filter((c) => !strokes[c]).join(''))
console.log(problems.join('\n') || 'no problems')
console.log('groups', Object.entries(all.reduce((m, k) => ((m[k.group] = (m[k.group] || 0) + 1), m), {})))
