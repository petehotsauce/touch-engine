import { passDepth } from './attack/read.js';
import RULES from './rules.json' with { type: 'json' };
import { clamp } from './physics.js';
// Small scenarios used by the tests and the lab page.
import { createWorld, run } from './world.js';
import { setDefence } from './defence/set.js';
import { basicAttack, shouldDive, driveAttack } from './attack/basic.js';
import { SYSTEMS as BASE_SYSTEMS } from './defence/systems.js';
import { anticipate } from './defence/anticipate.js';
// For the Playbook viewer: coaching notes, the play-by-defence results and the rule titles (Pete, 15 Dec 2026).
export { PLAY_NOTES, DEF_NOTES } from './notes.js';
export { default as MATRIX } from './matrix.js';
export { RULES };
// A line policy may be conditioned (D-ANTICIPATE-01): "<policy>+punish" is the policy expecting the punish.
// A midfield policy hands over to a chosen line policy inside 12 m: "<midfield>><line>" (Pete, 15 Dec 2026).
const SYSTEMS = new Proxy(BASE_SYSTEMS, { get: (t, k) => { if (typeof k === 'string' && k.includes('>')) { const [m, l] = k.split('>'); return t[m] && { ...t[m], make: () => t[m].make({ line_system: l }) }; } if (typeof k !== 'string' || !k.includes('+')) return t[k]; const [b, a] = k.split('+'); return t[b] && { ...t[b], make: () => anticipate(a, t[b].make()) }; } });
import { make33, FAMILY as F33 } from './attack/plays33.js';
import { make23, PLAYS23 } from './attack/plays23.js';
import { fubar, taxi } from './attack/moves.js';
import { play32Short, play32Screen, play32Long, play32Second, play32Switch, play32Counties, play32Rip } from './attack/plays.js';

const ROLL_MS = 3; // attackers start the line plays already jogging forward (Pete, 15 Dec 2026)
const A = (id, x, y, o = {}) => ({ id, team: 'A', p: [x, y], lane: x, brain: basicAttack, ...o });
const D = (id, x, y, o = {}) => ({ id, team: 'D', p: [x, y], brain: setDefence(o.cfg), ...o });

/** 3 on 2 (C-ATT-3V2-01): three attackers 7 m apart against two defenders. */
export const threeOnTwo = (seed = 1, { width = 7 } = {}) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5; // small start differences
  // Supports start as deep as a pass to them needs at running pace (C-ATT-SUPPORT-01, L-FORWARD-01).
  const dep = 21 + Math.max(1, passDepth({ v: [0, -6] }, width));
  return createWorld({ seed, onY: 12, ball: 'M', endOnTouch: true, players: [
    A('L', 25 - width + j(1), dep + j(2)), A('M', 25 + j(3), 21 + j(4)), A('R', 25 + width + j(5), dep + j(6)),
    D('dL', 21.5 + j(7), 12), D('dR', 28.5 + j(8), 12),
  ] });
};

/** Six a side, set defence, attack in a flat line 10 m out: who marks whom (C-DEF-MARK-01). */
export const setLine = (seed = 1) => createWorld({ seed, onY: 15, ball: 'LM', players: [
  A('LW', 4, 25), A('LL', 13, 25), A('LM', 21, 24), A('RM', 29, 24), A('RL', 37, 25), A('RW', 46, 25),
  D('dLW', 6, 15), D('dLL', 14.5, 15), D('dLM', 22, 15), D('dRM', 28, 15), D('dRL', 35, 15), D('dRW', 44, 15),
] });

export const runScenario = (make, seed, tMax = 12, frames = false) => run(make(seed), tMax, { frames });

/** The fix before a 32 (C-ATT-FIX-01): our right middle accelerates into the gap outside their right middle. */
export const fix32 = (seed = 1, { read = true } = {}) => createWorld({ seed, onY: 14, ball: 'RM', endOnTouch: true, players: [
  A('LM', 21, 22), A('RM', 27, 21, { lane: 31.5, ...(read ? {} : { brain: (W, me) => ({ vx: (31.5 - me.p[0]) * 1.5, vy: -8 }) }) }), A('RL', 36, 22),
  D('dLM', 22, 14), D('dRM', 28, 14), D('dRL', 35, 14),
] });

