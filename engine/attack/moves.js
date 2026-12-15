// Multi-phase moves (Pete, 15 Dec 2026), from Jon's Classroom decks:
//  - FUBAR (B-FUBAR-01): a 32 Long, then a 33 Backdoor off the second touch. Every option of both stays live: the 3 v 2
//    outside if they shut, the inside ball to the half running between the middles, and the backdoor (or its fake).
//  - Taxi (B-TAXI-01): a tap-off move. Two 32 Shorts in the same direction to get to the line, then the runner offloads
//    to the wrapper, who runs back the other way into the other 32 channel and the line attack starts from there.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { readAndPlay, support, sweepArc, takeOff, dumperClear, quickHalf, quickPick, quickPop } from './read.js';
import { play32Long } from './plays.js';

const SF = () => (R['B-FUBAR-01'] && R['B-FUBAR-01'].settings) || {};
const ST = () => (R['B-TAXI-01'] && R['B-TAXI-01'].settings) || {};
const to = (me, x, y, cap = PHY.vmax, k = 2) => ({ vx: clamp((x - me.p[0]) * k, -cap, cap), vy: clamp((y - me.p[1]) * k, -cap, cap) });
const runAt = (me, x, y, sp = PHY.vmax) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * sp, vy: dy / d * sp }; };
/** Time to cover d metres from speed v0 (E-PHYS-01). */
function runTime(d, v0 = 0) { let t = 0, x = 0, v = v0; while (x < d && t < 10) { v = Math.min(PHY.vmax, v + PHY.a0 * (1 - v / PHY.vmax) * 0.02); x += v * 0.02; t += 0.02; } return t; }
const gap = (a, b) => [(a.p[0] + b.p[0]) / 2, Math.min(a.p[1], b.p[1])];
const carrierOf = W => { const c = W.carrier() || (W.ball.state === 'air' && W.P[W.ball.flight.to]) || null; return c && !W.D.includes(c.id) ? c : null; };
const inAir = (W, id) => W.ball.state === 'air' && W.ball.flight.to === id;
/** Wide and deep on the carrier's side (as the backdoor's outside men). */
function outsideDeep(W, me, c, side) {
  if (Math.sign(me.p[0] - c.p[0]) !== side) return support(W, me, c);
  const k = Math.max(1, Math.round(Math.abs(me.p[0] - c.p[0]) / 4)), off = Math.max(Math.abs(me.p[0] - c.p[0]), 4 * k);
  return support(W, me, c, [side * off, 1.5 * k]);
}

/**
 * The quick ruck for scripted moves (Pete, 15 Dec 2026: Taxi stuttered at the second ruck). The next runner wraps with
 * depth (wrapDeep), so at the touch he is already deep enough and moving; the half gets to the ball as it can be played
 * and picks up and pops in one action (quickPick, quickPop, as the 33 quickie) as soon as the runner is on the move in
 * range, or after pop_wait_s at most; the runner is timed to arrive as the half picks up (strikeAt).
 */
