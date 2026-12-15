// Reference outcomes (Pete, 15 Dec 2026): the line plays he has signed off, tries out of 16 runs per defence.
// node tests/reference.mjs          compare with tests/reference.json; lists every cell that moved by `alert` or more
// node tests/reference.mjs --save   write the current outcomes as the new reference (only when Pete has agreed them)
import { readFileSync, writeFileSync } from 'fs';
import { runScenario, makePlay, driveSet } from '../engine/scenarios.js';
const PLAYS = ['short', 'screen', 'long', 'ml', 'quickie', 'quickie-open', 'splitter', 'splitter-cut', 'backdoor', 'punish', 'ninja', 'cindy', 'cindy-boy', 'fake-punish'];
const SYS = ['shut', 'hold', 'manon', 'press', 'squeeze'];
const COND = { punish: 1, ninja: 1, cindy: 1, 'cindy-boy': 1, 'fake-punish': 1 }; // the 23 plays also against the defence expecting the punish
const N = 16, ALERT = 4, path = new URL('./reference.json', import.meta.url);
const now = {};
for (const play of PLAYS) {
  now[play] = {};
  const systems = COND[play] ? [...SYS, ...SYS.map(s => s + '+punish')] : SYS;
  for (const sys of systems) { let t = 0; for (let s = 1; s <= N; s++) if (runScenario(x => makePlay(x, { system: sys, y: 14, play }), s, 30).outcome.k === 'try') t++; now[play][sys] = t; }
}
// Drives against the wave (point defence), signed off by Pete on 15 Dec 2026: tries out of 16.
const DRIVES = ['weave', 'four', 'tram'];
for (const play of DRIVES) { let t = 0; for (let s = 1; s <= N; s++) if (runScenario(x => driveSet(x, { system: 'wave', play }), s, 60).outcome.k === 'try') t++; (now['drive-' + play] = {}).wave = t; }
// --save-drives: keep the line plays' reference as it is and save only the drives.
if (process.argv.includes('--save-drives')) { const old = JSON.parse(readFileSync(path, 'utf8')); for (const play of DRIVES) old.tries['drive-' + play] = now['drive-' + play]; old.drives_saved = new Date().toISOString().slice(0, 10); writeFileSync(path, JSON.stringify(old, null, 1) + '\n'); console.log('drive reference saved'); process.exit(0); }
if (process.argv.includes('--save')) { writeFileSync(path, JSON.stringify({ saved: new Date().toISOString().slice(0, 10), runs: N, tries: now }, null, 1) + '\n'); console.log('reference saved'); process.exit(0); }
const ref = JSON.parse(readFileSync(path, 'utf8')).tries;
const moved = [];
for (const [play, row] of Object.entries(now)) for (const [sys, t] of Object.entries(row)) { const r = ref[play] && ref[play][sys]; if (r != null && Math.abs(t - r) >= ALERT) moved.push(`${play} v ${sys}: ${r} -> ${t}`); }
console.log(moved.length ? `${moved.length} reference outcomes moved by ${ALERT}+ tries of ${N}:\n` + moved.join('\n') : `all reference outcomes within ${ALERT - 1} tries of ${N}`);
process.exit(moved.length ? 1 : 0);
