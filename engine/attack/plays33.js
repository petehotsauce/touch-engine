// Level 3-4: the 33 platform (middle-middle ruck) and the plays off it, built on the core read, scan, support,
// kick and sweep rules. Two set-ups, as in the legacy playbook:
//  - 'b' (backdoor and ML family): LM carries into the 33 channel and takes the touch between their middles; RM is half.
//  - 'q' (quickie and splitter family): RM carries into the 33 channel and takes the touch; LM is half.
// (The legacy 33 platform has RM shift right and pass inside to LM first; here the ball starts with the carrier.)
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { openPlay } from './moves.js';
import { shouldDive } from './basic.js';
import { readAndPlay, support, passDepth, sweepArc, takeOff, kickOut, kickOutWide, jogLine, dumperClear, unpressured, quickHalf, quickPick, quickPop } from './read.js';

const S = (R['B-33-01'] && R['B-33-01'].settings) || {};
const DUMP = (R['C-DUMP-02'] && R['C-DUMP-02'].settings) || {};
/** Time to cover d metres from speed v0, accelerating at a0 to vmax (E-PHYS-01). */
function runTime(d, v0 = 0) { let t = 0, x = 0, v = v0; while (x < d && t < 10) { v = Math.min(PHY.vmax, v + PHY.a0 * (1 - v / PHY.vmax) * 0.02); x += v * 0.02; t += 0.02; } return t; }
const to = (me, x, y, cap = PHY.vmax, k = 2) => ({ vx: clamp((x - me.p[0]) * k, -cap, cap), vy: clamp((y - me.p[1]) * k, -cap, cap) });
const runAt = (me, x, y, sp = PHY.vmax) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * sp, vy: dy / d * sp }; };
const gapHeels = (a, b, behind = 2.5) => [(a.p[0] + b.p[0]) / 2, Math.min(a.p[1], b.p[1]) - behind];
const halfPass = (W, me, to2, stepS = 0.3) => { if (me.mem.stepT == null) me.mem.stepT = W.t; if (W.t - me.mem.stepT < stepS) return { vx: 0, vy: -4 }; return { vx: 0, vy: -4, pass: to2 }; };

export const FAMILY = { backdoor: 'b', 'backdoor-fake': 'b', 'backdoor-x': 'b', scoop: 'b', 'quickie-bounce': 'q', 'quickie-phase': 'q', 'backdoor-qb': 'b', 'backdoor-step': 'b', ml: 'b', 'ml-passive': 'b', quickie: 'q', 'quickie-open': 'q', splitter: 'q', 'splitter-cut': 'q' };
const roles = fam => fam === 'b' ? { dumper: 'LM', half: 'RM' } : { dumper: 'RM', half: 'LM' };

/** Men outside a carrier on the side he attacks: wide and deep for the overlap; everyone else matches his angle. */
function outside(W, me, c, side) {
  if (Math.sign(me.p[0] - c.p[0]) !== side) return support(W, me, c);
  // The overlap men (as the Short screen's 3 on 2, overnight 14-15 Dec 2026): they hold their width, halfway between
  // their lane and 4 m apart outside the carrier, and run up at his forward pace, staying behind him for a legal ball.
  const k = Math.max(1, Math.round(Math.abs(me.p[0] - c.p[0]) / 5)), sp = 4 * (unpressured(W, c) ? ((R['C-ATT-ENGAGE-01'] || {}).settings || {}).free_gap_k ?? 1.35 : 1), lx = clamp(((me.lane ?? me.p[0]) + c.p[0] + side * sp * k) / 2, 2, 48); // wider when nobody engages him
  const fwd = Math.max(3, -c.v[1]), minY = c.p[1] + Math.min(S.overlap_max_m ?? 4, Math.max(S.overlap_behind_m ?? 1.5, passDepth(c, Math.abs(me.p[0] - c.p[0]), me) + 0.5)); // only as deep as a legal ball needs (Pete, 15 Dec 2026: not left 8 m deep)
  return { vx: clamp((lx - me.p[0]) * 1.5, -4, 4), vy: me.p[1] < minY ? Math.min(1.5, (minY - me.p[1]) * 2) : -Math.min(PHY.vmax, fwd + Math.max(0, me.p[1] - minY - 1) * 1.5) }; // a man left too deep closes up (C-ATT-SUPPORT-01)
}
/** Deep support (as built first): the Backdoor family keeps its outside men wide and deep, so the sweeper is on his own. */
function outsideDeep(W, me, c, side) {
  if (Math.sign(me.p[0] - c.p[0]) !== side) return support(W, me, c);
  const k = Math.max(1, Math.round(Math.abs(me.p[0] - c.p[0]) / 4)), off = Math.max(Math.abs(me.p[0] - c.p[0]), 4 * k);
  return support(W, me, c, [side * off, Math.max(1.5 * k, passDepth(c, off))]);
}
/** The 21 channel on the open side: between their left link and left wing, at the line. */
const gap21 = P => [(P.dLL.p[0] + P.dLW.p[0]) / 2, Math.min(P.dLL.p[1], P.dLW.p[1]) - 1.5];
/** The other middle of theirs (not the toucher). */
const otherMid = (W) => { const t = W.ruck && W.ruck.toucher; return W.P[t === 'dLM' ? 'dRM' : 'dLM']; };

/**
 * B-33-01 Backdoor (Pete, 15 Dec 2026). LM has the ball and kicks out at their LM, engaging him on his outside, and
 * slips a pass to RM before the touch. RM takes the touch on the inside of their RM in the 33 channel and dumps; LM
 * comes round to be half. The slip is LL's trigger: he sweeps behind the ruck, left to right, and the half feeds him on
 * an outside arc round their toucher.
 */
