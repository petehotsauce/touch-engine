// The sub box moves on the engine (Pete, 15 Dec 2026). Box out: after defending a set on our own line we drive out
// and sub the middle pod (L-SUB-01) as we go. Each role follows the line of the first model's drawn version, with the
// passes and pick-ups at the scripted moments, while the defence plays for real; the script's clock is re-set at each
// real touch so the next phase starts from where the touch actually happened. Box in: the fresh players come on and
// attack (Slip and sweep, Step inside). After the script, open play.
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';
import { openPlay } from './moves.js';
import { support } from './read.js';
import RULES from '../rules.json' with { type: 'json' };
const SO = (RULES['C-ATT-SUBOFF-01'] && RULES['C-ATT-SUBOFF-01'].settings) || {};
const TP = (RULES['C-RUCK-TEMPO-01'] && RULES['C-RUCK-TEMPO-01'].settings) || {};

const toward = (me, x, y, k = 3) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1, sp = Math.min(PHY.vmax, d * k); return { vx: dx / d * sp, vy: dy / d * sp }; };
// C-RUCK-TEMPO-01 (Pete, 15 Dec 2026, the Standard v piston touch two: the wing ran past the ball, then circled back):
// the half brakes onto the ball so he stops at it (no faster than he can stop in the distance left), from behind it;
// only if he is well in front of it does he go round.
function halfIn(W, me) {
  const b = W.ball.pos, tx = b[0], ty = b[1] + 0.3;
  if (me.p[1] < b[1] - 1.5 && Math.abs(me.p[0] - b[0]) < 2) return toward(me, b[0] + (Math.sign(me.p[0] - b[0]) || 1) * 1.2, b[1] + 1, 5);
  const dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1, sp = Math.min(PHY.vmax, Math.sqrt(2 * PHY.a0 * Math.max(0, d - 0.5)) + 1, d * 5);
  return { vx: dx / d * sp, vy: dy / d * sp };
}
// C-RUCK-TEMPO-01 (Pete, 15 Dec 2026, the Long v piston: a pass straight back to the wing): moving up the pitch
// efficiently, a runner's pass goes out to a man beside him, not straight back to one behind him.
const upPitch = (me, r) => Math.abs(r.p[0] - me.p[0]) >= Math.max(1.5, 0.7 * (r.p[1] - me.p[1]));
// where a runner will be touched, about half a second on (for the men anticipating the ruck)
const ahead = (r, t = 0.5) => [clamp(r.p[0] + r.v[0] * t, 1.5, 48.5), r.p[1] + r.v[1] * t];
function chooseHalf(W, named, skip = []) {
  const P = W.P, b = W.ball.pos || W.ruck.mark, dd = q => len(P[q].p[0] - b[0], P[q].p[1] - b[1]), free = q => q !== W.ruck.dumper && P[q] && !P[q].mem.subOff && !P[q].mem.entering;
  if (free(named) && dd(named) <= Math.max(4, (W.ruck.rollAt - W.t + (TP.pick_s ?? 0.5)) * PHY.vmax * 0.8)) return named;
  return W.A.filter(q => free(q) && !skip.includes(q)).sort((a, c) => dd(a) - dd(c))[0] || W.A.filter(free).sort((a, c) => dd(a) - dd(c))[0] || named;
}
// a pass he can see is through a defender's hands isn't thrown (Pete, 15 Dec 2026: their link, biting in on the
// sweeper, was intercepting his pass to the near link): every onside defender, carrying on his course for a reaction
// time, must stay more than lane_m from the ball's path
function laneClear(W, me, to) {
  const f = W.planPass ? W.planPass(me.id, to) : null; if (!f) return true;
  for (const id of W.D) { const d = W.P[id]; if (!d.onside || d.down != null) continue;
    for (let t = 0.1; t <= f.T; t += 0.05) { const k = t / f.T, bx = f.p0[0] + (f.p1[0] - f.p0[0]) * k, by = f.p0[1] + (f.p1[1] - f.p0[1]) * k, r = Math.min(t, TP.lane_look_s ?? 0.6);
      if (len(d.p[0] + d.v[0] * r - bx, d.p[1] + d.v[1] * r - by) < (TP.lane_m ?? 1.3)) return false; } }
  return true;
}
const runAt = (me, x, y, sp = PHY.vmax) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * sp, vy: dy / d * sp }; };

/*
 * Box out, built from the blocks on Jon's descriptions (Pete, 15 Dec 2026: ignore the drawn versions). Our box is on
 * the left, so "near" is our left (LW, LL, LM) and "far" our right (RM, RL, RW). Each move is a list of phases, one per
 * touch: who passes to whom and when (now; after drawing a defender; after holding; a quick catch-pass), where the
 * runner aims (a channel between two of their defenders, or the touchline lane towards our box), the half at the
 * next ruck, the options (the inside ball only to beat a hard shooter from the side), what the others do (backdoor,
 * wrap, trail inside, come to the middle as the offload option) and who subs when (L-SUB-01). After the last phase,
 * open play with whoever is on.
 */