/** Diving for the line (E-DIVE-01): a carrier 6 m out runs at a defender who stands `off` metres in front of his try line. */
export const diveDrill = (seed = 1, { off = 0 } = {}) => createWorld({ seed, onY: off, ball: 'A1', endOnTouch: true, players: [
  { id: 'A1', team: 'A', p: [25, 7], lane: 25, brain: (W, me) => (shouldDive(W, me) ? { vx: 0, vy: -8, dive: true } : { vx: 0, vy: -8 }) },
  { id: 'D1', team: 'D', p: [25.6, off], brain: (W, me) => { const c = W.carrier(); if (!c) return { vx: 0, vy: 0 }; const dx = c.p[0] - me.p[0], dy = c.p[1] - me.p[1], d = Math.hypot(dx, dy) || 1; return d < 2.2 ? { vx: dx / d * 4, vy: dy / d * 4, face: Math.PI / 2 } : { vx: 0, vy: 0, face: Math.PI / 2 }; } },
] });

/** A set of six drives from 55 m out against one defensive system: metres gained tell the systems apart. */
// A drive from our own 7 m line (y 63 on a 70 m pitch; Pete, 14 Dec 2026): the ball is played from the
// line and the defence is 7 m back, as at a rollball.
import { drive4, tram, weave } from './attack/drives.js';
import { subOut, subIn, subChain, BOXOUT, BOXSETUP } from './attack/subs.js';
/**
 * The sub box moves (Pete, 15 Dec 2026), eight subs a side (L-SUB-01), built from the blocks on Jon's descriptions.
 * Box out: the ball on our 7 m line after their sixth touch, the defence 7 m back in the given system; the pod subs as
 * we drive out (our box on the left: near is our left). Box in: touch 4 onwards, the fresh men coming on from the box
 * with LW as half beside it.
 */
const SETI = { LW: [6, 44.4], LL: [-3.5, 41], LM: [-3.5, 42], RM: [-3.5, 45], RL: [-3.5, 43.5], RW: [38, 45] };
export const subSet = (seed = 1, { system = 'wave', play = 'out-standard', then = null } = {}) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5, ids = ['LW', 'LL', 'LM', 'RM', 'RL', 'RW'], xs = [5, 13, 21, 29, 37, 45];
  const boxIn = !BOXOUT[play], M = BOXOUT[play], set = boxIn ? SETI : BOXSETUP[M.set], onY = boxIn ? 44.4 - 7 : 63 - 7;
  const NUM = boxIn ? { LW: 1, LL: 10, LM: 9, RM: 8, RL: 7, RW: 6 } : null;
  const W = createWorld({ seed, onY, ball: boxIn ? 'LW' : M.ball, bench: boxIn ? { A: [11, 12, 13, 14, 2, 3, 4, 5], D: [7, 8, 9, 10, 11, 12, 13, 14] } : { A: [7, 8, 9, 10, 11, 12, 13, 14], D: [7, 8, 9, 10, 11, 12, 13, 14] }, players: [
    ...ids.map((id, i) => ({ id, team: 'A', p: [set[id][0] + (set[id][0] < 0 ? 0 : j(i)), set[id][1] + j(i + 9) * 0.5], lane: xs[i], ...(NUM ? { num: NUM[id] } : {}), brain: boxIn ? subIn(play === 'in-step') : then ? subChain(play, then) : subOut(play) })),
    ...(() => { let pos = Object.fromEntries(ids.map((id, i) => ['d' + id, [xs[i] + 1 + j(i + 20), onY]]));
      const st = SYSTEMS[system].startAt; if (st) pos = st(pos, 21);
      return ids.map(id => ({ id: 'd' + id, team: 'D', p: pos['d' + id], brain: SYSTEMS[system].make() })); })(),
  ] });
  for (const id of ids) if (W.P[id].p[0] < 0) W.P[id].mem.entering = true; // coming on from the box
  W.boxMove = true; // C-RUCK-TEMPO-01: no 50/50s in the box moves
  if (boxIn) { // touch 4 onwards: the ball is down beside our box, LW at half, waiting for the fresh men
    W.touches = 3; const lw = W.P.LW, mk = [lw.p[0] + 1.4, lw.p[1] - 0.9];
    W.ball = { state: 'ground', who: null, flight: null, pos: mk }; W.ruck = { n: 3, mark: mk, toucher: null, dumper: null, rollAt: 0, half: 'LW', won: true };
  } else W.half = M.ball; // the move starts with the dummy half holding it on our 7 m line
  return W;
};
const DRIVES = { three: null, four: drive4, tram, weave };
export const driveSet = (seed = 1, { system = 'hold', start = 63, back = 7, play = 'three' } = {}) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5;
  const xs = [5, 13, 21, 29, 37, 45], ids = ['LW', 'LL', 'LM', 'RM', 'RL', 'RW'];
  return createWorld({ seed, onY: start - back, ball: 'LM', players: [
    ...ids.map((id, i) => ({ id, team: 'A', p: [xs[i] + j(i), (id === 'LM' ? start : start + 1.5) + j(i + 9)], lane: xs[i], brain: DRIVES[play] || driveAttack })),
    ...(() => { let pos = Object.fromEntries(ids.map((id, i) => ['d' + id, [xs[i] + 1 + j(i + 20), start - back]]));
      const st = SYSTEMS[system].startAt; if (st) pos = st(pos, xs[2]);
      return ids.map(id => ({ id: 'd' + id, team: 'D', p: pos['d' + id], brain: SYSTEMS[system].make() })); })(),
  ] });
};