function backdoor(W, me, play = 'backdoor') {
  const fake = play === 'backdoor-fake' || play === 'backdoor-x', scoop = play === 'scoop', step = play === 'backdoor-step';
  // Pete (16 Dec 2026): the X is the dummy and an immediate ball to the dumper attacking hard the other way (what the fake
  // did before); the fake is the dummy, then the half scoops and takes the defence on himself (B-33-FAKE-01, B-33-X-01).
  const feedRM = play === 'backdoor-x', selfRun = play === 'backdoor-fake', xline = false;
  const id = me.id, P = W.P, dLM = P.dLM, dRM = P.dRM, side = 1, c = W.carrier() || (W.ball.state === 'air' && W.P[W.ball.flight.to]) || null, car = c && !W.D.includes(c.id) ? c : null; // support reacts the moment the ball is thrown (Pete: the man skipped tracks at once)
  const inAir = to2 => W.ball.state === 'air' && W.ball.flight.to === to2;
  // The Backdoor set-up, unders and overs (Brad, 23 Dec 2026; Pete, 24 Dec 2026: for every Backdoor option; the Fake keeps the old set-up until it is rebuilt, it stopped scoring on this one). The middle
  // with the ball runs an out line first (overs), taking their middle out; the other middle follows on an unders line
  // into the 33 channel and dumps on the inside shoulder of his opposite middle, whose hips are turned in. The switch is
  // early and deep (Touch Screen, Sweeper/Backdoor Set Up), so the dumper has time to read his man and win the ruck.
  const outline = !scoop && !selfRun && (S.bd_outline ?? true), ks = outline ? -1 : side;
  if (W.touches === 0) {
    if (id === 'LM' && W.ball.who === 'LM') {
      const dd = len(dLM.p[0] - me.p[0], dLM.p[1] - me.p[1]), rm = P.RM;
      // The slip: once their LM is engaged on his outside (close, or coming at him), and RM is behind him.
      const cl = ((dLM.v[0] - me.v[0]) * (me.p[0] - dLM.p[0]) + (dLM.v[1] - me.v[1]) * (me.p[1] - dLM.p[1])) / (dd || 1);
      if (me.mem.kicked && (dd < (outline ? (S.bd_switch_m ?? 4.5) : (S.bd_slip_m ?? 2.5)) || (cl > 1 && (dd - PHY.reach) / cl < (outline ? (S.bd_switch_s ?? 0.9) : (S.bd_slip_s ?? 0.45)))) && rm.p[1] >= me.p[1] + 0.3 && Math.abs(rm.p[0] - me.p[0]) < (S.bd_slip_max_m ?? 7)) { W._bdSlip = W.t; return { vx: me.v[0], vy: me.v[1], pass: 'RM' }; }
      if (!me.mem.kicked && dd > (outline ? (S.bd_outline_kick_at_m ?? 7) : (S.kick_dist_m ?? 5))) return jogLine(me, dLM, ks, outline ? (S.bd_outline_m ?? 2.5) : null);
      return kickOutWide(W, me, dLM, ks, [dLM.p[0] + ks * (outline ? (S.bd_outline_kick_m ?? 1.5) : 1.2), dLM.p[1] - 1]);
    }
    // After the slip he keeps fixing their LM on his outside for a moment, then comes round to be half.
    if (id === 'LM' && W._bdSlip != null && W.t - W._bdSlip < (S.bd_fix_s ?? 0.4)) return runAt(me, dLM.p[0] + ks * 0.8, dLM.p[1]);
    if (id === 'LM') return to(me, P.RM.p[0] - 1.2, P.RM.p[1] + 1.5, PHY.vmax, 3); // round to be half
    if (id === 'RM' && W.ball.who === 'RM' && shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true }; // nobody has touched him and the line is there: he dives for it
    if (id === 'RM' && W.ball.who === 'RM') return runAt(me, Math.max(dRM.p[0] - (outline ? (S.bd_shoulder_m ?? 1) : (S.bd_inside_m ?? 0.5)), dLM.p[0] + (S.bd_outside_dlm_m ?? 2.5)), Math.min(me.p[1] - 1, dRM.p[1]), outline ? (S.bd_unders_ms ?? PHY.vmax) : PHY.vmax); // outside their LM, at their RM's inside: he has to make the touch // the touch on the inside of their RM
    // Unders: he follows the carrier across, inside him and deep, and takes the switch running into the 33 channel.
    if (outline && id === 'RM' && !inAir('RM')) { const lm = P.LM; return to(me, lm.p[0] + (S.bd_unders_m ?? 3), lm.p[1] + (S.bd_unders_depth_m ?? 3), PHY.vmax, 3); }
    if (id === 'RM' && !inAir('RM')) { const lm = P.LM; me.mem.pushOut = S.bd_push ?? 0.3; return to(me, Math.max(lm.p[0] + (S.bd_rm_out_m ?? 2.5), (me.lane ?? me.p[0]) - (S.bd_rm_hold_m ?? 1), dRM.p[0] - (S.bd_rm_inside_m ?? 0.5)), lm.p[1] + (S.bd_rm_depth_m ?? 1.2), PHY.vmax, 3); } // set on their RM's inside shoulder
    if (id === 'LL') {
      if (scoop) return to(me, me.lane ?? me.p[0], P.LM.p[1] + 2.5, 6, 1); // the scoop: no backdoor runner, he holds his lane
      // Waits deep on the left; LM's slip sends him: across the back towards the coming ruck, still deep.
      if (W._bdSlip == null) return to(me, outline ? Math.max(P.LM.p[0] - (S.bd_ll_side_m ?? 6), (me.lane ?? me.p[0]) - 1) : P.LM.p[0] - (S.bd_ll_side_m ?? 6), P.LM.p[1] + (S.bd_ll_depth_m ?? 3.5), PHY.vmax, 2); // tucked in behind LM's inside, ready to go
      me.mem.tookOff = true; return runAt(me, P.RM.p[0] - (S.bd_ll_round_m ?? 2), P.RM.p[1] + (S.bd_ll_deep_m ?? 3.5), PHY.vmax); // the slip is his trigger: away on the sweep
    }
    if (id === 'RM') return { vx: me.v[0], vy: me.v[1] };
    return to(me, me.lane ?? me.p[0], (car ? car.p[1] : me.p[1]) + 2, 6, 1);
  }
  // After the scripted ruck the set carries on in open play (Pete, 15 Dec 2026: the fake and the X stood still after the
  // second touch until time ran out).
  if (W.touches > 1 && (fake || scoop)) return openPlay(W, me);
  if (W.touches !== 1 || !W.ruck) return { vx: 0, vy: 0 };
  if (!W.ruck.half) W.ruck.half = 'LM';
  const m = W.ruck.mark, tch = P[W.ruck.toucher] || dRM, ground = W.ball.state === 'ground', bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
  if (ground && id === 'LM') return to(me, bx, by + 0.3, PHY.vmax, 4);
  // Jon: the dumper takes the touch and steps infield, towards their other middle (not out to the backdoor side).
  // In the fake and the X he bounces out hard to that side (Pete, 15 Dec 2026): he is the open-side option against a
  // cornering defence when the half turns back.
  if (id === 'RM' && !scoop && W.ball.who !== 'RM' && !(car && car.id === 'LL') && !(feedRM && car && car.id !== 'LM')) {
    const inDir = -side; // infield: away from the backdoor side, towards their other middle's side
    if (ground && W.t < W.ruck.rollAt && !feedRM) return to(me, m[0], m[1] + 0.3, PHY.vmax, 4); // in the fake and X he is away at once
    if (feedRM) {
      const lm = P.LM, tx = Math.min(m[0] + inDir * (S.fake_bounce_m ?? 7), (car ? car.p[0] : lm.p[0]) + inDir * (S.fake_out_m ?? 3));
      // Pete (15 Dec 2026): RM should score. He sits a little deeper and is moving onto the feed as the half shows the
      // dummy, so he takes it at pace (he was taking it standing, level with the half, and was run down).
      if (car && car.id === 'LM' && lm.mem.fakeT != null) return runAt(me, tx + inDir * (S.fake_go_out_m ?? 2), lm.p[1] + (S.fake_go_depth_m ?? 0.8), S.fake_go_ms ?? 5);
      return to(me, tx, (car ? car.p[1] : m[1]) + (S.fake_depth_m ?? 2.2), S.fake_bounce_ms ?? 7, 3);
    }
    return runAt(me, m[0] + inDir * (S.bd_step_in_m ?? 3), m[1] - 0.5, S.bd_step_in_ms ?? 5);
  }
  if (ground && id === 'RM') return dumperClear(W, me); // C-DUMP-03
  // Jon's variants off the same set-up. The scoop (B-SCOOP-01): the half picks it up and runs, outside the toucher first,
  // then back inside if the toucher pulls his corner. The backdoor fake: the half shows the pass to the backdoor runner,
  // then turns and attacks the open side (their link) with the dumper and LW. The backdoor X: the same, but the runner
  // knows: he sweeps more slowly and curves in behind the half as his inside option.
  if ((scoop || fake) && W.half === id && W.ball.who === id) {
    if (scoop) return readAndPlay(W, me, { options: ['RL', 'RW', 'RM', 'LL'], prefer: () => [tch.p[0] + 1.5, tch.p[1] - 1], attackFirst: true });
    // L-HALF-01: no time for the dummy with a defender on him or the ruck on the line: straight out to the nearest man
    // behind (Pete, 15 Dec 2026: the half was touched showing the dummy at a ruck on the try line).
    if (me.mem.fakeT == null && (m[1] < (S.fake_min_y_m ?? 2.5) || W.D.some(d => P[d].onside && len(P[d].p[0] - me.p[0], P[d].p[1] - me.p[1]) < (S.half_danger_m ?? 1.8)))) {
      const to2 = ['RM', 'LL', 'LW', 'RL', 'RW'].map(k => P[k]).filter(q => q.p[1] >= me.p[1] + 0.3).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
      if (to2) { me.mem.fakeT = -1; return { vx: me.v[0], vy: me.v[1], pass: to2.id }; }
    }
    if (me.mem.fakeT == null) me.mem.fakeT = W.t;
    if (W.t - me.mem.fakeT < (S.fake_show_s ?? 0.35)) return { vx: 1, vy: -1.5, face: 0 }; // shows the pass to the runner
    // The fake (Pete, 16 Dec 2026): after the dummy the half scoops and takes them on himself, at the inside shoulder of
    // their toucher, who has gone with the runner; the runner and the dumper are his options.
    if (selfRun) return readAndPlay(W, me, { options: ['LL', 'RM', 'RL'], prefer: () => [(tch.p[0] + otherMid(W).p[0]) / 2, Math.min(tch.p[1], otherMid(W).p[1]) - 1], attackFirst: true });
    // Pete (15 Dec 2026): after the dummy, the ball goes to the dumper bouncing out, who attacks the 21 channel; the
    // runner carries on with his sweep as the decoy. A designed feed: as soon as it is a legal ball.
    const rm = P.RM, f = W.planPass(id, 'RM'), legal = !f || (f.p1[1] - f.p0[1]) / f.T - me.v[1] >= -0.05;
    if (!me.mem.fedRM && rm.p[1] >= me.p[1] - 0.3 && legal && len(rm.p[0] - me.p[0], rm.p[1] - me.p[1]) < (S.fake_feed_max_m ?? 10)) { me.mem.fedRM = true; return { vx: me.v[0], vy: me.v[1], pass: 'RM' }; }
    if (W.t - me.mem.fakeT < (S.fake_feed_wait_s ?? 1.0)) return { vx: -2, vy: -2, face: Math.PI };
    return readAndPlay(W, me, { options: ['RM', 'LW', 'LL'], prefer: () => [P.dLL.p[0] + 1, P.dLL.p[1] - 1], attackFirst: true });
  }
  if (fake && car && car.id === 'LM' && !ground) {
    if (id === 'LL') { me.mem.tookOff = true; return runAt(me, tch.p[0] + side * 3, tch.p[1] - 1, xline ? (S.x_sweep_ms ?? 6) : PHY.vmax); } // keeps sweeping: the decoy
    if (id !== 'LL' && id !== 'RM') return outside(W, me, car, -1);
  }
  // The dumper with the ball: straight at the 21 channel (between their link and wing on the open side), hard.
  if (fake && car && car.id === 'RM') {
    if (id === 'RM') { const tgt = () => [Math.max(P.dLW.p[0] + (S.fake_arc_wing_m ?? 3), Math.min((P.dLL.p[0] + P.dLW.p[0]) / 2, me.p[0] - (S.fake_arc_m ?? 4))), Math.min(P.dLL.p[1], P.dLW.p[1]) - 1.5];
      // an outward arc away from the middle chasing across, at the gap between their link and wing; he keeps it and goes
      // for the line (Pete, 15 Dec 2026: RM scores; he was giving it to LW, and stretching their middle instead of leaving him)
      return readAndPlay(W, me, { options: [], prefer: tgt, arc: (W2, m2) => { const g = tgt(); return runAt(m2, g[0], g[1], PHY.vmax); }, attackFirst: true }); }
    if (id === 'LL') return runAt(me, tch.p[0] + side * 3, tch.p[1] - 1, 5);
    return outside(W, me, car, -1);
  }
  if (scoop && car && car.id === 'LM' && !ground && id !== 'LM') return outside(W, me, car, 1);
  if (id === 'LL' && xline && ground) { me.mem.tookOff = true; return runAt(me, bx - 1, by + 2.5, S.x_sweep_ms ?? 5); }
  if (id === 'LL' && scoop) return car ? support(W, me, car) : to(me, me.lane ?? me.p[0], m[1] + 3, 6, 1);
  if (id === 'LL' && W.ball.who !== 'LL' && !inAir('LL') && !(car && car.id !== 'LM')) {
    // Round the back of the ruck flat out (C-ATT-SWEEP-01): deep behind it first, then through the catch point just
    // outside the ball, onto the outside arc.
    me.mem.tookOff = true;
    const deepFirst = me.p[0] < bx - (S.bd_round_m ?? 1.5);
    return runAt(me, deepFirst ? bx - 0.5 : bx + (S.bd_catch_out_m ?? 1.5), deepFirst ? by + (S.bd_catch_behind_m ?? 2.5) : by + 1);
  }
  if (W.half === id && W.ball.who === id) { const ll = P.LL, on = ll.mem.tookOff && ll.p[1] >= me.p[1] + 0.3 && len(ll.p[0] - me.p[0], ll.p[1] - me.p[1]) < 5 && ll.v[0] > 2; if (me.mem.pickT == null) me.mem.pickT = W.t; if (!on && W.t - me.mem.pickT < (S.bd_half_wait_s ?? 1.0)) return { vx: 0, vy: -0.5, face: -Math.PI / 2 }; if (ll.p[1] >= me.p[1] + 0.3) return { vx: 0, vy: -0.5, pass: 'LL' }; return readAndPlay(W, me, { options: ['LL', 'RM', 'RL', 'LW'] }); } // waits for the sweeper; never a forward ball
  if (car && car.id === 'LL') {
    // The step back (Pete, 16 Dec 2026): the same sweep, but when the defence overcommits to his outside (their toucher
    // or the man outside him drifting out with him, or a man there in his way) he arcs, or with less room steps back
    // hard, to the other side of the ruck (B-33-STEP-01).
    if (id === 'LL' && step) {
      const SB = (R['B-33-STEP-01'] || {}).settings || {};
      return readAndPlay(W, me, { options: ['RM', 'LM', 'RL', 'RW'], attackFirst: true, arc: (W2, m2) => {
        if (m2.mem.backT != null) { const g = m2.mem.backTo; if (W2.t - m2.mem.backT > (SB.back_s ?? 0.6) || len(g[0] - m2.p[0], g[1] - m2.p[1]) < 1.5) return null; return { ...runAt(m2, g[0], g[1], PHY.vmax), ...(m2.mem.cut && W2.t - m2.mem.backT < 0.3 ? { cut: true } : {}) }; }
        const outs = W2.D.map(d => W2.P[d]).filter(d => d.onside && side * (d.p[0] - m2.p[0]) > -1 && side * (d.p[0] - m2.p[0]) < (SB.look_wide_m ?? 6) && d.p[1] < m2.p[1] + 1);
        const near = outs.reduce((a, d) => Math.min(a, len(d.p[0] - m2.p[0], d.p[1] - m2.p[1])), 99);
        const drift = outs.some(d => side * d.v[0] > (SB.drift_ms ?? 1.5));
        if (side * (m2.p[0] - m[0]) > 0.5 && (drift || near < (SB.step_m ?? 3.5))) {
          m2.mem.backT = W2.t; m2.mem.cut = near < (SB.arc_room_m ?? 5);
          const om = otherMid(W2); m2.mem.backTo = [Math.min(m[0] - side * (SB.back_m ?? 2), om.p[0] + side * 1.2), Math.min(tch.p[1], om.p[1]) - 2];
          W2.log('read', { who: 'LL', why: `${drift ? 'they drift out with him' : 'a man in his way outside'}: ${m2.mem.cut ? 'steps back hard' : 'arcs back'} to the other side of the ruck`, rule: 'B-33-STEP-01' });
          const g = m2.mem.backTo; return { ...runAt(m2, g[0], g[1], PHY.vmax), ...(m2.mem.cut ? { cut: true } : {}) };
        }
        return sweepArc(tch, side)(W2, m2);
      } });
    }
    if (id === 'LL') return readAndPlay(W, me, { options: ['RL', 'RW', 'RM', 'LM'], arc: sweepArc(tch, side), attackFirst: true }); // the sweeper attacks the line first
    // Pete and Jon (15 Dec 2026): the half chases on the inside of the sweeper; the dumper has stepped infield (towards
    // their other middle) and is the deeper inside option. Neither goes wider than the backdoor runner.
    if (id === 'LM') return support(W, me, car, [-side * (S.bd_half_inside_m ?? 2), S.bd_half_depth_m ?? 1.5]);
    if (id === 'RM') return support(W, me, car, [-side * (S.bd_dumper_inside_m ?? 4.5), S.bd_dumper_depth_m ?? 2.5]);
    return outsideDeep(W, me, car, side);
  }
  if (car && car.id === id) return readAndPlay(W, me, { options: ['LL', 'LW', 'RL', 'RW', 'RM', 'LM'].filter(x => x !== id) });
  if (car) return outsideDeep(W, me, car, side);
  return to(me, me.lane ?? me.p[0], m[1] + 3, 6, 1);
}

