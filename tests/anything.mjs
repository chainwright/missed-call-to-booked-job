// People who text anything at any time, while the model lies, stays silent or works. Then one person just does what the texts say.
// The code steps are the ones in the workflow file; the two tables and the clock are stand-ins, so there is no n8n, no model and no calendar.
// npm i luxon && node tests/anything.mjs [how many] [first seed]     node tests/anything.mjs one <seed> prints that one
import { DateTime, Settings } from 'luxon'
import { readFileSync } from 'node:fs'
const nodes = JSON.parse(readFileSync(new URL('../missed-call-to-booked-job.json', import.meta.url), 'utf8')).nodes
const step = name => new Function('DateTime', '$', '$input', '$json', nodes.find(n => n.name === name).parameters.jsCode)
const S = Object.fromEntries(['Open times', 'Read the call', 'Should we text', 'New lead', 'Read the reply', 'Gather', 'Decide', 'Did we get it', 'Lead to save'].map(n => [n, step(n)]))
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const PLACES = ['12 Oak Street', '12 oak st apt 4', 'Sam Lee, 48 N Maple Ave', '9 Elm Ct, gate code 1188', '200 W 5th St']
const SAY = ['1', ...PLACES, '2', '3', '4', '1.', '2)', 'the first one', 'second', '9am', 'monday', 'tuesday morning', 'any day', 'afternoon pls', 'ok', 'thanks', 'yes', 'no', 'how much is it', 'who is this', 'clogged drain', 'burst pipe!!', 'i smell gas', 'CANCEL VISIT', 'cancel visit', 'cancel', 'STOP', 'stop', 'start', 'START', '🙂', '', 'can we move it', 'wrong number', 'is it still on?', 'call me', 'the 5th', 'last one', 'maybe 2', 'not 1']