/** B-32-SHORT-01 (Pete, 14 Dec 2026): our right middle fixes and dumps for our link in the 32 channel; the link
 * passes to the opposite middle, who attacks the space behind their touching middle towards their link's heels.
 * Midfield, 6 a side, the defence set 7 m back in the given system. Read the result at the second touch. */

/**
 * C-ATT-WING-01 (Pete, 15 Dec 2026): in line attack the winger keeps the width. While a team-mate is between the ball
 * and him, he stays outside his opposite defender's outside shoulder, so the ball meant for the middle or link goes to
 * them and he is wide enough to finish. He comes in only when the man inside him has the ball (or it is in the air to
 * him or to the winger himself), or when he is the half. Jon: close enough to catch, wide enough to score before
 * their winger recovers.
 */
const WG = () => (RULES['C-ATT-WING-01'] && RULES['C-ATT-WING-01'].settings) || {};
const wingWidth = (brain, play) => (W, me) => {
  const out = brain(W, me), g = WG();
  if (g.on === false || !out || !/^[LR]W$/.test(me.id) || (g.except || []).includes(play)) return out;
  const c = W.carrier(), air = W.ball.state === 'air' ? W.ball.flight.to : null;
  if (W.half === me.id || (W.ruck && (W.ruck.half === me.id || W.ruck.runner === me.id)) || (c && c.id === me.id) || air === me.id) return out; // the half or runner at a ruck is not holding width
  const side = me.id[0] === 'L' ? -1 : 1, opp = W.P['d' + me.id];
  // The man inside him: our nearest player infield of him.
  const inside = W.A.map(id => W.P[id]).filter(a => a !== me && side * (me.p[0] - a.p[0]) > 0).sort((a, b) => side * (b.p[0] - a.p[0]))[0];
  if (!opp || !inside || (c && c.id === inside.id) || air === inside.id) return out;
  // In the attacking third only (Pete, 15 Dec 2026): the line plays are always there; a tap-off or drive gets there later.
  const by = c ? c.p[1] : W.ball.pos ? W.ball.pos[1] : W.ruck ? W.ruck.mark[1] : 99;
  if (by > (g.third_m ?? 23.3)) return out;
  // Their winger too far infield (Pete, 15 Dec 2026: the wings bunched): then he doesn't follow him in; he holds his
  // width, within band_m of the touchline.
  const edge = side < 0 ? (g.band_m ?? 8) : 50 - (g.band_m ?? 8);
  const lim = clamp(side < 0 ? Math.min(opp.p[0] - (g.outside_m ?? 1), edge) : Math.max(opp.p[0] + (g.outside_m ?? 1), edge), 2, 48);
  if (side * (me.p[0] - lim) >= 0 && side * (out.vx || 0) >= -0.1) return out;           // already wide enough
  const vx = clamp((lim - me.p[0]) * (g.k ?? 3), -(g.max_ms ?? 6), g.max_ms ?? 6);
  return side * (me.p[0] - lim) < 0 ? { ...out, vx } : { ...out, vx: side > 0 ? Math.max(out.vx || 0, 0) : Math.min(out.vx || 0, 0) };
};