const D = (W, id) => W.P[id];
const gap = (a, b, lean = 0.5) => W => { const A = D(W, a), B = D(W, b); return [A.p[0] + (B.p[0] - A.p[0]) * lean, Math.min(A.p[1], B.p[1]) - 1]; };
const atDef = (a, side = 0) => W => { const A = D(W, a); return [A.p[0] + side, A.p[1] - 1]; };
const boxLane = (x = 6) => (W, me) => [x, me.p[1] - 10];        // up the touchline lane towards our box
const toMiddle = (W, me) => [25, me.p[1] - 10];
// a punching line straight at our box: the box is beside the pitch from 25 to 45 m out (Pete, 15 Dec 2026: running at it
// from our end is mostly forward); level with it or past it, up the touchline
const BOXC = [1.5, 35];
const toBox = (W, me) => me.p[1] > BOXC[1] + 3 ? [BOXC[0], BOXC[1]] : [BOXC[0], me.p[1] - 8];
// straightening at a defender to fix him: square up the pitch, drifting only a little towards his inside shoulder
const straight = (a, side = 1) => (W, me) => [Math.max(D(W, a).p[0] + side, me.p[0] - 4.5), me.p[1] - 8]; // at his inside shoulder, no flatter than about 30 degrees
const MOVES = {
  'out-standard': { ball: 'RL', set: 'far', phases: [
    { passes: { RL: { to: 'RM', when: 'now' }, RM: { to: 'LM', when: 'draw', draw: 'dRM' } }, carry: { LM: gap('dLM', 'dRM', 0.4), RM: gap('dRM', 'dRL') }, half: 'RM',
      prep: { RL: 'sweep', RW: 'wide', LL: 'wide', LW: 'wide' } },
    // Pete (15 Dec 2026): Jon's Standard is a 33 back door with the intention to pass into a 21. The half waits for the
    // far link to come round the back of the ruck; he straightens at their link and the near link runs into the 21.
    { passes: { RM: { to: 'RL', when: 'sweep' }, RL: { to: 'LL', when: 'draw', inside: 'LM' } }, carry: { RL: straight('dLL', 1), LL: gap('dLW', 'dLL', 0.4), LM: boxLane(9) }, half: 'LW', halfIf: { LM: 'RL' },
      prep: { RL: 'sweep', LM: 'insideWing', RW: 'wide', LL: 'outRL', LW: 'wideFollow' }, subOnPass: ['RM', 'RL'], subIfDumper: { LM: ['LM', 'RL'] }, subOnTouch: true },
    { passes: { LW: { to: 'LM', when: 'now' }, RL: { to: 'LL', when: 'now' } }, carry: { LM: toBox, LL: boxLane(6) }, half: 'LW', subOnTouch: true, prep: { RW: 'wide', LM: 'nextHalf' } },
    { subOnTouch: true }] },
  // Pete (15 Dec 2026): the Long is a 32 long into a 23 back door. The far middle takes touch one in the 32 channel (their
  // middle and link) and the far link comes in to half and throws the long ball to the near middle bouncing out, who
  // attacks the gap between their middle and link and gives it to the near link: the link goes down, kicking out into
  // the 21 for touch two (the 23). The near middle comes across to half and waits for the far link sweeping round the
  // back towards our box, who takes their toucher on the outside for touch three (or gives it to the wing against a
  // hard shooter, and is half). Then the wing at half.
  'out-long': { ball: 'RL', set: 'far', phases: [
    // Pete (15 Dec 2026): the near middle runs a short line at the ruck first, then bounces out for the long ball; the
    // far middle, the first runner, bounces out round their toucher after the touch to check their defence, and subs
    // once the near link has his touch.
    { passes: { RL: { to: 'RM', when: 'now' } }, carry: { RM: gap('dRM', 'dRL', 0.35) }, half: 'RL', prep: { LM: 'shortBounce', RW: 'wide' } },
    { passes: { RL: { to: 'LM', when: 'hold', hold: 0.6 }, LM: { to: 'LL', when: 'draw' } }, carry: { LM: gap('dLM', 'dLL', 0.6), LL: gap('dLW', 'dLL', 0.65) }, half: 'LW', prep: { LM: 'shortBounce', RM: 'bounceOut', RL: 'sweepAnt', RW: 'wide', LW: 'heels', LL: 'checkWide' }, subOnTouch: true },
    { subNow: ['RM'], passes: { LW: { to: 'RL', when: 'sweep' }, RL: { to: 'LM', when: 'shooter' } }, carry: { RL: gap('dLW', 'dLL', 0.5), LM: boxLane(6) }, half: 'LW', halfIf: { LM: 'RL' }, prep: { RW: 'wide', RL: 'sweep', LM: 'nextHalf' }, subOnTouch: true },
    { subOnTouch: true }] },
  'out-cascade-hands': { ball: 'RL', set: 'far', phases: [
    { passes: { RL: { to: 'RM', when: 'now' }, RM: { to: 'LM', when: 'hold', hold: 0.8 }, LM: { to: 'LL', when: 'now', skip: { to: 'LW', if: 'dLL', on: 'LL' } } }, carry: { LL: boxLane(7), LW: boxLane(4) }, half: 'LL', halfIf: { LL: 'LW' }, subOnPass: ['RL'], prep: { RW: 'middle' } },
    // Pete (15 Dec 2026): after touch one the runners take a pop right next to the half and run a punching line straight
    // at our box (as in the Standard), each subbing after his touch.
    { passes: { LL: { to: 'LM', when: 'now' }, LW: { to: 'LM', when: 'now' } }, carry: { LM: toBox }, half: 'LW', subOnPass: ['LL'], subOnTouch: true, prep: { RW: 'middle', LM: 'nextHalf' } },
    { passes: { LW: { to: 'RM', when: 'now' } }, carry: { RM: toBox }, half: 'LW', subOnTouch: true, prep: { RW: 'middle', RM: 'nextHalf' } },
    { subOnTouch: true }] },
  'out-doyalson': { ball: 'RL', set: 'far', subNow: ['LL'], phases: [
    { passes: { RL: { to: 'RM', when: 'now' } }, carry: { RM: gap('dRM', 'dRL') }, half: 'RL', prep: { RW: 'backdoor-mid', LM: 'hold', LW: 'middle' } },
    { passes: { RL: { to: 'RW', when: 'now' }, RW: { to: 'LM', when: 'shooter' } }, carry: { RW: gap('dLM', 'dRM'), LM: gap('dLM', 'dRM', 0.3) }, half: 'RM', halfIf: { LM: 'RW' }, subOnPass: ['RL'], prep: { LM: 'inside', LW: 'middle' }, subIfDumper: { RW: ['LM'], LM: ['LM', 'RM'] } },
    { passes: { RM: { to: 'LW', when: 'now' }, RW: { to: 'LW', when: 'now' } }, carry: { LW: atDef('dLL', 1) }, half: 'RW', subOnPass: ['RM'], prep: { LL: 'join' } },
    { passes: { RW: { to: 'LL', when: 'now' } }, carry: { LL: toMiddle }, half: 'LW' },
    {}] },
  'out-cascade': { ball: 'LL', set: 'near', subNow: ['RL'], phases: [
    { passes: { LL: { to: 'LM', when: 'now' } }, carry: { LM: boxLane(7) }, half: 'LW', prep: { LL: 'wrap', RM: 'closer', RW: 'middle' } },
    { passes: { LW: { to: 'LL', when: 'now' }, LL: { to: 'RM', when: 'shooter' } }, carry: { LL: boxLane(7), RM: boxLane(9) }, half: 'LW', subOnTouch: true, subOnPass: ['LL'], prep: { RM: 'inside', RW: 'middle' } },
    { passes: { LW: { to: 'RM', when: 'now' }, LL: { to: 'RM', when: 'now' } }, carry: { RM: boxLane(7) }, half: 'LW', subOnTouch: true, prep: { RW: 'middle' } },
    { subOnTouch: true }] },
};
const SETUP = {
  far: { LW: [5, 62], LL: [13, 63.5], LM: [21, 65.5], RM: [31, 66], RL: [42.5, 63], RW: [44.5, 62.2] },   // the ball with RL on the far side; RW stepped over
  near: { LW: [5.5, 62.2], LL: [8, 63], LM: [14, 66.5], RM: [24, 65], RL: [36, 63.5], RW: [44, 63] },     // the ball with LL near our box; LW stepped over
};
export const BOXOUT = MOVES, BOXSETUP = SETUP;
// the phase's runners (who carry, or sweep, or are fed): they know it is their job to run, so they hold their depth and
// are never the stand-in half (C-RUCK-TEMPO-01)
const runners = PH => [...Object.keys(PH.carry || {}), ...Object.entries(PH.prep || {}).filter(([, v]) => ['sweep', 'shortBounce', 'nextHalf', 'checkWide', 'outRL'].includes(v)).map(([k]) => k), ...Object.values(PH.passes || {}).map(r => r.to)];