function town (seed, print) {
  let a = seed * 2654435761 % 2 ** 32; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32 }
  const any = l => l[Math.floor(rnd() * l.length)], leads = {}, slots = [], calendar = new Map(); let calls = 0, events = 0
  let now = DateTime.fromISO('2027-01-04T08:00', { zone: 'America/Chicago' }).toMillis() + Math.floor(rnd() * 20) * 864e5; Settings.now = () => now; Settings.defaultZone = 'America/Chicago'
  const log = (...x) => print && console.log(DateTime.now().toFormat('ccc d HH:mm'), ...x), must = (ok, what) => { if (!ok) throw new Error(what) }
  const morning = () => { for (const { json } of S['Open times'](DateTime)) if (!slots.some(s => s.slot_id === json.slot_id)) slots.push({ ...json }) }
  const run = (name, got, input = [], json = {}) => S[name](DateTime, n => { if (!(n in got)) throw new Error('not run: ' + n); return { first: () => ({ json: got[n] }) } }, { first: () => ({ json: input[0] ?? {} }), all: () => input.map(j => ({ json: j })) }, json)[0].json
  const missed = phone => {
    const got = {}; got['Read the call'] = run('Read the call', got, [], { body: { From: phone, CallStatus: 'no-answer', CallSid: 'CA' + ++calls } }); got['Have we met'] = leads[phone] ?? {}
    const q = run('Should we text', got, [got['Have we met']]); log(phone.slice(-1), 'calls, nobody answers', q.send ? '→ first text' : '(' + q.why + ')')
    if (q.send) leads[phone] = { ...leads[phone], ...run('New lead', got, [], q) }
    return q.send
  }
  const text = (phone, Body, model) => {
    const got = {}; got['Read the reply'] = run('Read the reply', got, [], { body: { From: phone, Body } }); leads[phone] ??= { phone, busy_until: 1 }; got['Find lead'] = { ...leads[phone] }
    const g = got.Gather = run('Gather', got, slots.filter(s => s.taken_by === 'free').map(s => ({ ...s }))), asks = !g.stop && g.lead.stage !== 'stopped' && g.text.length > 0 && !(g.offered.length && /^\W*[1-3]\W*$/.test(g.text))
    const output = asks ? model(g) : undefined; let d = got.Decide = run('Decide', got, [output ? { output } : {}])
    if (d.take) {
      const s = slots.find(s => s.slot_id === d.take), free = s?.taken_by === 'free'; if (free) s.taken_by = phone
      got['Take it if free'] = free ? { ...s } : {}; d = got['Did we get it'] = run('Did we get it', got, [{ ...s }]); if (d.got) { calendar.set('e' + ++events, { phone, slot: d.take, address: d.lead.address }); got['Put in calendar'] = { id: 'e' + events } }
    }
    if (d.free) { const s = slots.find(s => s.slot_id === d.free && s.taken_by === phone); if (s) s.taken_by = 'free'; calendar.delete(got['Find lead'].event_id) }
    const before = got['Find lead']; leads[phone] = { ...leads[phone], ...run('Lead to save', got) }; const l = leads[phone]; if (l.event_id && l.event_id === before.event_id && l.address && l.address !== before.address && calendar.has(l.event_id)) calendar.get(l.event_id).address = l.address; log(phone.slice(-1) + ':', JSON.stringify(Body), output ? JSON.stringify(output) : asks ? '(the model is down)' : '', '\n            →', d.reply || '(nothing)', d.tell ? ' [owner told]' : ''); check(phone, Body, d, before); return d
  }
  const ahead = id => id && DateTime.fromFormat(id, 'yyyyLLdd-HHmm') > DateTime.now(), name = id => DateTime.fromFormat(id, 'yyyyLLdd-HHmm').toFormat('ccc LLL d, h:mm a')
  const check = (phone, body, d, before) => {
    const l = leads[phone], held = slots.filter(s => s.taken_by === phone && ahead(s.slot_id)), cal = [...calendar.values()].filter(e => e.phone === phone && ahead(e.slot)), r = d.reply
    must(!/undefined|null|NaN|Invalid|\[object/.test(r), 'words: ' + r)
    must(held.length <= 1, 'one person holds ' + held.length + ' times'); must(held.map(s => s.slot_id).join() === (ahead(l.slot_id) ? l.slot_id : ''), 'the table and the person disagree about the visit')
    must(cal.map(e => e.slot).join() === held.map(s => s.slot_id).join(), 'the calendar and the table disagree')
    must(cal.every(e => (e.address || '') === (l.address || '')), 'the plumber is sent to the wrong address: ' + JSON.stringify([cal.map(e => e.address), l.address])); if (/^Booked/.test(r)) must(l.address ? r.includes(l.address) : /What address/.test(r), 'booked, and nobody knows where to go: ' + r)
    must(before.stage !== 'stopped' || !r || /^\W*(un)?start\W*$/i.test(body) || /^\W*stop\W*$/i.test(body), 'a text after STOP'); must(!/\b(person|team) will|getting a person|passed this to/i.test(r) || d.tell, 'promised a person, owner not told: ' + r)
    if (/^cancel visit$/i.test(body)) must(!held.length, '"Reply CANCEL VISIT" was done as told, and the visit stands: ' + r); if (/^Your visit is cancelled/.test(r)) must(!held.length, 'said cancelled, the visit stands'); if (/^(Booked|You are all set|Your visit is booked)/.test(r)) must(held.length && r.includes(name(held[0].slot_id)), 'said booked, it is not')
    if (/Reply with a number|Which one works/.test(r)) { const shown = (r.match(/\d\) /g) || []).length; must(shown && shown === l.offered.split(',').length, 'offered a list and did not remember it') }
  }
  const messy = () => rnd() < .25 ? undefined : { intent: any(['book', 'question', 'cancel', 'person', 'wrong_number', 'unclear']), service: any(['', 'clogged drain']), choice: any([0, 1, 2, 3, 9]), day: any(['', ...DAYS]), part: any(['', 'morning', 'afternoon']), emergency: rnd() < .08 }
  const good = o => () => ({ intent: 'book', service: '', choice: 0, day: '', part: '', emergency: false, ...o }), PH = [1, 2, 3, 4].map(i => '+1555010000' + i)
  try {
    morning()
    for (let i = 0, n = 2 + Math.floor(rnd() * 45); i < n; i++) {
      const p = any(PH), x = rnd(); if (x < .1) missed(p); else text(p, any(SAY), messy)
      const wait = any([5e3, 6e4, 36e5, 7 * 36e5, 30 * 36e5]), d0 = DateTime.now().toISODate(); now += wait; if (DateTime.now().toISODate() !== d0) morning()
    }
    log('--- and now somebody just does what the texts say'); const p = any(PH); now += 7 * 36e5; morning()
    if (leads[p]?.stage === 'stopped') { const d = text(p, 'START', good({})); must(d.reply, 'START after STOP, and nothing comes back') } else missed(p)
    const had = ahead(leads[p].slot_id); let d = text(p, 'clogged drain, any day works', good({ service: 'clogged drain' })); must(/1\) /.test(d.reply), 'asked for a visit, no times came: ' + d.reply)
    const down = rnd() < .5 ? () => undefined : good({ intent: 'cancel' }); d = text(p, '1', good({})); must(/^Booked: /.test(d.reply), (had ? 'moving a visit, ' : '') + '"Reply with a number", the number was sent, and: ' + d.reply)
    must(/Reply CANCEL VISIT/.test(d.reply), 'no way out is named')
    const where = any(PLACES); if (/What address/.test(d.reply)) { d = text(p, where, rnd() < .5 ? () => undefined : messy); must(/^Thanks, I have put /.test(d.reply) && where.includes(leads[p].address), '"What address should we come to?" was answered, and: ' + d.reply) }
    d = text(p, 'CANCEL VISIT', down); must(/^Your visit is cancelled/.test(d.reply), '"Reply CANCEL VISIT" was done as told, and: ' + d.reply)
    return null
  } catch (e) { return e.message } finally { Settings.now = () => Date.now() }
}
const [a1, a2] = process.argv.slice(2)
if (a1 === 'one') console.log('→', town(Number(a2), true) ?? 'fine')
else {
  const n = Number(a1 || 4000), from = Number(a2 || 1), kinds = {}; for (let s = from; s < from + n; s++) { const b = town(s); if (b) (kinds[b.replace(/\d+/g, '#').slice(0, 110)] ??= []).push([s, b]) }
  console.log(n, 'towns'); for (const [, x] of Object.entries(kinds).sort((p, q) => q[1].length - p[1].length)) console.log(String(x.length).padStart(5), x[0][1].slice(0, 200), ' seeds', x.slice(0, 3).map(y => y[0]).join(' ')); process.exitCode = Object.keys(kinds).length ? 1 : 0
}
