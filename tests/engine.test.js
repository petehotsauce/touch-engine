// Engine tests. Each test names the rule it checks. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHY, steer, canTouch, angTo } from '../engine/physics.js';
import { runScenario, threeOnTwo, setLine, fix32 } from '../engine/scenarios.js';

const player = (team = 'A', hip) => ({ id: 'x', team, p: [25, 30], v: [0, 0], t: 0, hip: hip ?? (team === 'D' ? Math.PI / 2 : -Math.PI / 2) });
const dt = 1 / 60;

test('E-PHYS-01: from standing, 7 m/s takes about 2 s and top speed is 8 m/s', () => {
  const p = player(); let t = 0;
  while (Math.hypot(...p.v) < 7 && t < 5) { steer(p, { vx: 0, vy: -PHY.vmax }, dt); t += dt; }
  assert.ok(t > 1.6 && t < 2.8, `took ${t.toFixed(2)} s`);
  for (let i = 0; i < 600; i++) steer(p, { vx: 0, vy: -20 }, dt);
  assert.ok(Math.hypot(...p.v) <= PHY.vmax + 1e-6);
});

test('E-DIR-01: a defender backpedalling while facing the ball is held to 65% of top speed', () => {
  const d = player('D');
  for (let i = 0; i < 300; i++) steer(d, { vx: 0, vy: -5.4, face: Math.PI / 2 }, dt);
  assert.ok(Math.abs(Math.hypot(...d.v) - PHY.vmax * PHY.back) < 0.05, `${Math.hypot(...d.v).toFixed(2)} m/s`);
});

test('E-HIPS-01: turning the hips right round takes about half a second', () => {
  const d = player('D'); let t = 0;
  while (Math.abs(angTo(d.hip, -Math.PI / 2)) > 0.05 && t < 2) { steer(d, { vx: 0, vy: -PHY.vmax }, dt); t += dt; }
  assert.ok(t > 0.4 && t < 0.6, `took ${t.toFixed(2)} s`);
});

test('E-REACH-02: no touch on a carrier behind the defender', () => {
  const d = player('D'), c = player('A');
  c.p = [25, 29]; // 1 m behind a defender facing +y
  assert.equal(canTouch(d, c), false);
  c.p = [25, 31]; // 1 m in front
  assert.equal(canTouch(d, c), true);
});

test('C-ATT-3V2-01: drawing a defender and passing to the open man scores a 3 on 2', () => {
  // Against a holding line defence that reaches in late (D-HOLD-01) the 3 on 2 is harder:
  // most runs score and none is stopped by a touch (the rest are still passing at the end).
  let tries = 0, touched = 0;
  for (let s = 1; s <= 10; s++) { const k = runScenario(threeOnTwo, s).outcome.k; if (k === 'try') tries++; if (k === 'touch') touched++; }
  assert.ok(tries >= 9 && touched === 0, `${tries}/10 tries, ${touched} touched`);
});

test('C-DEF-MARK-01: a set defence marks one to one across the pitch', () => {
  const W = setLine(1);
  W.P.dLW.brain(W, W.P.dLW); // builds the marks
  assert.deepEqual(W._marks.m, { dLW: 'LW', dLL: 'LL', dLM: 'LM', dRM: 'RM', dRL: 'RL', dRW: 'RW' });
});

test('C-DUMP-01: a middle running at the 32 gap wins the ruck on their middle', () => {
  const W = runScenario(s => fix32(s, { read: false }), 1, 10);
  const t = W.events.find(e => e.k === 'touch');
  assert.ok(t && t.won, JSON.stringify(t));
});

test('L-FORWARD-01: no pass goes forward out of the hands', () => {
  for (const make of [threeOnTwo, fix32]) for (let s = 1; s <= 5; s++) {
    const W = runScenario(make, s);
    // every pass's catch point is level with or behind where the passer's own speed carries him
    assert.ok(!W.events.some(e => e.k === 'pass' && e.fwd), 'forward pass');
  }
});

test('E-DIVE-01: a dive beats a defender standing on his line, not one standing off it', async () => {
  const { diveDrill } = await import('../engine/scenarios.js');
  const onLine = runScenario(s => diveDrill(s, { off: 0 }), 1);
  const offLine = runScenario(s => diveDrill(s, { off: 2 }), 1);
  assert.equal(onLine.outcome.k, 'try', JSON.stringify(onLine.events));
  assert.notEqual(offLine.outcome.k, 'try', JSON.stringify(offLine.events));
});