export function subOut(id0) {
  const M = MOVES[id0];
  return function sub(W, me) {
    const S = W._sb || (W._sb = { k: -1, passT: {}, done: {} }), id = me.id, k = W.touches;
    if (k >= M.phases.length - 1 && !(M.phases[k] && M.phases[k].passes)) { subSchedule(W, M, S); return openPlay(W, me); }
    subSchedule(W, M, S);
    const PH = M.phases[k] || {}, c = W.carrier(), sub = q => W.P[q] && !W.P[q].mem.subOff && !W.P[q].mem.entering;
    // the ruck: the half (the move's, else the closest man free) goes to the ball, the dumper plays it
    if (W.ball.state === 'ground' && W.ruck) {
      if (!W.ruck.half) {
        const prev = M.phases[k - 1] || {}, m = W.ruck.mark, dd = q => len(W.P[q].p[0] - m[0], W.P[q].p[1] - m[1]);
        let h = (prev.halfIf && prev.halfIf[W.ruck.dumper]) || prev.half || 'LW';
        if (h === W.ruck.dumper || !sub(h) || dd(h) > Math.max(4, (W.ruck.rollAt - W.t + (TP.pick_s ?? 0.5)) * PHY.vmax * 0.8)) h = W.A.filter(q => q !== W.ruck.dumper && sub(q) && !runners(M.phases[k] || {}).includes(q)).sort((a, b) => dd(a) - dd(b))[0] || h;
        W.ruck.half = h; // C-RUCK-TEMPO-01: the named half only if he can be there on time
      }
      if (id === W.ruck.half) return halfIn(W, me); // C-RUCK-TEMPO-01: in from behind, braking onto the ball
      if (id === W.ruck.dumper) return { vx: clamp((W.ruck.mark[0] - me.p[0]) * 4, -3, 3), vy: clamp((W.ruck.mark[1] + 0.3 - me.p[1]) * 4, -3, 3) };
    }
    if (c && c.id === id) return carry(W, me, PH, S);
    return place(W, me, PH, M.phases[k + 1] || {}, c);
  };
}
// Who subs when: listed at the start; on passing; after his touch, once the ball is picked up; or the dumper's call.
function subSchedule(W, M, S) {
  if (S.afterPass && S.afterPass.length) S.afterPass = S.afterPass.filter(id => { if (W.ball.who === id) return true; W.subOff(id); return false; }); // once the ball has left his hands
  if (S.k === W.touches) { for (const id of (S.pend || [])) if (W.ruck && W.ruck.pickedAt != null) { W.subOff(id); S.pend = S.pend.filter(x => x !== id); } return; }
  S.k = W.touches; if (S.k === 0) for (const id of (M.subNow || [])) W.subOff(id);
  for (const id of ((M.phases[S.k] || {}).subNow || [])) W.subOff(id);
  const prev = M.phases[S.k - 1];
  if (prev && W.ruck && W.ruck.dumper) { const d = W.ruck.dumper; S.pend = (prev.subIfDumper && prev.subIfDumper[d]) || (prev.subOnTouch ? [d] : []); }
}
function carry(W, me, PH, S) {
  const id = me.id, rule = PH.passes && PH.passes[id], P = W.P, pass = to => (P[to] && P[to].p[1] >= me.p[1] + 0.3 && !P[to].mem.subOff && !P[to].mem.entering && (W.half === id || upPitch(me, P[to])) && laneClear(W, me, to)) ? to : null;
  const close = W.D.map(q => P[q]).filter(d => d.onside && d.down == null).map(d => ({ d, L: len(d.p[0] - me.p[0], d.p[1] - me.p[1]) })).sort((a, b) => a.L - b.L)[0];
  const held = W.t - (W.heldSince ?? W.t);
  const go = to => { if (PH.subOnPass && PH.subOnPass.includes(id)) (S.afterPass = S.afterPass || []).push(id); S.passed = id; return { vx: me.v[0], vy: me.v[1], pass: to }; };
  if (rule) {
    // the skip (Pete's Hands into Cascade): their link pressing ours, so it goes straight out to the wing
    let to = rule.to; if (rule.skip && P[rule.skip.if] && P[rule.skip.on] && len(P[rule.skip.if].p[0] - P[rule.skip.on].p[0], P[rule.skip.if].p[1] - P[rule.skip.on].p[1]) < 4) to = rule.skip.to;
    const danger = close && close.L < 2.4;
    // the back door (B-33-01, mirrored): the half waits for the sweeper to come round behind him towards our box
    const sw = rule.when === 'sweep' && P[to], tight = me.p[0] < (TP.sweep_room_m ?? 12);  // no room to go round towards the box: a pop to him as he arrives
    const round = sw && sw.p[1] >= me.p[1] + 0.3 && ((sw.p[0] < me.p[0] - 0.5 && sw.v[0] < -1) || (tight && len(sw.p[0] - me.p[0], sw.p[1] - me.p[1]) < 3.5));
    const due = rule.when === 'now' || (rule.when === 'sweep' && (round || held > (TP.wait_s ?? 1))) || (rule.when === 'hold' && held >= (rule.hold ?? 0.8)) || (rule.when === 'draw' && ((close && close.L < 3.2) || held > 1.6)) || danger;
    // the inside ball only to beat a hard shooter from the side (Jon), otherwise the planned pass or the touch
    if (rule.inside && close && close.L < 5) { const d = close.d, sideOn = Math.abs(d.p[0] - me.p[0]) > Math.abs(d.p[1] - me.p[1]) * 0.8, hard = d.v[1] > 3 || len(d.v[0], d.v[1]) > 4.5; if (sideOn && hard && pass(rule.inside)) { W.log('read', { who: id, why: `a hard shooter from the side: inside to ${rule.inside}`, to: rule.inside }); return go(rule.inside); } }
    if (rule.when === 'shooter') { if (close && close.L < 4.5 && close.d.v[1] > 2.5 && pass(to)) { W.log('read', { who: id, why: `a shooter on him: to ${to}`, to }); return go(to); } }
    else if (due && pass(to)) return go(to);
    else if (W.half === id && held > (rule.when === 'sweep' ? (TP.wait_s ?? 1) : rule.when === 'hold' ? (rule.hold ?? 0.8) + (TP.wait_s ?? 1) : 0.5)) { const o = W.A.map(q => P[q]).filter(q => q.id !== id && pass(q.id)).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0]; if (o) return go(o.id); }
    if (W.half === id) return { vx: 0, vy: 0 };
  } else if (W.half === id) { const o = W.A.map(q => P[q]).filter(q => q.id !== id && pass(q.id)).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0]; return o ? go(o.id) : { vx: 0, vy: 0 }; }
  if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
  const tg = PH.carry && PH.carry[id] ? PH.carry[id](W, me) : [me.p[0], me.p[1] - 10];
  // C-ATT-SUBOFF-01 (Pete, 15 Dec 2026): a runner who subs after his touch gets off efficiently: he drives towards our
  // box (the left touchline), never infield, so his run off after the touch is short.
  const subbing = PH.subOnTouch || (PH.subIfDumper && PH.subIfDumper[id] && PH.subIfDumper[id].includes(id));
  if (subbing && SO.on !== false) { // his line runs at our box: never further infield than the straight line from him to it
    const ahead = Math.max(1, me.p[1] - tg[1]), k = me.p[1] > BOXC[1] + 3 ? Math.min(1, ahead / (me.p[1] - BOXC[1])) : 1;
    tg[0] = Math.min(tg[0], me.p[1] > BOXC[1] + 3 ? me.p[0] + (BOXC[0] - me.p[0]) * k : me.p[0] - (SO.box_lean ?? 0.35) * ahead); }
  return runAt(me, clamp(tg[0], 1.5, 48.5), Math.min(tg[1], me.p[1] - 2));
}
function place(W, me, PH, NX, c) {
  const id = me.id, P = W.P, by = W.ball.state === 'ground' ? W.ball.pos[1] : c ? c.p[1] : W.ball.state === 'air' ? W.ball.flight.p1[1] : me.p[1], bx = W.ball.state === 'ground' ? W.ball.pos[0] : c ? c.p[0] : W.ball.state === 'air' ? W.ball.flight.p1[0] : me.p[0];
  const prep = (PH.prep || {})[id], holder = c || (W.half && P[W.half]);
  // the man the next pass is for: at pace onto it, from behind the ball
  // C-RUCK-TEMPO-01 (Pete, 15 Dec 2026): the man who will be half at the next ruck knows it: once the ball has gone on to
  // the man who will take the touch, he tracks him close behind, so he is at the ball as it goes down
  if (PH.half === id && c && c.id !== id && W.A.includes(c.id) && (!prep || ['shortBounce', 'inside', 'insideWing'].includes(prep)) && !(PH.passes && PH.passes[c.id] && PH.passes[c.id].to === id))
    { const q = ahead(c); return toward(me, clamp(q[0] + (Math.sign(25 - q[0]) || 1) * 1, 1.5, 48.5), q[1] + 2, 6); }
  const feedTo = holder && PH.passes && PH.passes[holder.id] && PH.passes[holder.id].to;
  if (feedTo === id && holder && !prep) { const tg = PH.carry && PH.carry[id] ? PH.carry[id](W, me) : [me.p[0], by - 10]; const ty = Math.max(by + 1.5, Math.min(me.p[1], by + 3)); return toward(me, clamp(tg[0] + (bx - tg[0]) * 0.3, 2, 48), W.ball.state === 'ground' ? by + 3 : ty, 4); }
  if (prep === 'backdoor' || prep === 'backdoor-mid') { // round the back of the ruck, towards our box (or the middle), deep
    const tx = prep === 'backdoor' ? Math.min(me.p[0], bx - 4) : 25; return toward(me, tx, by + 3.5, 4); }
  // the sweeper who knows the next ruck is coming (the Long's 21): once the ball goes to the near link he goes to the
  // half's inside, deep, beside where that touch will be, to take the pop straight away (C-RUCK-TEMPO-01)
  if (prep === 'sweepAnt' && W.ball.who !== id) { const tgt = W.ball.state === 'air' ? W.ball.flight.to : holder && holder.id;
    if (tgt === 'LL' && P.LL) { const q = ahead(P.LL); return toward(me, clamp(q[0] + 2, 3, 48), q[1] + 2.5, 6); } }
  if ((prep === 'sweep' || prep === 'sweepAnt') && W.ball.who !== id) {
    // Round the back of the ruck in one fluid arc (C-ATT-SWEEP-01; Pete, 15 Dec 2026): he curves round a point about
    // 1.5 m behind the ball (never more than 3 m deep), never into the ruck, and keeps moving; while the ball is still down he eases so he comes
    // past the half as it is picked, then goes flat out through the catch point on our box side.
    const cx = bx, cy = by + 1.6, r = 2.2, a0 = Math.atan2(me.p[1] - cy, me.p[0] - cx), ah = me.p[0] > bx - 1 ? a0 + 0.6 : a0; // step round the circle towards our box (anticlockwise seen from behind)
    const down = W.ball.state === 'ground' && W.ruck && !W.ruck.pickedAt;
    // no room to go round towards our box (the ruck by our touchline): he sits on the half's inside, deep, and takes a pop
    // straight up the pitch (C-RUCK-TEMPO-01)
    if (bx < (TP.sweep_room_m ?? 12)) { // ...and times his run so he takes it at pace (Pete, 15 Dec 2026: the third touch should be near halfway)
      if (W.ball.state === 'ground') return toward(me, bx + 1.6, by + 3, 4);
      return runAt(me, bx + 0.8, by - 8, PHY.vmax); }
    // round already with the ball still down: he hovers, moving, just outside the half on our box side and goes on the pick
    if (down && me.p[0] <= bx - 1) return toward(me, bx - 3, by + 1.5, 3);
    const tx = me.p[0] > bx - 1 ? cx + r * Math.cos(ah) : bx - 4, ty = me.p[0] > bx - 1 ? clamp(cy + r * Math.sin(ah), by + 1.2, by + 3) : by + 1.2;
    const sp = down ? Math.max(3, Math.min(PHY.vmax, len(me.p[0] - (bx - 2), me.p[1] - by) / Math.max(0.3, (W.ruck.rollAt ?? W.t) - W.t + 0.4))) : PHY.vmax;
    return runAt(me, tx, ty, sp); }
  // the inside ball for the far link; once it has gone out to the near link, he gets to the box side of the coming ruck,
  // deep, to drive up the wing next (Pete, 15 Dec 2026: he was left infield and ran the drive from the middle)
  if (prep === 'insideWing') { const tgt = W.ball.state === 'air' ? W.ball.flight.to : holder && holder.id;
    // (Pete, 15 Dec 2026: he anticipates the 21 too: with the far link on the ball he is already on his way across behind
    // him towards the box side, and once it goes to the near link he is beside where that touch will be, to take the pop)
    if (tgt && tgt !== 'RL' && tgt !== 'RM' && P[tgt]) { const q = ahead(P[tgt]); return toward(me, clamp(q[0] + 1.2, 3, 48), q[1] + 1.6, 6); }
    if (holder && holder.id === 'RL' && P.LL) return toward(me, clamp((holder.p[0] + P.LL.p[0]) / 2 + 1, 3, 48), holder.p[1] + 3, 5); }
  // the punching line (Pete, 15 Dec 2026): right next to the half on his inside, to take a pop and run straight at our box
  if (prep === 'nextHalf' && W.ball.who !== id) { const h = W.half && P[W.half]; if (W.ball.state === 'hold' && h && W.ball.who === h.id) return runAt(me, h.p[0] - 0.5, h.p[1] + 0.6, 5); return toward(me, clamp(bx + 1.2, 3, 48), by + 1.6, 5); }
  if (prep === 'insideWing' || prep === 'wingDeep') return toward(me, clamp(Math.min(bx - 2.5, 10), 4, 48), by + 3, 4); // deep on the box side of the ruck, to drive up the wing
  // a short line at the ruck while the ball is down, then bouncing out at pace for the long ball once the half has it
  if (prep === 'shortBounce' && W.ball.who !== id) {
    if (W.ball.state === 'ground' || (c && c.id !== W.half && W.touches === 0)) { me.mem.shortX ??= me.p[0] + 1.5; return toward(me, Math.min(bx - 5, me.mem.shortX), by + 2, 5); } // short and hard at their middle, not across to the ruck
    const g = PH.carry && PH.carry[id] ? PH.carry[id](W, me) : [bx - 8, by]; return runAt(me, Math.min(g[0], me.p[0] - 1), by + 1.5, PHY.vmax); }
  // the dumper bounces out round the outside of their toucher (away from our box) to check their defence
  if (prep === 'bounceOut') { const t = W.ruck && W.P[W.ruck.toucher]; return toward(me, clamp((t ? t.p[0] : bx) + 3.5, 3, 48), by + 1, 5); }
  // checks his run (Pete, 15 Dec 2026, the Long): holds his width outside their link, a little deeper, until the pass
  // comes, instead of drifting infield onto the man passing to him; then on at pace (the catch is the world's)
  if (prep === 'checkWide' && W.ball.who !== id) { const ln = Math.min(me.lane ?? 13, P.dLL.p[0] - 3), hold = holder && holder.id === 'LM' ? 2 : 3;
    return toward(me, clamp(Math.min(ln, (holder ? holder.p[0] : bx) - 5), 3, 48), Math.max(by, holder ? holder.p[1] : by) + hold - 1, 3); }
  // C-ATT-WINGHALF-01 (Pete, 15 Dec 2026): a team-mate running in the wing's channel: the wing is on his heels, just
  // behind and outside him, ready to be half the moment he is touched; otherwise he holds his width level with the play
  if (prep === 'heels') { const r = c && c.id !== id && W.A.includes(c.id) ? c : (W.ball.state === 'air' && P[W.ball.flight.to]) || null;
    if (r && r.id !== id && Math.abs(r.p[0] - (me.lane ?? 5)) < (SO.channel_m ?? 9)) { const q = ahead(r, 0.3); return toward(me, clamp(q[0] - 1, 1.5, 48.5), q[1] + 1.5, 6); }
    return toward(me, id[0] === 'L' ? 3 : 47, by + 1.5, 3); }
  if (prep === 'inside' && holder) return toward(me, holder.p[0] + 3, holder.p[1] + 2, 4);   // trailing on the carrier's inside (towards the middle)
  if (prep === 'wrap' && holder) return toward(me, holder.p[0] - 2.5, holder.p[1] + 1.5, 4);  // round the outside, towards our box
  if (prep === 'middle') return toward(me, 25, by + 3, 3);                                     // the offload option in the middle
  if (prep === 'drift') return toward(me, bx - 8, by + 3, 3);                                  // drifting out for the long ball
  if (prep === 'closer') return toward(me, bx + 4, by + 3, 3);
  if (prep === 'follow' && holder) return toward(me, holder.p[0] - 1, holder.p[1] + 2, 4);   // the wing tracking the carrier to be half
  if (prep === 'outRL') { const rl = P.RL; return toward(me, clamp(Math.min(rl.p[0] - 6, P.dLL.p[0] - 2.5, me.lane ?? 13), 3, 48), Math.max(rl.p[1] + 2.5, by + 1.5), 4); }
  // the wing holds his width until the ball goes to the man inside him, then comes in to be the next half
  // (Pete, 15 Dec 2026: the 21 is part of the move, so he anticipates it: he holds his width level with the play, not deep,
  // and once the ball is on its way to the near link he goes flat out to where that touch will be, to be half on arrival)
  if (prep === 'wideFollow') { const tgt = W.ball.state === 'air' ? W.ball.flight.to : holder && holder.id; if (tgt && tgt === 'LL' && P.LL) { const q = ahead(P.LL); return toward(me, q[0] - 1, q[1] + 1.8, 6); } return toward(me, id[0] === 'L' ? 3 : 47, by + 1.5, 3); } // wide of the backdoor runner, outside their link, within a pass // the near link, wide of the backdoor runner but within a pass
  if (prep === 'hold') return toward(me, me.lane ?? me.p[0], by + 3, 2);
  if (prep === 'wide') return toward(me, id[0] === 'L' ? (id === 'LW' ? 3 : 8) : (id === 'RW' ? 47 : 42), by + 2.5, 3);
  // C-RUCK-TEMPO-01 (Pete, 15 Dec 2026): the man who will be half at the next ruck knows it and tracks the carrier, close
  // behind, so he is at the ball as it goes down (unless the move gives him another job)

  // the next phase's runner sets his depth
  if (NX.carry && NX.carry[id]) return toward(me, clamp(bx + (me.p[0] - bx) * 0.6, 2, 48), by + 3, 3);
  if (me.mem.entering || me.mem.subOnAt != null) return toward(me, clamp(me.lane ?? 20, 3, 47), by + 4, 4); // fresh legs: onto the pitch behind the ball
  return c ? support(W, me, c) : toward(me, me.lane ?? me.p[0], by + 3, 2);
}

