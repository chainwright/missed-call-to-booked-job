// The address reader alone: what is an address, what is not, and what counts only after we asked. node tests/places.mjs
import { readFileSync } from 'node:fs'
const code = JSON.parse(readFileSync(new URL('../missed-call-to-booked-job.json', import.meta.url), 'utf8')).nodes.find(n => n.name === 'Decide').parameters.jsCode
const place = new Function(code.slice(code.indexOf('function place'), code.indexOf('\n}', code.indexOf('function place')) + 2) + '; return place')()
const any = { // anywhere in the talk
  '12 Oak Street': '12 Oak Street', 'Sam Lee, 12 Oak Street': '12 Oak Street', '12 oak st apt 4': '12 oak st apt 4', "it's 1450 Martin Luther King Jr Blvd, Unit 3": '1450 Martin Luther King Jr Blvd, Unit 3',
  'leaking sink at 48 N Maple Ave tuesday morning': '48 N Maple Ave', '200 W 5th St and the gate code is 1188': '200 W 5th St', '100 Broadway': '100 Broadway', 'apt 4, 200 Main Street': 'apt 4, 200 Main Street', 'Unit 12b 9 Elm Rd': 'Unit 12b 9 Elm Rd', 'leaking sink at 48 N Maple Ave, any day': '48 N Maple Ave', '77 Avenue C': '77 Avenue C', '9 Elm Ct. Thanks!': '9 Elm Ct', '12b St. James Place please': '12b St. James Place',
  '5512 Highway 9': '5512 Highway 9', '1, we are at 12 Oak Street': '12 Oak Street', '12-14 Main Street, Springfield': '12-14 Main Street, Springfield' }
const never = ['1', '2)', 'the 9am one', '9:00 works', 'monday at 2 please', '2 by the way', 'the 2nd one on the way', 'I have 2 leaks in the drive', 'call me at 555 123 4567', 'can you come at 2 on the way home', '3 drains and a toilet', 'thanks', 'ok', 'clogged drain', '11:30 on tuesday', '2 pm st', 'how much for 2 toilets?', 'around 4 if you can find a place', '1 please, drive safe']
const asked = { '12 Oak': '12 Oak', 'the blue house on Elm Street': 'the blue house on Elm Street', 'Apt 4, 200 Main': 'Apt 4, 200 Main', 'flat 3b Rosewood': 'flat 3b Rosewood', 'thanks': '', 'ok see you then': '', 'make it 2 pm': '', 'the 9am one': '', 'see you at 9:00': '', 'what do you mean?': '', 'no': '', '2 days works': '' }
let bad = 0; const same = (got, want, text) => { if (got !== want) { bad++; console.log(JSON.stringify(text), '→', JSON.stringify(got), 'and not', JSON.stringify(want)) } }
for (const [t, w] of Object.entries(any)) { same(place(t, false), w, t); same(place(t, true), w, t) }
for (const t of never) same(place(t, false), '', t)
for (const [t, w] of Object.entries(asked)) same(place(t, true), w, t)
console.log(Object.keys(any).length * 2 + never.length + Object.keys(asked).length, 'checks,', bad, 'wrong'); process.exitCode = bad ? 1 : 0