export const play32 = (seed = 1, { system = 'hold', y = 42, play = 'short' } = {}) => {
  const brain = { fubar, short: play32Short, screen: play32Screen, long: play32Long, '2nd': play32Second, switch: play32Switch, counties: play32Counties, rip: play32Rip }[play] || play32Short;
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5;
  const at = { LW: [5, 2], LL: [13, 2], LM: [21, 3], RM: [29, 0], RL: [37, 2], RW: [45, 2] };
  // The screen: RW starts his arc before the fix, already in from the wing and deep (B-32-SCREEN-01).
  if (play === 'screen') at.RW = [40, 5];
  return createWorld({ seed, onY: y - 7, ball: 'RM', players: [
    ...Object.entries(at).map(([id, [x, dy]], i) => ({ id, team: 'A', p: [x + j(i), y + dy + j(i + 9)], v: [0, -ROLL_MS], lane: x, brain: wingWidth(brain, play) })) /* rolling start (Pete, 15 Dec 2026) */,
    // The defence set in the gaps, on the inside of their man (C-DEF-GAP-01).
    ...Object.keys(at).map((id, i) => ({ id: 'd' + id, team: 'D', p: [at[id][0] - Math.sign(at[id][0] - 25) * 1.5 + j(i + 20), y - 7], brain: SYSTEMS[system].make() })),
  ] });
};