export function make33(play) {
  const fam = FAMILY[play] || 'b', { dumper, half } = roles(fam);
  return function play33(W, me) {
    if (play === 'backdoor' || play === 'backdoor-step' || play === 'backdoor-fake' || play === 'backdoor-x' || play === 'scoop') return backdoor(W, me, play);
    const id = me.id, P = W.P, dLM = P.dLM, dRM = P.dRM;
    // Phase 0: the carrier walks up square at their middle, then kicks out into the 33 channel (between their middles)
    // and takes the touch there (C-ATT-KICK-01, C-ATT-FIX-01). The half follows on his heels; the rest hold their lanes.
    if (W.touches === 0) {
      const car = P[dumper], opp = fam === 'b' ? dLM : dRM;
      if (id === dumper) {
        if (!me.mem.kicked && len(opp.p[0] - me.p[0], opp.p[1] - me.p[1]) > (S.kick_dist_m ?? 5)) return jogLine(me, opp, Math.sign(((dLM.p[0] + dRM.p[0]) / 2) - opp.p[0]) || 1);
        return kickOutWide(W, me, opp, Math.sign(((dLM.p[0] + dRM.p[0]) / 2) - opp.p[0]) || 1, [(dLM.p[0] + dRM.p[0]) / 2, Math.min(dLM.p[1], dRM.p[1]) - 1]);
      }
      if (id === half && (play === 'quickie' || play === 'quickie-open')) return quickHalf(W, me, car, -1); // C-ATT-QUICK-01: on his heels
      if (id === half) return to(me, car.p[0] + (fam === 'b' ? 1.2 : -1.2), car.p[1] + 1.5, PHY.vmax, 3);
      // ML: the runner (our link) takes his waiting spot off the carrier during the set-up, as in the 32 Short.
      if (play === 'ml' && id === 'LL') return to(me, car.p[0] - (S.ml_runner_side_m ?? 4), car.p[1] + car.v[1] * 0.3 + (S.ml_strike_depth_m ?? 4), PHY.vmax, 3);
      return to(me, me.lane ?? me.p[0], car.p[1] + 2, 6, 1);
    }
    if (W.touches !== 1 || !W.ruck) return { vx: 0, vy: 0 };
    const m = W.ruck.mark, tch = P[W.ruck.toucher] || dLM, om = otherMid(W), c = W.carrier() || (W.ball.state === 'air' && W.P[W.ball.flight.to]) || null, car = c && !W.D.includes(c.id) ? c : null; // support reacts the moment the ball is thrown (Pete: the man skipped tracks at once)
    if (!W.ruck.half) W.ruck.half = half;
    const ground = W.ball.state === 'ground', bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
    if (ground && id === half && (play === 'quickie' || play === 'quickie-open')) return quickPick(W, me); // C-ATT-QUICK-01
    if (ground && id === half) return to(me, bx, by + 0.3, PHY.vmax, 4);
    // Before the play the rest set up 2 m plus 1.5 m per position out from the ruck behind the mark.
    const hold = () => { const k = Math.max(1, Math.round(Math.abs((me.lane ?? me.p[0]) - m[0]) / 8)); return to(me, me.lane ?? me.p[0], m[1] + 2 + (S.set_depth_step_m ?? 1.5) * k, 6, 1); };
    const generic = (opts, side) => { if (car && car.id === id) return readAndPlay(W, me, { options: opts.filter(x => x !== id) }); if (car) return outside(W, me, car, side); return hold(); };

    switch (play) {
      case 'backdoor': case 'backdoor-step': case 'backdoor-qb': {
        // RL sweeps behind the half, right to left, takes off and collects at speed (C-ATT-SWEEP-01).
        const side = -1;
        if (ground && id === dumper) return dumperClear(W, me); // C-DUMP-03
        if (id === 'RL' && W.ball.who !== 'RL' && !(W.ball.state === 'air' && W.ball.flight.to === 'RL') && !(car && car.id !== half)) {
          if (ground) me.mem.tPick = Math.max(W.ruck.rollAt, W.t) + 0.3;
          return takeOff(W, me, [m[0] + (S.bd_wait_out_m ?? 4), m[1] + (S.bd_wait_depth_m ?? 4)], [bx - (S.bd_catch_inside_m ?? 1), by + (S.bd_catch_behind_m ?? 1.5)], (me.mem.tPick ?? W.t) + 0.3 + 0.25, [tch.p[0] + side * 3, tch.p[1]]);
        }
        if (W.half === id && W.ball.who === id) { const rl = P.RL, on = rl.mem.tookOff && rl.p[1] >= me.p[1] + 0.3 && len(rl.p[0] - me.p[0], rl.p[1] - me.p[1]) < 6 && rl.v[0] < -2; return halfPass(W, me, on ? 'RL' : 'LL', 0.2); }
        if (play === 'backdoor-qb' && id === half && car && car.id === 'RL') return runAt(me, m[0] + (S.qb_out_m ?? 4), m[1] - 3); // starts his run straight away, against the grain
        if (car && car.id === 'RL') {
          if (id === 'RL') {
            if (play === 'backdoor-qb') return readAndPlay(W, me, { options: [half], platform: true }); // straight back to the half
            if (play === 'backdoor-step') return readAndPlay(W, me, { options: ['LL', 'LW', dumper], arc: (W2, m2) => m2.mem.steppedBack ? null : (len(tch.p[0] - m2.p[0], tch.p[1] - m2.p[1]) < (S.step_back_m ?? 4) ? (m2.mem.steppedBack = true, { ...runAt(m2, (tch.p[0] + om.p[0]) / 2, Math.min(tch.p[1], om.p[1]) - 1), cut: true }) : runAt(m2, tch.p[0] + side * 2, tch.p[1] + 1)) });
            return readAndPlay(W, me, { options: ['LL', 'LW', dumper], arc: sweepArc(tch, side) });
          }
          return outsideDeep(W, me, car, side);
        }
        if (play === 'backdoor-qb' && car && car.id === half) { if (id === half) return readAndPlay(W, me, { options: ['RW', 'RL'] }); return outsideDeep(W, me, car, 1); }
        if (car && car.id === id) return readAndPlay(W, me, { options: ['LL', 'LW', 'RL', 'RW', dumper, half].filter(x => x !== id) }); if (car) return outsideDeep(W, me, car, side); return to(me, me.lane ?? me.p[0], m[1] + Math.max(2, passDepth({ v: [0, -PHY.vmax] }, (me.lane ?? me.p[0]) - m[0])), 6, 1);
      }
      case 'ml': case 'ml-passive': {
        // LL comes in from the short side as ball player onto the half's pop and attacks the toucher.
        const side = 1;
        // ML as a 32 Short one position infield (Pete, 15 Dec 2026): LL is the runner, on the same diagonal strike,
        // punching through at the heels of the defender outside their toucher (their other middle); the half pops to
        // him as he arrives level and wraps round him; the dumper splits outside that defender, deep enough for a pass.
        if (play === 'ml') {
          const dIn = P.dLL, heels = () => [om.p[0] - (S.ml_heels_inside_m ?? 0.8), om.p[1] - (S.ml_heels_behind_m ?? 2.5)];
          const runTo = (mm, [x, y]) => { const dx = x - mm.p[0], dy = y - mm.p[1], d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; };
          // Our winger reads RL's pass coming (Pete, 15 Dec 2026): a little higher and further infield, off RL rather than
          // his lane, never drifting back (tempering), so there is no stutter as the ball comes across.
          if (id === 'RW' && !(car && car.id === 'RW') && !(W.ball.state === 'air' && W.ball.flight.to === 'RW')) {
            const rl = P.RL, w = to(me, Math.min(47, rl.p[0] + (S.ml_rw_out_m ?? 6)), rl.p[1] + (S.ml_rw_depth_m ?? 1.5), PHY.vmax, 3);
            return { ...w, vy: Math.min(w.vy, Math.max(0.5, rl.v[1])) };
          }
          // RL comes up once the ball comes back to the dumper (Pete, 15 Dec 2026: LM had a 3 v 2 with RL and RW outside,
          // but RL was still at his set depth, 5 m back): flat out to ml_rl_depth_m behind the ball, so the overlap is live.
          // Not earlier: off LL a deep RL is the long ball's target.
          const toDumper = (car && car.id === dumper) || (W.ball.state === 'air' && W.ball.flight.to === dumper);
          if (id === 'RL' && toDumper) {
            const ref = car ? car.p[1] : W.ball.flight.p1[1], ty = ref + (S.ml_rl_depth_m ?? 2.5);
            if (me.p[1] > ty + 0.5) { const w = car ? outside(W, me, car, side) : { vx: 0, vy: 0 }; return { vx: w.vx, vy: -Math.min(PHY.vmax, 4 + 2 * (me.p[1] - ty)) }; }
          }
          if (ground && id === dumper) return dumperClear(W, me, [Math.max(om.p[0] + (S.ml_split_outside_m ?? 2.5), m[0] + 3), m[1] + 1]); // C-DUMP-03: straight into his split
          // The runner: waits wide and deep on the short side, then strikes flat out on a straight diagonal through the
          // catch point just inside the ball, timed to arrive just after the pick-up.
          if (id === 'LL' && !(car && car.id === 'LL') && !(W.ball.state === 'air' && W.ball.flight.to === 'LL')) {
            const cbx = bx - (S.ml_catch_inside_m ?? 0.5), cby = by + 0.5, wx = bx - (S.ml_runner_side_m ?? 4), wy = by + (S.ml_strike_depth_m ?? 4);
            const tArr = Math.max(W.ruck.rollAt, W.t) + (S.ml_pop_lead_s ?? 0.25);
            const go = me.mem.struck || tArr - W.t <= runTime(len(cbx - me.p[0], cby - me.p[1]), len(me.v[0], me.v[1]));
            if (!go) return to(me, wx, wy, PHY.vmax, 2);
            if (!me.mem.struck) { me.mem.struck = true; me.mem.strikeAt = [cbx, cby]; }
            return runTo(me, me.mem.strikeAt[1] < me.p[1] - 0.5 ? me.mem.strikeAt : heels());
          }
          // The half: holds it on the move until the runner is almost level, then pops; then wraps round him, wider.
          if (W.half === id && W.ball.who === id) {
            if (me.mem.stepT == null) me.mem.stepT = W.t;
            const r = P.LL, near = r.p[1] - me.p[1] <= 1.5 && Math.abs(r.p[0] - me.p[0]) <= 3.5;
            if (!near && W.t - me.mem.stepT < 1.2) return { vx: 0, vy: -0.5, face: -Math.PI / 2 };
            me.mem.wrapGo = true; me.mem.wrapSide = Math.sign(r.v[0]) || 1;
            return { vx: 0, vy: -0.5, pass: 'LL' };
          }
          if (car && car.id === 'LL') {
            if (id === 'LL') return readAndPlay(W, me, { attackFirst: true, options: [half, dumper, 'RL', 'LW'], optionsBy: { [dIn.id]: [half, dumper], [om.id]: [dumper, 'RL', half] }, prefer: heels, arc: (W2, m2) => m2.p[1] >= om.p[1] + 0.5 ? runTo(m2, heels()) : null });
            if (id === half) { const ws = me.mem.wrapSide ?? 1, wx = car.p[0] + ws * (S.ml_wrap_side_m ?? 3); if (Math.abs(me.p[0] - wx) < 1.5 && me.p[1] > car.p[1]) me.mem.wrapped = true; if (me.mem.wrapped) return support(W, me, car, [ws * (S.ml_wrap_side_m ?? 3), 1.5]); return to(me, wx, Math.max(car.p[1] + 1.5, me.p[1] - 0.5), PHY.vmax, 3); }
            // The dumper: split, then run on at pace (no standing to gain depth: only what a legal pass needs), set to
            // take a pass that pushes him out (Pete, 15 Dec 2026).
            if (id === dumper) { me.mem.pushOut = side; const tx = Math.max(om.p[0] + (S.ml_split_outside_m ?? 2.5), m[0] + 3); if (!me.mem.split && Math.abs(me.p[0] - tx) > 1.5) { const w = to(me, tx, car.p[1] + 1.5, PHY.vmax, 4); return { vx: w.vx, vy: Math.min(w.vy, me.p[1] < car.p[1] + 0.5 ? (S.ml_split_back_ms ?? 2.5) : 0), face: -Math.PI / 2 }; } /* ahead of the runner, he drifts back as he splits so the feed is on (Pete, 15 Dec 2026: ML v corner–hold) */ me.mem.split = true; const dx = Math.max(3.5, me.p[0] - car.p[0]), sw = support(W, me, car, [dx, passDepth(car, dx, me) + (S.ml_dumper_extra_m ?? 0.5)]); return me.p[1] < car.p[1] + 0.5 ? { ...sw, vy: Math.max(sw.vy, Math.min(S.ml_split_back_ms ?? 2.5, (car.p[1] + 1 - me.p[1]) * 2)) } : sw; }
            return outside(W, me, car, side);
          }
          if (car && car.id === dumper) {
            // He keeps attacking outside to make and use the overlap: at the outside shoulder of the next defender out,
            // until that defender is engaged (C-ATT-ENGAGE-01); then the read.
            if (id === dumper) {
              const nx = W.D.map(q => P[q]).filter(q => q.onside && side * (q.p[0] - me.p[0]) > -0.5 && q.p[1] < me.p[1]).sort((a2, b2) => Math.abs(a2.p[0] - me.p[0]) - Math.abs(b2.p[0] - me.p[0]))[0];
              return readAndPlay(W, me, { options: ['RL', 'RW', half, 'LL'], arc: (W2, m2) => { if (!nx || len(nx.p[0] - m2.p[0], nx.p[1] - m2.p[1]) < 5) return null; const tx2 = nx.p[0] + side * 1.0, dx2 = tx2 - m2.p[0], dy2 = nx.p[1] - m2.p[1], d2 = len(dx2, dy2) || 1; return { vx: dx2 / d2 * PHY.vmax, vy: dy2 / d2 * PHY.vmax }; } });
            }
            return outside(W, me, car, side);
          }
          if (id === dumper && !car) { const tx = Math.max(om.p[0] + (S.ml_split_outside_m ?? 2.5), m[0] + 3), w = to(me, tx, m[1] + 1); return { vx: w.vx, vy: Math.min(w.vy, 0), face: -Math.PI / 2 }; }
        }
        if (id === dumper && (ground || W.ball.who === half || (W.ball.state === 'air' && W.ball.flight.to === 'LL'))) {
          if (ground && W.t < W.ruck.rollAt) return to(me, m[0], m[1] + 0.3, 3, 4);
          // ML: the dumper splits laterally to the open side into the middle-link hole; passive: he loops deep round the back.
          return play === 'ml' ? runAt(me, m[0] + (S.ml_split_m ?? 4), m[1] + 1, 6) : to(me, m[0] - (S.passive_loop_m ?? 2), m[1] + (S.passive_depth_m ?? 5), PHY.vmax, 2);
        }
        if (id === 'LL' && W.ball.who !== 'LL' && !(W.ball.state === 'air' && W.ball.flight.to === 'LL') && !car) {
          if (ground) me.mem.tPick = Math.max(W.ruck.rollAt, W.t) + 0.3;
          return takeOff(W, me, [m[0] - (S.ml_wait_side_m ?? 5), m[1] + (S.ml_wait_depth_m ?? 3)], [bx - 1, by + 0.5], (me.mem.tPick ?? W.t) + 0.2 + 0.25, [tch.p[0] + 1, tch.p[1] - 1]);
        }
        if (id === 'LL' && W.ball.who === half) { return takeOff(W, me, [m[0] - 5, m[1] + 3], [bx - 1, by + 0.5], W.t + 0.3, [tch.p[0] + 1, tch.p[1] - 1]); }
        if (W.half === id && W.ball.who === id) return halfPass(W, me, 'LL', 0.2);
        if (car && car.id === 'LL') {
          if (id === 'LL') return readAndPlay(W, me, play === 'ml' ? { options: [dumper, 'RL', half, 'LW'], prefer: () => gapHeels(tch, om) } : { options: ['RL', dumper], prefer: () => gapHeels(tch, om) });
          // The half wraps round the ball player to the short side, flat out, to be the second man there (Pete, 15 Dec
          // 2026: the toucher is out of the game, so it is ball player, half and wing against their link and wing).
          if (id === half) return to(me, car.p[0] - (S.ml_wrap_side_m ?? 3.5), car.p[1] + (S.ml_wrap_depth_m ?? 1.5), PHY.vmax, 4);
          if (play === 'ml-passive' && id === 'RL') { const dRL = P.dRL; return runAt(me, (om.p[0] + dRL.p[0]) / 2, Math.min(om.p[1], dRL.p[1]) - 1, 7); } // the block runner
          if (play === 'ml-passive' && id === dumper) return support(W, me, car, [-1, 4]); // the passive, out the back
          // ML: the dumper runs into the middle-link hole beside the ball player, 1.5 m behind him (a legal, short ball).
          if (play === 'ml' && id === dumper) { const dRL = P.dRL, gx = (om.p[0] + dRL.p[0]) / 2; return support(W, me, car, [Math.max(2.5, gx - car.p[0]), 1.5]); }
          if (play === 'ml' && id === 'RL') { const dRL = P.dRL, dRW = P.dRW; return runAt(me, (dRL.p[0] + dRW.p[0]) / 2, Math.min(dRL.p[1], dRW.p[1]) - 1, 6); }
          return outside(W, me, car, side);
        }
        return generic(['RL', 'RW', dumper, half, 'LL', 'LW'], side);
      }
      case 'quickie': case 'quickie-open': {
        // The dumper splits forward at 45 degrees (short side: along the toucher's line; open side: hard away),
        // the half steps over and runs forward to put him onside, passing within about a second.
        const side = play === 'quickie' ? 1 : -1;
        if (id === dumper && W.ball.who !== dumper && !(car && car.id !== half)) { if (ground && W.t < W.ruck.rollAt) return to(me, m[0], m[1] + 0.5, PHY.vmax, 8); const QS = (R['C-ATT-QUICK-01'] && R['C-ATT-QUICK-01'].settings) || {}, lim = by + (QS.dumper_level_m ?? 0.3); return { vx: side * (QS.split_side_ms ?? 4.5), vy: clamp((lim - me.p[1]) * 4, -2, QS.drop_ms ?? 5) }; } // C-ATT-QUICK-01: sideways first, level with the ball, forward only once the pop is in the air // stays behind the half till the pass (no forward ball: Pete, 15 Dec 2026) // a split is a run, not a spot: forward at 45 degrees
        if (W.half === id && W.ball.who === id) return quickPop(W, me, dumper); // C-ATT-QUICK-01: pick-up and pop in one action
        if (car && car.id === dumper) {
          // Straight at the toucher, then the angle change just before he is onside: the gap between the middles.
          if (id === dumper) return readAndPlay(W, me, { options: play === 'quickie' ? ['RL', half] : ['LL', half, 'LW'], prefer: () => gapHeels(tch, om, 1), arc: (W2, m2) => (len(tch.p[0] - m2.p[0], tch.p[1] - m2.p[1]) > (S.q_change_m ?? 3) && !tch.onside ? runAt(m2, tch.p[0], tch.p[1]) : null) });
          return outside(W, me, car, side);
        }
        return generic(['RL', 'RW', 'LL', 'LW', dumper, half], side);
      }
      case 'splitter': case 'splitter-cut': {
        // The dumper splits hard right to the short side, so the toucher pulls a hard corner after him.
        if (id === dumper && W.ball.who !== dumper && !(car && car.id === dumper)) { if (ground && W.t < W.ruck.rollAt) return to(me, m[0], m[1] + 0.3, 3, 4); return runAt(me, m[0] + (S.sp_split_m ?? 5), m[1] - 1, 7); }
        if (play === 'splitter') {
          // RL splits the ruck: through the middle between RM and LM, taking it in front of the offside toucher.
          if (id === 'RL' && W.ball.who !== 'RL' && !(W.ball.state === 'air' && W.ball.flight.to === 'RL') && !(car && car.id !== half)) {
            if (ground) me.mem.tPick = Math.max(W.ruck.rollAt, W.t) + 0.3;
            return takeOff(W, me, [m[0] + (S.sp_wait_side_m ?? 3), m[1] + (S.sp_wait_depth_m ?? 3)], [bx - 0.5, by + 0.3], (me.mem.tPick ?? W.t) + 0.2 + 0.2, [om.p[0] - 2, om.p[1]]);
          }
          if (W.half === id && W.ball.who === id) return halfPass(W, me, 'RL', 0.2);
          if (car && car.id === 'RL') { if (id === 'RL') return readAndPlay(W, me, { options: ['LL', 'LW', half], prefer: () => gapHeels(om, P.dLL), attackFirst: true }); /* a punch line: attack the line first */ return outside(W, me, car, -1); }
          return generic(['LL', 'LW', 'RL', half], -1);
        }
        // Splitter cut: the half carries right across the face of the ruck; RL cuts back behind him and takes the inside ball.
        if (W.half === id && W.ball.who === id) {
          const rl = P.RL, dd = len(rl.p[0] - me.p[0], rl.p[1] - me.p[1]);
          if (!me.mem.cutPass && dd < (S.cut_pass_m ?? 2.5) && rl.v[0] < 0) { me.mem.cutPass = true; return { vx: me.v[0], vy: me.v[1], pass: 'RL' }; }
          return runAt(me, m[0] + 6, m[1] - 2, 6);
        }
        if (id === 'RL' && W.ball.who !== 'RL' && !(W.ball.state === 'air' && W.ball.flight.to === 'RL') && !(car && car.id === 'RL')) {
          const h = P[half];
          if (W.ball.who === half && len(h.p[0] - me.p[0], h.p[1] - me.p[1]) < 6) return runAt(me, h.p[0] - 3, h.p[1] - 2); // cuts back behind him, against the grain
          return to(me, m[0] + 5, m[1] + 2.5, PHY.vmax, 2);
        }
        if (car && car.id === 'RL') { if (id === 'RL') return readAndPlay(W, me, { options: ['LL', 'LW', dumper], prefer: () => gapHeels(om, P.dLL), grain: true }); return outside(W, me, car, -1); }
        return generic(['LL', 'LW', 'RL', half], -1);
      }
    }
    return generic(['LL', 'LW', 'RL', 'RW'], -1);
  };
}