export function wrapDeep(me, car, side, S = ST()) {
  const tx = car.p[0] + side * (S.wrap_side_m ?? 3), ty = car.p[1] + (S.wrap_depth_m ?? 3);
  return { vx: clamp(car.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(car.v[1] + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) };
}
export function ruckHalf(W, me, runner, S = ST()) {
  if (W.ball.state === 'ground') return quickPick(W, me);
  if (me.mem.pickN !== W.ruck.n) { me.mem.pickN = W.ruck.n; me.mem.pickT = W.t; me.mem.gaveUp = false; } // per ruck: a man can be half more than once in a move
  const r = W.P[runner], on = len(r.p[0] - me.p[0], r.p[1] - me.p[1]) < (S.pop_range_m ?? 4.5) && len(r.v[0], r.v[1]) > (S.pop_runner_ms ?? 3); // on the move, any direction (the quick release can go across)
  if (on || W.t - me.mem.pickT >= (S.pop_wait_s ?? 0.4)) {
    const w = quickPop(W, me, runner);
    // Never run it as the half (a touch on him is a turnover): if the runner's ball isn't legal in time, give it to anyone behind.
    if (!w.pass && W.t - me.mem.pickT >= (S.give_up_s ?? 0.8)) {
      const alt = W.A.map(x => W.P[x]).filter(a => a !== me && a.p[1] >= me.p[1] + 0.3).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
      if (alt) { if (!me.mem.gaveUp) { me.mem.gaveUp = true; W.log('read', { who: me.id, why: `${runner} isn't on: gives it to ${alt.id} rather than be touched as half` }); } return { vx: 0, vy: -0.5, pass: alt.id }; }
    }
    return w;
  }
  return { vx: me.v[0] * 0.5, vy: Math.min(me.v[1], -1) };
}
export function strikeAt(W, me, wait, catchPt, aimPast, S = ST()) {
  if (W.ball.state === 'ground') me.mem.tPick = Math.max(W.ruck.rollAt, W.t) + (S.pick_after_roll_s ?? 0.05);
  return takeOff(W, me, wait, catchPt, (me.mem.tPick ?? W.t) + (S.catch_after_pick_s ?? 0.05), aimPast);
}

/**
 * FUBAR. Phase 1 is the 32 Long as built (RM dumps, RL half throws it long to LM, who bounces out at their link; RL
 * runs the inside line between their middles). LL watches LM: while LM runs out he runs his normal line; as soon as LM
 * gives the inside ball he turns for the backdoor. RL with the ball scores if the middles leave the hole, else takes the
 * touch on their middle. Phase 2 is the 33 Backdoor: LM follows his pass to be half, LL sweeps behind the ruck and
 * round the toucher; RL dumps and steps infield. The half fakes it and goes the other way if they all sprint after it.
 */
export function fubar(W, me) {
  const S = SF(), id = me.id, P = W.P, car = carrierOf(W);
  if (W.touches <= 1) {
    if (W.touches === 1 && W.ruck) {
      // The inside ball is LL's trigger: he turns back and goes deep for the backdoor.
      const rlBack = P.RL.mem.caughtAt > (W.ruck.pickedAt ?? 0); // RL has the ball back from LM (not as the half)
      const inside = (car && car.id === 'RL' && rlBack) || inAir(W, 'RL');
      if (id === 'LL' && inside) { me.mem.bdTurn = true; return runAt(me, P.RL.p[0] - (S.ll_round_m ?? 4), P.RL.p[1] + (S.ll_deep_m ?? 4), PHY.vmax); }
      if (id === 'RL' && car && car.id === 'RL' && rlBack) {
        const mids = [P.dLM, P.dRM], g = gap(mids[0], mids[1]);
        // Scores through the hole if it's there; otherwise straight into their middle for the touch (he wants it).
        return readAndPlay(W, me, { options: ['LM'], prefer: () => [g[0], g[1] - 2.5], attackFirst: true });
      }
      if (id === 'LM' && car && car.id === 'RL' && rlBack) return to(me, P.RL.p[0] - 1.2, P.RL.p[1] + 1.5, PHY.vmax, 3); // follows his pass to be half
    }
    return play32Long(W, me);
  }
  if (W.touches !== 2 || !W.ruck) return car ? (car.id === id ? readAndPlay(W, me, {}) : support(W, me, car)) : { vx: 0, vy: -2 };
  // Phase 2: the backdoor off the second touch, round the toucher to the right. Normally RL takes it and LM follows his
  // pass to be half; if LM took it himself, RL (on the inside line) is half.
  const D = W.ruck.dumper === 'LL' ? 'RL' : W.ruck.dumper, H = D === 'LM' ? 'RL' : 'LM';
  const side = 1, m = W.ruck.mark, tch = P[W.ruck.toucher] || P.dRM, ground = W.ball.state === 'ground';
  const bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
  if (!W.ruck.half) W.ruck.half = H;
  if (ground && id === H) return to(me, bx, by + 0.3, PHY.vmax, 4);
  if (id === D && W.ball.who !== D && !(car && car.id === 'LL')) {
    if (ground && W.t < W.ruck.rollAt) return dumperClear(W, me);
    return runAt(me, m[0] - side * (S.dumper_in_m ?? 3), m[1] - 0.5, 5); // steps infield, away from the backdoor side
  }
  if (id === 'LL' && W.ball.who !== 'LL' && !inAir(W, 'LL') && !(car && car.id !== H)) {
    me.mem.tookOff = true;
    const deepFirst = me.p[0] < bx - 1.5;
    return runAt(me, deepFirst ? bx - 0.5 : bx + 1.5, deepFirst ? by + 2.5 : by + 1);
  }
  if (W.half === id && W.ball.who === id) {
    // The fake (Jon): if the whole line sprints towards the backdoor side, keep it and go the other way.
    const chase = W.D.map(q => P[q]).filter(d => d.onside && d.v[0] * side > (S.fake_chase_ms ?? 3)).length;
    if (chase >= (S.fake_chasers ?? 4)) { if (!me.mem.faked) { me.mem.faked = true; W.log('read', { who: id, why: 'they all chase the backdoor: fake it and go back inside' }); } return readAndPlay(W, me, { options: [D, 'LW', 'RM'].filter(x => x !== id), prefer: () => [m[0] - side * 4, m[1] - 3], attackFirst: true }); }
    const ll = P.LL, on = ll.mem.tookOff && ll.p[1] >= me.p[1] + 0.3 && len(ll.p[0] - me.p[0], ll.p[1] - me.p[1]) < 5 && ll.v[0] > 2;
    if (me.mem.pickT == null) me.mem.pickT = W.t;
    if (!on && W.t - me.mem.pickT < (S.half_wait_s ?? 1.0)) return { vx: 0, vy: -0.5, face: -Math.PI / 2 };
    if (ll.p[1] >= me.p[1] + 0.3) return { vx: 0, vy: -0.5, pass: 'LL' };
    return readAndPlay(W, me, { options: ['LL', 'RM', D].filter(x => x !== id) });
  }
  if (car && car.id === 'LL') {
    if (id === 'LL') return readAndPlay(W, me, { options: ['RM', 'RW', D, H].filter((x, i, a) => x !== 'LL' && a.indexOf(x) === i), arc: sweepArc(tch, side), attackFirst: true });
    if (id === H) return support(W, me, car, [-side * 2, 1.5]); // the half chases on the inside of the sweeper
    if (id === D) return support(W, me, car, [-side * 4.5, 2.5]);
    return outsideDeep(W, me, car, side);
  }
  if (car && car.id === id) return readAndPlay(W, me, { options: ['LL', 'LW', 'RL', 'RW', 'RM', 'LM'].filter(x => x !== id) });
  if (car) return outsideDeep(W, me, car, side);
  return to(me, me.lane ?? me.p[0], m[1] + 3, 6, 1);
}

/**
 * Taxi (on the right). Starting order LW, LL, RL, LM, RM, RW. LM taps and carries right into the 32 channel (between
 * their right middle and right link), RM half pops to RL on the 32 Short line into the same gap and wraps; RL takes the
 * touch there, LM half pops to RM on the same line and wraps back round inside him; RM offloads to LM (always: part of
 * the move), who runs back the other way into the other 32 channel (between their left middle and left link) and the
 * line attack starts from there: here, the read (3 v 2 outside, inside ball, or take it in).
 */
export function taxi(W, me) {
  const S = ST(), id = me.id, P = W.P, car = carrierOf(W);
  const ch = () => gap(P.dRM, P.dRL); // the right 32 channel
  const strikeLine = (wait) => { const [gx, gy] = ch(); return runAt(me, gx, Math.min(me.p[1] - 1, gy - 1), PHY.vmax); };
  if (W.touches === 0) {
    if (id === 'LM' && W.ball.who === 'LM') { const [gx, gy] = ch(); return runAt(me, gx, gy - 1, S.carry_ms ?? 6); } // hard at the gap
    if (id === 'RM') return quickHalf(W, me, P.LM, 1);
    if (id === 'RL') { const lm = P.LM, w = to(me, lm.p[0] - (S.runner_side_m ?? 6), lm.p[1] + (S.strike_depth_m ?? 4.5), PHY.vmax, 3); return { vx: w.vx, vy: clamp(lm.v[1] + (lm.p[1] + (S.strike_depth_m ?? 4.5) - me.p[1]) * 2, -PHY.vmax, 3) }; } // follows LM up, at his pace, ready to strike
    return to(me, me.lane ?? me.p[0], P.LM.p[1] + 3, 6, 1);
  }
  if (!W.ruck) return { vx: 0, vy: 0 };
  const m = W.ruck.mark, ground = W.ball.state === 'ground', bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
  // First ruck (Pete, 15 Dec 2026): the 32 Short ruck. RM, on LM's heels, is half; RL strikes from depth on the
  // diagonal into the same gap, timed to arrive as RM lifts it; RM holds it on the move till he is almost level, pops,
  // and wraps deep. LM, the dumper, follows RL up behind and to his left: the quick-release man for the second ruck.
  if (W.touches === 1) {
    if (!W.ruck.half) W.ruck.half = 'RM';
    if (ground && id === 'RM') return to(me, bx, by + 0.3, PHY.vmax, 4);
    if (ground && id === 'LM' && W.t < W.ruck.rollAt) return dumperClear(W, me);
    if (id === 'RL' && W.ball.who !== 'RL' && !inAir(W, 'RL') && !(car && car.id !== 'RM')) {
      // The 32 Short strike (B-32-SHORT-01): wide and deep, then flat out on a straight diagonal through the catch point
      // just inside the ball, timed to arrive almost level with the half just after he lifts it, for the pop.
      if (me.mem.strikeN !== W.ruck.n) { me.mem.strikeN = W.ruck.n; me.mem.struck = false; }
      if (!me.mem.struck && W.ball.pos) {
        const h = P.RM, catchY = W.ball.pos[1] - 0.5, cx = W.ball.pos[0] - (S.catch_inside_m ?? 1);
        const tPick = Math.max(W.ruck.rollAt, W.t + len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6) + (S.half_step_s ?? 0.3);
        const go = tPick - (S.half_step_s ?? 0.3) + (S.pop_lead_s ?? 0.25) - W.t <= runTime(len(cx - me.p[0], catchY - me.p[1]), len(me.v[0], me.v[1]));
        if (!go) return to(me, W.ball.pos[0] - (S.runner_side_m ?? 6), W.ball.pos[1] + (S.strike_depth_m ?? 4.5), PHY.vmax, 2);
        me.mem.struck = true; me.mem.strikeAt = [cx, catchY];
      }
      if (me.mem.strikeAt) { const [tx, ty] = me.mem.strikeAt, dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1; return d > 1 ? { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax } : { vx: me.v[0], vy: me.v[1] }; }
    }
    if (W.half === 'RM' && id === 'RM' && W.ball.who === 'RM' && me.mem.popped !== W.ruck.n) {
      const r = P.RL, near = r.p[1] - me.p[1] <= 1.5 && Math.abs(r.p[0] - me.p[0]) <= 3.5 && r.p[1] >= me.p[1] - 0.3;
      if (me.mem.stepN !== W.ruck.n) { me.mem.stepN = W.ruck.n; me.mem.stepT = W.t; }
      if (!near && W.t - me.mem.stepT < 1.2) return { vx: 0, vy: -0.5, face: -Math.PI / 2 };
      me.mem.popped = W.ruck.n; return { vx: 0, vy: -0.5, pass: 'RL' };
    }
    if (car && car.id === 'RL') {
      if (id === 'RL') return strikeLine(); // takes the touch in the gap
      if (id === 'RM') { const tx = car.p[0] + (S.next_half_side_m ?? 0.8), ty = car.p[1] + (S.next_half_depth_m ?? 1.5); return { vx: clamp(car.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(car.v[1] + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) }; } // after the pop he follows on RL's heels, not round the outside: he is the next half (the quick release goes back left)
      if (id === 'LM') { const tx = car.p[0] - (S.qr_side_m ?? 3), ty = car.p[1] + (S.qr_depth_m ?? 2.5); return { vx: clamp(car.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(car.v[1] + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) }; }
      if (id === 'LL') return to(me, me.lane ?? me.p[0], car.p[1] + (S.ll_depth_m ?? 4), PHY.vmax, 2); // holds his width, deep: the left 32 is coming
      return to(me, me.lane ?? me.p[0], car.p[1] + 3, 6, 1);
    }
  }
  // Second ruck (Pete): the closest man, RM off his wrap, is half and releases it quick, back left to LM, to set up a 32
  // on the left. The set-up exceptions apply (passes that set up the move: back, long, over an unengaged man).
  if (W.touches === 2) {
    if (!W.ruck.half) W.ruck.half = 'RM';
    if (id === 'RM' && (ground || (W.half === 'RM' && W.ball.who === 'RM' && me.mem.popped !== W.ruck.n))) { const w = ruckHalf(W, me, 'LM'); if (w.pass) me.mem.popped = W.ruck.n; return w; }
    if (ground && id === 'RL' && W.t < W.ruck.rollAt) return dumperClear(W, me);
    if (id === 'LM' && W.ball.who !== 'LM' && !inAir(W, 'LM') && !(car && car.id !== 'RM')) {
      // Away left on the pop, flat (behind the ball), towards the left 32 channel.
      const g = gap(P.dLM, P.dLL);
      if (ground) return to(me, bx - (S.qr_side_m ?? 3), by + (S.qr_hold_m ?? 1.2), PHY.vmax, 4);
      return runAt(me, Math.min(me.p[0] - 2, g[0] + 2), by + 0.6, PHY.vmax);
    }
    if (id === 'LL' && !(car && car.id === 'LL') && !inAir(W, 'LL')) return to(me, me.lane ?? me.p[0], (car ? car.p[1] : by) + (S.ll_depth_m ?? 4), PHY.vmax, 2); // wide and deep: the loop option
    // LM with it: into the left 32 channel. Their link shoots at him: the wrapper, round the outside. Their link holds: the
    // long ball looped over the top to LL, who waits for their link to chase out and feeds it back infield to the middle.
    if (car && car.id === 'LM') {
      const g = gap(P.dLM, P.dLL), dLL = P.dLL;
      if (id === 'LM') {
        const shoots = dLL.v[1] > (S.shoot_ms ?? 2) && len(dLL.p[0] - me.p[0], dLL.p[1] - me.p[1]) < (S.shoot_seen_m ?? 7);
        const holds = !shoots && len(dLL.p[0] - me.p[0], dLL.p[1] - me.p[1]) < (S.loop_seen_m ?? 9) && P.LL.p[1] >= me.p[1] + 0.5;
        if (holds && !me.mem.looped && (S.loop ?? true)) { me.mem.looped = true; W.log('read', { who: id, why: 'their link holds: the long ball over the top to LL' }); return { vx: me.v[0], vy: me.v[1], pass: 'LL' }; }
        return readAndPlay(W, me, { options: ['RM', 'LL'], optionsBy: { [dLL.id]: ['RM'] }, prefer: () => [g[0], g[1] - 1], attackFirst: true, platform: true });
      }
      // The wrapper: a wide arc, even slightly backwards, to get round their link shooting.
      if (id === 'RM') { const tx = car.p[0] - (S.wrap_wide_m ?? 4.5), ty = car.p[1] + (S.wrap_back_m ?? 2.5); return { vx: clamp(car.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(Math.min(0, car.v[1]) + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) }; }
      return outsideDeep(W, me, car, -1);
    }
    if (car && car.id === 'LL') {
      // LL waits for their link to chase out at him, then feeds it back infield to the middle in the channel.
      if (id === 'LL') {
        const dLL = P.dLL, chase = dLL.v[0] < -(S.chase_ms ?? 2) || len(dLL.p[0] - me.p[0], dLL.p[1] - me.p[1]) < (S.chase_close_m ?? 4);
        const mid = ['LM', 'RM'].map(q => P[q]).filter(a => a.p[1] >= me.p[1] - 0.3).sort((a, b) => b.p[0] - a.p[0])[0];
        if (me.mem.heldT == null) me.mem.heldT = W.t;
        if (mid && (chase || W.t - me.mem.heldT > (S.ll_hold_s ?? 1.2))) { if (!me.mem.fed) { me.mem.fed = true; W.log('read', { who: id, why: `their link chases out: back infield to ${mid.id}` }); } return { vx: me.v[0], vy: me.v[1], pass: mid.id }; }
        return { vx: 0, vy: -(S.ll_jog_ms ?? 2.5) }; // jogs, holding it, drawing their link out
      }
      if (id === 'LM' || id === 'RM') { const g = gap(P.dLM, P.dLL); return to(me, g[0] + (id === 'LM' ? 0 : 3), car.p[1] + 1.5, PHY.vmax, 3); } // into the channel, behind LL's ball
      return support(W, me, car);
    }
  }
  if (car && car.id === id) return readAndPlay(W, me, { options: W.A.filter(x => x !== id) });
  if (car) return support(W, me, car);
  return to(me, me.lane ?? me.p[0], m[1] + 3, 6, 1);
}