/** Line attack off a 33 (middle-middle) ruck, about y m out (B-33-01): the carrier takes the touch between their middles. */
export const play33 = (seed = 1, { system = 'hold', y = 14, play = 'backdoor' } = {}) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5;
  const fam = F33[play] || 'b', carrier = fam === 'b' ? 'LM' : 'RM';
  const at = { LW: [5, 2], LL: [13, 1.5], LM: [21, 0], RM: [29, 0], RL: [37, 1.5], RW: [45, 2] };
  const brain = make33(play);
  // The quickie half starts on the carrier's inside shoulder (C-ATT-QUICK-01): he has to be there for the touch.
  const start = { ...at, ...(play === 'quickie' || play === 'quickie-open' ? { LM: [at.RM[0] - 3, 1.5] } : {}) };
  return createWorld({ seed, onY: y - 7, ball: carrier, players: [
    ...Object.entries(start).map(([id, [x, dy]], i) => ({ id, team: 'A', p: [x + j(i), y + dy + j(i + 9)], v: [0, -ROLL_MS], lane: at[id][0], brain: wingWidth(brain, play) })) /* rolling start (Pete, 15 Dec 2026) */,
    ...Object.keys(at).map((id, i) => ({ id: 'd' + id, team: 'D', p: [at[id][0] - Math.sign(at[id][0] - 25) * 1.5 + j(i + 20), y - 7], brain: SYSTEMS[system].make() })),
  ] });
};
/** Any line play by name: 32 variants and 33 plays. */
/** Line attack off a 23 (the link goes down in the 21 channel) about y m out (B-23-01). */
export const play23 = (seed = 1, { system = 'hold', y = 14, play = 'punish' } = {}) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5;
  // Pete, 15 Dec 2026: the 23 set starts further left (shift_m), for more space on the right for the backdoor to run into.
  const sh = -((RULES['B-23-01'] && RULES['B-23-01'].settings && RULES['B-23-01'].settings.shift_m) ?? 2);
  const at = { LW: [Math.max(3, 5 + sh), 2], LL: [13 + sh, 1.5], LM: [21 + sh, 1], RM: [29 + sh, 1], RL: [37 + sh, 0], RW: [45 + sh, 1.5] };
  const brain = make23(play);
  const sweep = play === 'cindy' || play === 'cindy-boy';
  const start = { ...at, ...(sweep ? { LM: [at.RL[0] - 8, 3] } : {}) }; // the 23 Backdoor sweeper sets behind the half // C-ATT-QUICK-01: the half on the carrier's inside shoulder
  const W = createWorld({ seed, onY: y - 7, ball: 'RM', players: [
    ...Object.entries(start).map(([id, [x, dy]], i) => ({ id, team: 'A', p: [x + j(i), y + dy + j(i + 9)], v: [0, -ROLL_MS], lane: at[id][0], brain: wingWidth(brain, play) })) /* rolling start (Pete, 15 Dec 2026) */,
    ...Object.keys(at).map((id, i) => ({ id: 'd' + id, team: 'D', p: [at[id][0] - Math.sign(at[id][0] - 25) * 1.5 + j(i + 20), y - 7], brain: SYSTEMS[system].make() })),
  ] });
  W.p23 = true; // the 23 plays keep the read as signed off (Pete, 15 Dec 2026: back to how they were)
  return W;
};
export const makePlay = (seed, { system, y, play }) => { const W = (F33[play] ? play33 : PLAYS23.includes(play) ? play23 : play32)(seed, { system, y, play }); W.preCalled = 2; return W; }; // C-GEN-RESET-01: the play's set-up touch and its second phase are pre-called

/** Tap-off moves (B-TAXI-01): a tap at about y m out (halfway is 35), the defence 10 m back in the given system.
 *  Taxi on the right starts LW, LL, RL, LM, RM, RW (Jon: different starting spots, so they arrive in position). */
export const tapOff = (seed = 1, { system = 'wave', y = 35, play = 'taxi', finish = 'short' } = {}) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5;
  const std = { LW: 5, LL: 13, LM: 21, RM: 29, RL: 37, RW: 45 };
  // Taxi on the right: LW, LL, RL, LM, RM, RW. FUBAR from a tap (Pete, 15 Dec 2026): the usual order, RM taps and drives
  // into their middle; the 32 Long and the backdoor follow from there.
  // Both start from the 32 set-up (Pete, 15 Dec 2026): RM taps and fixes their middle, RL half, LM the runner.
  const at = { LW: [5, 2], LL: [13, 2], LM: [21, 3], RM: [29, 0], RL: [37, 2], RW: [45, 2] };
  const brain = { taxi, fubar }[play] || taxi, carrier = 'RM';
  let pos = Object.fromEntries(Object.keys(std).map((id, i) => ['d' + id, [std[id] - Math.sign(std[id] - 25) * 1.5 + j(i + 20), y - 10]]));
  const W = createWorld({ seed, onY: y - 10, ball: carrier, players: [
    ...Object.entries(at).map(([id, [x, dy]], i) => ({ id, team: 'A', p: [x + j(i), y + dy + j(i + 9)], lane: x, brain: wingWidth(brain, play) })),
    ...Object.keys(std).map(id => ({ id: 'd' + id, team: 'D', p: pos['d' + id], brain: SYSTEMS[system].make() })),
  ] });
  W.finish = finish; // Taxi: the line move it finishes on (Pete, 15 Dec 2026)
  W.preCalled = play === 'fubar' ? 2 : 3; // C-GEN-RESET-01: the scripted phases (no reset)
  return W;
};