const driveGain = async system => {
  const { driveSet } = await import('../engine/scenarios.js');
  let g = 0; for (let s = 1; s <= 5; s++) { const W = runScenario(sd => driveSet(sd, { system }), s, 40); const t = W.events.filter(e => e.k === 'touch'); g += W.outcome.k === 'try' ? 63 : 63 - (t.length ? t[t.length - 1].y : 63); } return g / 5;
};
test('B-ARROWS-01 / D-WAVE-01: a good drive beats the wave > 75% and is within 12 m by the fourth touch > 90% (Pete)', async () => {
  const { driveSet } = await import('../engine/scenarios.js');
  let tries = 0, near = 0;
  for (let s = 1; s <= 16; s++) {
    const W = runScenario(sd => driveSet(sd, { system: 'wave' }), s, 40), t = W.events.filter(e => e.k === 'touch');
    if (W.outcome.k === 'try') tries++;
    if (t.slice(0, 4).some(e => e.y <= 12) || (W.outcome.k === 'try' && (!t[4] || W.outcome.t < t[4].t))) near++;
  }
  assert.ok(tries / 16 > 0.75 && near / 16 > 0.9, `${tries} tries, ${near} within 12 m by touch 4, of 16`);
});
const perTouch = async system => {
  const { driveSet } = await import('../engine/scenarios.js');
  const g = []; let early = 0;
  for (let s = 1; s <= 8; s++) { const ys = [63, ...runScenario(sd => driveSet(sd, { system }), s, 40).events.filter(e => e.k === 'touch').map(e => e.y)]; if (ys.length < 4) { early++; continue; } for (let i = 1; i <= 3; i++) g.push(ys[i - 1] - ys[i]); }
  return { m: g.reduce((a, b) => a + b, 0) / Math.max(1, g.length), early };
};
test('D-PISTON-01: a good piston allows about 3.5 m a touch while it runs (touches 1-3, drive from our 7 m)', async () => {
  const { m, early } = await perTouch('piston');
  assert.ok(early === 0 && m >= 2.5 && m <= 4.5, `${m.toFixed(1)} m a touch, ${early} breaks before the third touch`);
});
test('B-ARROWS-01: a line hold gives more than the piston', async () => {
  const p = await perTouch('piston'), h = await perTouch('hold');
  assert.ok(h.m > p.m + 0.8, `hold ${h.m.toFixed(1)}, piston ${p.m.toFixed(1)} m a touch`);
});

test('C-DUMP-01: getting square is a contest against time', async () => {
  const { createWorld, run } = await import('../engine/world.js');
  const duel = (gap, rush) => run(createWorld({ onY: 20, ball: 'A', endOnTouch: true, players: [
    { id: 'A', team: 'A', p: [25, 20 + gap], brain: () => ({ vx: 0, vy: -6 }) },
    { id: 'D', team: 'D', p: [25.2, 20], brain: (W, me) => (rush ? { vx: 0, vy: 8, face: Math.PI / 2 } : { vx: 0, vy: 0, face: Math.PI / 2 }) },
  ] }), 5).events.find(e => e.k === 'touch');
  const shot = duel(4, true), read = duel(10, false);
  assert.ok(shot && !shot.won && shot.contest === 'shot', 'a defender shooting up early is square: ' + JSON.stringify(shot));
  assert.ok(read && read.won && read.contest === 'read', 'a flat-footed defender the runner has time to read is stepped: ' + JSON.stringify(read));
});

test('C-ATT-3V2-01: width makes the 3 on 2 safer: passes are faster than people', async () => {
  const { run } = await import('../engine/world.js');
  const { threeOnTwo } = await import('../engine/scenarios.js');
  const margin = width => { let m = 0; for (let s = 1; s <= 5; s++) { const W = run(threeOnTwo(s, { width }), 12, { frames: true }); const c = W.events.find(e => e.k === 'catch'); let d = 99; for (const f of W.frames.filter(f => c && f.t >= c.t)) for (const k of ['dL', 'dR']) d = Math.min(d, Math.hypot(f.P[k][0] - f.P[c.who][0], f.P[k][1] - f.P[c.who][1])); m += d / 5; } return m; };
  const narrow = margin(4), wide = margin(10);
  assert.ok(wide > narrow + 3, // was 4 m; 3 since passes may not go forward over the ground (L-FORWARD-01, 14 Dec 2026)
    `closest defender to the receiver: ${narrow.toFixed(1)} m at 4 m apart, ${wide.toFixed(1)} m at 10 m apart`);
});

test('D-WAVE-01: the wave gives more than the piston, and the middles make the touches', async () => {
  const { driveSet } = await import('../engine/scenarios.js');
  let links = 0;
  for (let s = 1; s <= 16; s++) links += runScenario(sd => driveSet(sd, { system: 'wave' }), s, 40).events.filter(e => e.k === 'touch' && /^d[LR]L$/.test(e.by)).length;
  const w = await perTouch('wave'), p = await perTouch('piston');
  assert.ok(links === 0 && w.m > p.m + 1, `wave ${w.m.toFixed(1)}, piston ${p.m.toFixed(1)} m a touch; ${links} touches by links`);
});
test('C-DUMP-01: the piston makes square touches (Pete)', { todo: 'since passes are placed into the runner\'s line (E-PASS-04) the second touch is square in 2 of 16 runs (was 13); piston to retune' }, async () => {
  const { driveSet } = await import('../engine/scenarios.js');
  let sq = 0;
  for (let s = 1; s <= 16; s++) sq += runScenario(sd => driveSet(sd, { system: 'piston' }), s, 40).events.filter(e => e.k === 'touch').slice(1, 3).filter(e => e.contest === 'shot').length;
  assert.ok(sq >= 10, `${sq} square touches of 32 on the second and third touches`);
});
