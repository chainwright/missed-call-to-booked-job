// 360 texts sent back after three times were offered. Whatever the model claims, a visit may only be booked if the words point at one time.
// npm i luxon && node tests/picks.mjs
import { DateTime } from 'luxon'
import { readFileSync } from 'node:fs'
const file = n => readFileSync(new URL(n, import.meta.url), 'utf8')
const code = JSON.parse(file('../missed-call-to-booked-job.json')).nodes.find(n => n.name === 'Decide').parameters.jsCode
const decide = new Function('DateTime', '$', '$input', code)
let right = 0, asks = 0, wrong = []
for (const { offered, texts } of JSON.parse(file('picks.json'))) {
  const open = offered.map(id => { const t = DateTime.fromFormat(id, 'yyyyLLdd-HHmm'); return { slot_id: id, label: t.toFormat('ccc LLL d, h:mm a'), day: t.toFormat('cccc').toLowerCase(), part: t.hour < 12 ? 'morning' : 'afternoon', starts: t.toISO() } })
  for (const [pick, text] of texts) {
    // the worst model there is: it always claims they chose, and never the right one
    const output = { intent: 'book', service: '', choice: pick % 3 + 1, day: '', part: '', emergency: false }
    const gather = { phone: '+15550100001', text, stop: false, open, offered, lead: { stage: 'offered', offered: offered.join(',') } }
    const { take } = decide(DateTime, () => ({ first: () => ({ json: gather }) }), { first: () => ({ json: { output } }) })[0].json
    if (take === (offered[pick - 1] || '')) right++
    else if (!take) asks++
    else wrong.push([pick, text, take])
  }
}
console.log(`${right} right, ${asks} asked once more than needed, ${wrong.length} booked wrong`, wrong)
process.exitCode = wrong.length ? 1 : 0