/**
 * One script (Pete, 15 Dec 2026): the sub-off move, then the sub-on move, both on the engine. The out move runs its
 * phases; once they are done (after touch 3 in the Standard, with the wing at half) the in move takes over: the wing
 * feeds the fresh men coming on. The out move's last subs still go off as scheduled.
 */
export function subChain(outId, inId) {
  const M = MOVES[outId], o = subOut(outId), i = inId === 'open' ? openPlay : subIn(inId === 'in-step'), n = M.phases.length - 1;
  return function chain(W, me) {
    if (W.touches < n) return o(W, me);
    if (W._sb) subSchedule(W, M, W._sb);
    if (W.touches === n && W.ruck && !W.ruck.half && W.ruck.dumper !== 'LW') W.ruck.half = 'LW'; // the hand-over ruck only (it was every ruck after it: the wing was half from 30 m away)
    return i(W, me);
  };
}

/** Box in (touch 4 onwards, the fresh men coming on): Slip and sweep, or Step inside. */
export function subIn(step) {
  return function subin(W, me) {
    const id = me.id, P = W.P, c = W.carrier(), S = W._si || (W._si = { phase: 0, base: W.touches }); // base: the touch the move starts after (3 on its own; the out move's last touch in one script)
    if (W.touches > S.base + 1 || S.open) return openPlay(W, me);
    const half = P.LW, dLM = P.dLM, dLL = P.dLL, dRM = P.dRM;
    // The ball is down at the mark with LW as half until the right middle is on and coming round.
    if (W.ball.state === 'ground' && W.ruck) {
      if (!W.ruck.half) W.ruck.half = chooseHalf(W, S.phase === 0 ? 'LW' : 'LM'); // never the dumper, a man going off, or one who can't be there in time
      if (id === W.ruck.half) {
        // the half waits beside the ball until the right middle is coming round on his arc, then picks and feeds him
        if (S.phase === 0 && id === 'LW') { S.waitFrom ??= Math.max(W.t, W.ruck.rollAt ?? W.t); const rm = P.RM, ready = W.t - S.waitFrom > (TP.wait_s ?? 1) || rm.p[0] > W.ball.pos[0] - 2.5 && rm.v[0] > 2 && rm.p[1] > W.ball.pos[1] + 0.5 && !rm.mem.entering; if (!ready) return toward(me, W.ball.pos[0] - 1.2, W.ball.pos[1] + 0.8, 3); }
        return halfIn(W, me);
      }
      if (id === W.ruck.dumper) return { vx: 0, vy: 0 };
      if (S.phase === 1 && step && id === 'RL') return runAt(me, Math.min(48, (W.ball.pos[0]) + 14), W.ball.pos[1] + 2.5, PHY.vmax); // sweeping wide outside
      if (S.phase === 1 && !step) { S.open = true; return openPlay(W, me); } // the scoop: arrows from here
    }
    if (W.touches > S.base && S.phase === 0) S.phase = 1;
    W.latch = S.phase === 0 ? 'RM' : null; // the latch: the one man coming on whom the half may pass to (C-ATT-SUBPOS-01)
    if (S.phase === 1) {
      if (step && c && c.id === 'LM' && W.half === 'LM' && P.RL.p[1] >= me.p[1] - 0.3) return { vx: 0, vy: 0, pass: 'RL' };
      if (step && c && c.id === 'RL') { if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true }; const w = P.dRW; if (P.RW && w && len(w.p[0] - me.p[0], w.p[1] - me.p[1]) < 2.5 && P.RW.p[1] >= me.p[1] + 0.3) return { vx: me.v[0], vy: me.v[1], pass: 'RW' }; return runAt(me, Math.min(46, me.p[0] + 2), me.p[1] - 8); } // 2 on 1 with our winger
      if (c && c.id === 'RW') { if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true }; return runAt(me, 46, me.p[1] - 8); }
      S.open = true; return openPlay(W, me);
    }
    // Phase 0: the fresh men come on. The right link first, sprinting to his spot; the right middle round the back of
    // the half on a backdoor arc to take it at pace; the left middle close behind him (the scoop, or the next half).
    const hx = W.ball.state === 'ground' ? W.ball.pos[0] : half.p[0], hy = W.ball.state === 'ground' ? W.ball.pos[1] : half.p[1];
    // whoever is half (the wing, or the man standing in for him) feeds the latch, else the next man on, else plays it
    if (c && c.id === id && id !== 'RM') { const rm = P.RM; if (rm.p[1] >= me.p[1] + 0.3 && !rm.mem.entering && !rm.mem.subOff) return { vx: 0, vy: 0, pass: 'RM' }; const o = ['LM', 'LL', 'RL', 'LW'].filter(k => k !== id).map(k => P[k]).find(q => q.p[1] >= me.p[1] + 0.3 && !q.mem.entering && !q.mem.subOff && upPitch(me, q)); return o ? { vx: 0, vy: 0, pass: o.id } : openPlay(W, me); }
    if (id === 'RL') return toward(me, step ? 40 : 37, hy + 2, 4);
    if (id === 'RW') return toward(me, 45, hy + 1.5, 2);
    if (id === 'LL') return toward(me, 13, hy + 3, 3);
    if (id === 'LW') {
      if (c && c.id === 'LW') { const rm = P.RM; if (rm.p[1] >= hy + 0.3) return { vx: 0, vy: 0, pass: 'RM' }; const o = ['LM', 'LL', 'RL'].map(k => P[k]).find(q => q.p[1] >= hy + 0.3 && !q.mem.entering); return o ? { vx: 0, vy: 0, pass: o.id } : openPlay(W, me); } // nobody on yet: he plays it himself rather than standing with it (C-RUCK-TEMPO-01)
      return toward(me, hx - 3, hy - 0.5, 2);
    }
    if (id === 'RM') {
      if (c && c.id === 'RM') {
        if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
        if (!step) return runAt(me, (dLL.p[0] + dLM.p[0]) / 2, Math.min(dLL.p[1], dLM.p[1]) - 1); // the 32 short: between their middle and link
        // Step inside: drag across as far as he can, then back in hard on the inside of their right middle (the 33).
        if (!me.mem.stepIn && (me.p[0] > dRM.p[0] - 1 || me.p[0] > 30)) me.mem.stepIn = true;
        return me.mem.stepIn ? runAt(me, dRM.p[0] - 1, dRM.p[1] - 1) : runAt(me, Math.min(34, dRM.p[0]), me.p[1] - 1.5);
      }
      // the backdoor arc round behind the half: deep first, then across and up onto the ball at pace
      // (in one script he may already be on, beside the half: he drops back round to the box side first, then comes on the arc)
      if (!me.mem.arc && len(me.p[0] - (hx - 2.5), me.p[1] - (hy + 3)) < 1.2) me.mem.arc = true;
      if (!me.mem.arc && me.p[0] > hx - 2.5) return toward(me, hx - 2.5, hy + 3, 4);
      return me.p[0] < hx - 0.5 && !me.mem.arc ? toward(me, hx - 0.5, hy + 3, 4) : runAt(me, hx + 3, hy + 1, PHY.vmax);
    }
    if (id === 'LM') { const rm = P.RM; return toward(me, rm.p[0] - 1.5, rm.p[1] + 2, 3); }
    return { vx: 0, vy: 0 };
  };
}
