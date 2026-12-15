// Multi-phase moves (Pete, 15 Dec 2026), from Jon's Classroom decks:
//  - FUBAR (B-FUBAR-01): a 32 Long, then a 33 Backdoor off the second touch. Every option of both stays live: the 3 v 2
//    outside if they shut, the inside ball to the half running between the middles, and the backdoor (or its fake).
//  - Taxi (B-TAXI-01): a tap-off move. Two 32 Shorts in the same direction to get to the line, then the runner offloads
//    to the wrapper, who runs back the other way into the other 32 channel and the line attack starts from there.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { readAndPlay, support, sweepArc, takeOff, dumperClear, quickHalf, quickPick, quickPop, kickOut } from './read.js';
import { play32Long, play32Short } from './plays.js';
import { driveAttack } from './basic.js';
/**
 * Open play once a move's script has run out (Pete, 15 Dec 2026: they stopped playing after four touches; nobody was
 * picking it up). The closest man is half (C-ATT-LINKWIDTH-01, open play) and the arrows drive carries on (Jon: once
 * the pistons are broken, arrows); the carrier reads and plays as normal.
 */
export function openPlay(W, me) {
  const c = W.carrier(), P = W.P;
  if (c && c.id === me.id && W.half !== me.id) return readAndPlay(W, me, { options: W.A.filter(x => x !== me.id) });
  // The ruck in open play: the closest man (not the dumper) is half, the next closest the runner, striking at the hole
  // the toucher left; the half pops to him (or to anyone behind if he isn't on). Nobody waits for a script.
  if (W.ruck && W.ruck.mark && (W.ball.state === 'ground' || (W.half && W.ball.who === W.half && !(P[W.half].mem.caughtAt > (W.ruck.pickedAt ?? 0))))) {
    const m = W.ruck.mark, d = q => len(P[q].p[0] - m[0], P[q].p[1] - m[1]);
    if (!W.ruck.half || !W.ruck.runner) {
      const near = W.A.filter(q => q !== W.ruck.dumper && !P[q].off).sort((a, b) => d(a) - d(b));
      W.ruck.half ??= near[0]; W.ruck.runner = near.find(q => q !== W.ruck.half);
      const t = W.ruck.toucher && P[W.ruck.toucher]; W.ruck.hole = t ? clamp(t.p[0], m[0] - 3, m[0] + 3) : m[0];
      W.ruck.side = Math.sign((P[W.ruck.runner] ? P[W.ruck.runner].p[0] : 25) - m[0]) || 1;
    }
    if (me.id === W.ruck.half) return ruckHalf(W, me, W.ruck.runner);
    if (me.id === W.ruck.runner) { const bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1]; return strikeAt(W, me, [bx + W.ruck.side * 2.5, by + 3], [bx + W.ruck.side * 0.5, by + 0.3], [W.ruck.hole, m[1] - 4], ST(), W.ruck.half); }
    if (me.id === W.ruck.dumper && W.ball.state === 'ground' && W.t < W.ruck.rollAt) return { vx: clamp((m[0] - me.p[0]) * 4, -4, 4), vy: clamp((m[1] + 0.3 - me.p[1]) * 4, -4, 4) };
  }
  if (c) return support(W, me, c);
  return driveAttack(W, me);
}

const CN = () => (R['C-ATT-CONNECT-01'] && R['C-ATT-CONNECT-01'].settings) || {};
/**
 * C-ATT-CONNECT-01 (Pete, 15 Dec 2026): don't get away from your support in multiphase. The ground one phase makes matters
 * less than the shape of the attack: a carrier whose next half or wrapper is dropping off slows to let them stay
 * connected. Returns the pace he may run at.
 */
export function connectedPace(W, me, support, { drawing = false } = {}) {
  const C = CN(); if (C.on === false) return PHY.vmax;
  let worst = 0; for (const [id, want] of support) { const a = W.P[id]; if (!a) continue; worst = Math.max(worst, len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - want); }
  // Drawing two defenders is worth more than the shape (Pete, 15 Dec 2026): he eases, he never stops attacking the gap.
  const floor = drawing ? (C.draw_min_ms ?? 5) : (C.min_ms ?? 3);
  return worst <= 0 ? PHY.vmax : Math.max(floor, PHY.vmax - (C.slow_per_m ?? 1.5) * worst);
}
const SPP = () => (R['C-ATT-SUPPORT-01'] && R['C-ATT-SUPPORT-01'].settings) || {};
const LKW = () => (R['C-ATT-LINKWIDTH-01'] && R['C-ATT-LINKWIDTH-01'].settings) || {};
/**
 * The finish off the left 32 (Taxi 'auto'): at the third touch the attack reads both 32 channels. The short side: the
 * hole behind the toucher to the next man out. The long side: the 32 channel between their right middle and right
 * link, back across. It calls the side with more room (and men to use it), with a margin to the short side (it is
 * nearer and quicker).
 */
function callFinish(W, m, inf, outMan, tch) {
  const P = W.P, S = ST(), room = (a, b) => Math.abs(a.p[0] - b.p[0]) + Math.max(0, Math.min(a.p[1], b.p[1]) - m[1] + 5) * 0.3;
  const shortRoom = tch ? room(tch, outMan) : 0, longRoom = room(P.dRM, P.dRL);
  const far = q => (q.p[0] - m[0]) * inf > 3;
  const nA = W.A.filter(a => far(P[a])).length, nD = W.D.filter(d => far(P[d])).length;
  const call = longRoom + (nA - nD) * (S.finish_man_m ?? 2) > shortRoom + (S.finish_short_bias_m ?? 1.5) ? 'long' : 'short';
  W.log('read', { who: 'LL', why: `calls the 32 ${call === 'long' ? 'Long back across' : 'Short'}: room short ${shortRoom.toFixed(1)} m, long ${longRoom.toFixed(1)} m, ${nA} v ${nD} on the far side` });
  return call;
}
const SH = () => (R['C-ATT-SHOOTER-01'] && R['C-ATT-SHOOTER-01'].settings) || {};
/**
 * C-ATT-SHOOTER-01 (Pete, 15 Dec 2026): read the shooters, not the retreaters. After a ruck the defenders who were up
 * for the touch are going back and are no threat; the threat is the man who is set, onside, ready to shoot. The
 * carrier holds the ball and runs at that man to draw him in, and gives it only once he has committed (shot at him
 * or come within draw_m), so the man he passes to is free. Returns { shooter, committed, threat }.
 */
export function readShooter(W, me, cand) {
  const C = SH(), d = q => len(q.p[0] - me.p[0], q.p[1] - me.p[1]);
  const set = q => q.v[1] > -(C.retreat_ms ?? 1); // not going back
  const shooter = cand.map(k => W.P[k]).filter(set).sort((a, b) => d(a) - d(b))[0] || null;
  const committed = !!shooter && (d(shooter) < (C.draw_m ?? 4) || (shooter.v[1] > (C.shoot_ms ?? 2) && d(shooter) < (C.shoot_seen_m ?? 6)));
  const threat = W.D.some(k => { const q = W.P[k]; return set(q) && d(q) < (C.threat_m ?? 2.5) && (!shooter || q !== shooter); }); // someone else set and on him
  return { shooter, committed, threat };
}
const DG = () => (R['C-ATT-DRAG-01'] && R['C-ATT-DRAG-01'].settings) || {};
/**
 * C-ATT-DRAG-01 (Pete, 15 Dec 2026): dragging. A carrier deliberately takes his opposite man with him to make space for
 * the next phase: he runs across the face of his man (just in front of him, toward `side`), so the defender has to
 * slide with him, and takes the touch once he has dragged him `drag_m` wide of where he stood. A pass that skips the drag
 * pulls the attack out of shape, so the drag only gives it up for a clean break (nobody in front within `clear_m`).
 */
export function dragRun(W, me, opp, side, S = {}) {
  const C = DG(); if (C.on === false) return null;
  if (me.mem.dragOpp !== opp.id) { me.mem.dragOpp = opp.id; me.mem.dragT = W.t; me.mem.dragX = me.p[0] + side * (S.drag_m ?? C.drag_m ?? 6); W.log('read', { who: me.id, why: `drags their ${opp.id.slice(1)} across his face` }); }
  const clear = !W.D.some(d => { const q = W.P[d]; return q.p[1] < me.p[1] && q.p[1] > me.p[1] - (C.clear_m ?? 6) && Math.abs(q.p[0] - me.p[0]) < 2.5; });
  if (clear) return runAt(me, me.p[0] + side * 1, me.p[1] - 6, PHY.vmax); // he let him go: straight through
  // A link holding his width is the target to drag towards (C-ATT-LINKWIDTH-01): he drags until he is short_m from him.
  if (S.toward) me.mem.dragX = S.toward.p[0] - side * (LKW().short_m ?? 4);
  const done = (me.p[0] - me.mem.dragX) * side > -0.8 || W.t - me.mem.dragT > (C.drag_s ?? 1.4);
  if (done) { me.mem.dragDone = true; const n = W.D.map(d => W.P[d]).filter(q => q.p[1] < me.p[1] + 1).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0] || opp; return runAt(me, n.p[0], n.p[1], C.into_ms ?? 4); } // dragged: takes the touch
  return runAt(me, me.mem.dragX, Math.min(me.p[1] - 0.5, opp.p[1] + (C.front_m ?? 1.8)), C.pace_ms ?? 6.5); // across his face, in front of him
}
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
export function ruckHalf(W, me, runner, S = ST(), range = null) {
  if (W.ball.state === 'ground') return quickPick(W, me);
  if (me.mem.pickN !== W.ruck.n) { me.mem.pickN = W.ruck.n; me.mem.pickT = W.t; me.mem.gaveUp = false; } // per ruck: a man can be half more than once in a move
  // A defender in reach of him (at the line the defence stands on the ball): he can't wait for the runner to be on;
  // it comes straight out to the runner if that is legal, else to anyone behind (L-HALF-01: never touched as half).
  const danger = W.D.some(k => { const q = W.P[k]; return q.onside && len(q.p[0] - me.p[0], q.p[1] - me.p[1]) < (S.half_danger_m ?? 1.8); });
  if (danger && W.ball.who === me.id) {
    const f = W.planPass && W.planPass(me.id, runner), legalR = !f || (f.p1[1] - f.p0[1]) / f.T - me.v[1] >= 0;
    const to2 = legalR && W.P[runner] ? runner : (W.A.map(x => W.P[x]).filter(a => a !== me && a.p[1] >= me.p[1] + 0.3).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0] || {}).id;
    if (to2) { if (!me.mem.dangerLog) { me.mem.dangerLog = true; W.log('read', { who: me.id, why: `a defender on the ball: straight out to ${to2}` }); } return { vx: 0, vy: 0, pass: to2 }; }
  }
  const r = W.P[runner], on = len(r.p[0] - me.p[0], r.p[1] - me.p[1]) < (range ?? S.pop_range_m ?? 4.5) && (range != null || len(r.v[0], r.v[1]) > (S.pop_runner_ms ?? 3)); // on the move, any direction (the quick release can go across)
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
export function strikeAt(W, me, wait, catchPt, aimPast, S = ST(), half = null) {
  // When the half will lift it: the roll, or when he gets there if he is still coming (the runner mustn't arrive early).
  const h = half && W.P[half], hT = h && W.ball.pos ? len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6 : 0;
  if (W.ball.state === 'ground') me.mem.tPick = Math.max(W.ruck.rollAt, W.t + hT) + (S.pick_after_roll_s ?? 0.05);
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
      // LM's read, as Jon scripts it (Pete, 15 Dec 2026: it went off script, LM went wide 49 times in 56): once he is
      // engaged he counts the outside. A real 3 v 2 (LM, LL, LW against no more than two defenders out there, nobody
      // chasing him from inside): play it. Otherwise they have chased him out: the inside ball to RL between their
      // middles, which is LL's trigger for the backdoor.
      if (id === 'LM' && car && car.id === 'LM' && !me.mem.fbCall) {
        const near = Math.min(...W.D.map(k => len(P[k].p[0] - me.p[0], P[k].p[1] - me.p[1])));
        if (me.mem.lmCaught == null) me.mem.lmCaught = W.t;
        if (near < (S.decide_m ?? 4) || W.t - me.mem.lmCaught > (S.decide_s ?? 1.6)) {
          const side = Math.sign((P.LL.p[0] - me.p[0]) || -1); // his outside
          const outD = W.D.map(k => P[k]).filter(q => (q.p[0] - me.p[0]) * side > -1 && q.p[1] < me.p[1] + 1 && q.p[1] > me.p[1] - (S.out_seen_m ?? 12));
          const chase = W.D.map(k => P[k]).some(q => (q.p[0] - me.p[0]) * side < -1 && len(q.p[0] - me.p[0], q.p[1] - me.p[1]) < (S.chase_m ?? 4) && q.v[0] * side > (S.chase_ms ?? 2));
          const three = outD.length <= 2 && !chase, rl = P.RL, rlOk = rl.p[1] >= me.p[1] - 0.3 && len(rl.p[0] - me.p[0], rl.p[1] - me.p[1]) < 10;
          me.mem.fbCall = three || !rlOk ? 'out' : 'in';
          W.log('read', { who: id, why: me.mem.fbCall === 'out' ? `they shut: the 3 v 2 outside (${outD.length} out there)` : `they chase him out (${outD.length} out there${chase ? ', one chasing' : ''}): the inside ball to RL` });
          if (me.mem.fbCall === 'in') return { vx: me.v[0], vy: me.v[1], pass: 'RL' };
        }
      }
      if (id === 'LM' && car && car.id === 'LM' && me.mem.fbCall === 'out') return readAndPlay(W, me, { options: ['LL', 'LW'], attackFirst: true });
      if (id === 'LM' && car && car.id === 'LM' && me.mem.fbCall === 'in') return { vx: me.v[0], vy: me.v[1], pass: 'RL' };
      // RL runs the inside line between their middles, but stays behind LM's hands (a legal inside ball) until it comes.
      if (id === 'RL' && car && car.id === 'LM' && me.mem.caughtAt <= (W.ruck.pickedAt ?? 0) + 0.01 && W.half !== 'RL') {
        const g = gap(P.dLM, P.dRM), lm = P.LM;
        return to(me, g[0], Math.max(lm.p[1] + (S.rl_behind_m ?? 1.2), g[1] + 1), PHY.vmax, 3);
      }
      if (id === 'RL' && car && car.id === 'LM' && W.half !== 'RL') { const g = gap(P.dLM, P.dRM), lm = P.LM; return to(me, g[0], Math.max(lm.p[1] + (S.rl_behind_m ?? 1.2), g[1] + 1), PHY.vmax, 3); }
      // Until he decides, LM carries on his out line (no pass yet).
      if (id === 'LM' && car && car.id === 'LM' && !me.mem.fbCall) { const w = play32Long(W, me); return { vx: w.vx, vy: w.vy, face: w.face }; }
    }
    return play32Long(W, me);
  }
  // After the backdoor's ruck the script has run out: open play (Pete, 15 Dec 2026: they stopped after a touch on the wing).
  if (W.touches > 2) return openPlay(W, me);
  if (!W.ruck) return car ? (car.id === id ? readAndPlay(W, me, {}) : support(W, me, car)) : { vx: 0, vy: -2 };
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
  return openPlay(W, me);
}

/**
 * Taxi (Pete, 15 Dec 2026, on our engine's 32 Short). The tap and first ruck are the 32 Short as built: RM taps, fixes
 * their middle and dumps in the 32 channel; RL is half and pops to LM on the short line, then wraps round behind him to
 * his inside. LM runs it hard and takes the touch himself (no pass: part of the move). Meanwhile RM, having dumped,
 * moves forward behind LM to be the next half. The second ruck is a 3-man drive: RM half, RL off his wrap arcs in to be
 * the runner, LM dumps and splits out. RL then sets up the 32 on the left: their link shoots at him, RM wraps round on a
 * wide, even slightly backward arc; their link holds, the long ball looped over the top to LL, who draws him out and
 * feeds it back infield to the middle. The set-up exceptions apply to these passes.
 */
export function taxi(W, me) {
  const S = ST(), id = me.id, P = W.P, car = carrierOf(W);
  if (W.touches === 0) {
    // The drive set-up off the tap: RL on RM's heels (the quick half), LM close behind and inside, ready to run level.
    if (id === 'RL') return quickHalf(W, me, P.RM, 1);
    if (id === 'LM') { const rm = P.RM, tx = rm.p[0] - (S.r1_side_m ?? 2.5), ty = rm.p[1] + (S.r1_set_depth_m ?? 3); return { vx: clamp(rm.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(rm.v[1] + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) }; }
    return play32Short(W, me);
  }
  if (!W.ruck) return { vx: 0, vy: 0 };
  const m = W.ruck.mark, ground = W.ball.state === 'ground', bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
  if (W.touches === 1) {
    // First ruck as a 3-man drive (Pete, 15 Dec 2026: it is both a 32 Short and a 3-man drive). RL is half and pops
    // straight off the ground (quick pick and pop); LM, the runner, arrives almost level with him at pace on the short
    // line, not cutting across; RL then wraps round behind him to his inside. RM, the dumper, is straight up behind LM
    // to be the next half, no hesitation.
    if (!W.ruck.half) W.ruck.half = 'RL';
    if (id === 'RL' && (ground || (W.half === 'RL' && W.ball.who === 'RL' && me.mem.popped !== W.ruck.n))) { const w = ruckHalf(W, me, 'LM'); if (w.pass) me.mem.popped = W.ruck.n; return w; }
    if (id === 'LM' && W.ball.who !== 'LM' && !inAir(W, 'LM') && !(car && car.id !== 'RL')) {
      const dRL = P.dRL;
      return strikeAt(W, me, [bx - (S.r1_side_m ?? 2), by + (S.r1_depth_m ?? 2.5)], [bx - 0.3, by + 0.3], [dRL.p[0] - 0.8, dRL.p[1] - 2.5]);
    }
    if (id === 'RM') {
      // No clearing back off the ruck (that turned him round): he rolls it, hips to the front, and goes straight after LM.
      if (ground && W.t < W.ruck.rollAt) return { vx: clamp((m[0] + 0.8 - me.p[0]) * 3, -3, 3), vy: clamp((m[1] - me.p[1]) * 3, -3, 1), face: -Math.PI / 2 };
      // Never back behind the ruck to wait for him: he holds, facing up, and goes as LM comes past.
      const lm = P.LM, tx = lm.p[0] + (S.next_half_side_m ?? 0.8), ty = Math.min(lm.p[1] + (S.next_half_depth_m ?? 1.2), me.p[1]);
      const ahead = me.p[1] < lm.p[1] + (S.next_half_depth_m ?? 1.2); // LM still to come past him: he holds, he doesn't run ahead of the ball
      return { vx: clamp(lm.v[0] + (tx - me.p[0]) * 4, -PHY.vmax, PHY.vmax), vy: ahead ? 0 : clamp(Math.min(0, lm.v[1]) + (ty - me.p[1]) * 4, -PHY.vmax, PHY.vmax), face: -Math.PI / 2 };
    }
    if (car && car.id === 'LM') {
      // LM straight on at the heels of their link and takes the touch in the gap himself.
      // LM carries under control (C-ATT-CONNECT-01): he doesn't run away from RM (next half) and RL (wrapping to be the
      // runner); he takes the touch on their left middle, so the quick release can stretch him for a strong 32 on the left.
      // But he keeps attacking the gap between their left middle and their RL (Pete, 15 Dec 2026): drawing two defenders
      // disrupts the defence more than anything, so he eases off for his support, he never stops.
      if (id === 'LM') { const g2 = gap(P.dLM, P.dRL), sp = connectedPace(W, me, [['RM', CN().half_m ?? 2], ['RL', CN().runner_m ?? 3.5]], { drawing: true }); return runAt(me, g2[0] + (S.draw_bias_m ?? -0.5), g2[1] - 0.5, Math.min(sp, S.r1_carry_ms ?? 7.5)); }
      if (id === 'RL') { const tx = car.p[0] - (S.wrap_in_m ?? 2), ty = car.p[1] + (S.wrap_in_depth_m ?? 1.5); return { vx: clamp(car.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(car.v[1] + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) }; } // wraps to his inside
      // The left side drifts in with the ball (Pete, 15 Dec 2026: LL was stuck in his zone): LL keeps his width off the
      // ball, not off the touchline, so he can get to half for the left 32; LW stays outside him.
      if (id === 'LL') return to(me, Math.min(me.lane ?? me.p[0], car.p[0] - (LKW().width_m ?? 10)), car.p[1] + (S.ll_depth_m ?? 3), PHY.vmax, 2);
      if (id === 'LW') return to(me, Math.min(me.lane ?? me.p[0], car.p[0] - (LKW().width_m ?? 10) - (S.lw_out_m ?? 7)), car.p[1] + 4, PHY.vmax, 2);
      return to(me, me.lane ?? me.p[0], car.p[1] + 3, 6, 1);
    }
    return play32Short(W, me);
  }
  if (W.touches === 2) {
    // The 3-man drive ruck: RM half, RL the runner arcing in off his wrap, LM dumps and splits out.
    if (!W.ruck.half) W.ruck.half = 'RM';
    const g = gap(P.dLM, P.dLL); // the left 32 channel
    if (id === 'RM' && (ground || (W.half === 'RM' && W.ball.who === 'RM' && me.mem.popped !== W.ruck.n))) { const w = ruckHalf(W, me, 'RL'); if (w.pass) me.mem.popped = W.ruck.n; return w; }
    if (id === 'LM' && W.ball.who !== 'LM') { const sx = Math.max(P.dRL.p[0] + (S.split_outside_m ?? 3), m[0] + (S.split_mark_m ?? 5)); if (ground && W.t < W.ruck.rollAt) return dumperClear(W, me, [sx, m[1] + 1.5]); return to(me, sx, (car ? car.p[1] : m[1]) + 1.5, PHY.vmax, 3); }
    if (id === 'RL' && W.ball.who !== 'RL' && !inAir(W, 'RL') && !(car && car.id !== 'RM') && !me.mem.fedWrap) return strikeAt(W, me, [bx - (S.arc_side_m ?? 2.5), by + (S.arc_depth_m ?? 2.5)], [bx - 0.5, by + 0.5], [g[0] + 2, g[1] - 1], S, 'RM');
    if (id === 'LL' && !(car && car.id === 'LL') && !inAir(W, 'LL') && !(car && car.id === 'RM' && P.RL.mem.fedWrap)) return to(me, Math.min(me.lane ?? me.p[0], (car ? car.p[0] : bx) - (LKW().width_m ?? 10)), (car ? car.p[1] : by) + (S.ll_depth_m ?? 3), PHY.vmax, 3);
    if (car && car.id === 'RL') {
      const dLL = P.dLL;
      if (id === 'RL') {
        // Feed the wrap (Pete, 15 Dec 2026): once RM is round on his outside, give it to him to drag hard.
        const rm = P.RM, round = rm.p[0] < me.p[0] - 1 && rm.p[1] >= me.p[1] + 0.2 && len(rm.p[0] - me.p[0], rm.p[1] - me.p[1]) < 6;
        // Shooters (C-ATT-SHOOTER-01): their middle and RL are going back after the ruck; their link is the one set to
        // shoot. RL holds it and runs at him to draw him in, and gives the wrap only once he has come (or someone set is on him).
        if (me.mem.caught2 == null) me.mem.caught2 = W.t;
        const sr = readShooter(W, me, ['dLL', 'dLW']), late = W.t - me.mem.caught2 > (SH().hold_s ?? 2);
        if (round && !me.mem.fedWrap && (sr.committed || sr.threat || late || !sr.shooter)) { me.mem.fedWrap = true; W.log('read', { who: id, why: sr.committed ? `their ${sr.shooter.id.slice(1)} comes at him: feeds the wrap` : 'feeds the wrap: RM drags it hard outside their left middle' }); return { vx: me.v[0], vy: me.v[1], pass: 'RM' }; }
        if (!me.mem.fedWrap && sr.shooter) { const q = sr.shooter; if (!me.mem.drawLog) { me.mem.drawLog = true; W.log('read', { who: id, why: `holds it: draws their ${q.id.slice(1)} (the shooter) in` }); } return runAt(me, q.p[0] + (S.draw_inside_m ?? 1.5), q.p[1] + (S.draw_short_m ?? 1), S.draw_ms ?? 5.5); }
        // No ball out to LL (Pete, 15 Dec 2026): it pulls the attack out of shape; the wrapper drags it to LL instead.
        return readAndPlay(W, me, { options: ['RM'], prefer: () => [g[0], g[1] - 1], attackFirst: true, platform: true });
      }
      // The wrapper: round the outside of RL (wide, even slightly back if their link shoots), to take it and drag.
      if (id === 'RM') { const sh = P.dLL.v[1] > (S.shoot_ms ?? 2), tx = car.p[0] - (sh ? (S.wrap_wide_m ?? 4.5) : (S.wrap_side_m ?? 3)), ty = car.p[1] + (sh ? (S.wrap_back_m ?? 2.5) : 1.2); return { vx: clamp(car.v[0] + (tx - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: clamp(Math.min(0, car.v[1]) + (ty - me.p[1]) * 3, -PHY.vmax, PHY.vmax) }; }
      return outsideDeep(W, me, car, -1);
    }
    if (car && car.id === 'RM' && P.RL.mem.fedWrap) {
      // RM drags it hard, beating their left middle on his outside, and takes the touch there: a strong 32 platform on the left.
      // The drag (C-ATT-DRAG-01): across the face of their left middle toward LL, taking him wide, then the touch on him.
      if (id === 'RM') { const d = dragRun(W, me, P.dLM, -1, { ...S, toward: P.LL }); if (d) return d; return readAndPlay(W, me, { options: ['RL'], attackFirst: true }); }
      // A set play (Pete, 15 Dec 2026): everyone knows the drag ends in a touch and a 32 Short on the left. LL reads the
      // trigger (the touch is imminent) and gets to half on RM's heels; until then he holds his width. RL doesn't
      // overrun: he sits infield and deep, ready to strike on the short line.
      const near = Math.min(...W.D.map(k => len(W.P[k].p[0] - car.p[0], W.P[k].p[1] - car.p[1])));
      const soon = near < (S.imminent_m ?? 6) || (car.mem.dragT != null && W.t - car.mem.dragT > (S.imminent_s ?? 0.3));
      const inf = Math.sign(25 - car.p[0]) || 1;
      // LL on RM's outside shoulder (Pete, 15 Dec 2026), not infield: he is a live option outside, so their LL has to stay
      // honest and go wide with him, which gives RM more room outside their left middle and a stronger 32 platform. From
      // there he is a step from the ball when the touch comes, so he is half.
      // LL holds his width (C-ATT-LINKWIDTH-01): he is the target RM drags towards, and his width keeps their LL out; he
      // comes in to half only when the touch is on (a defender within in_m of RM), and he knows the 32 is coming his way.
      if (id === 'LL') {
        if ((car.mem.dragDone || near < (LKW().in_m ?? 2)) && !me.mem.toHalf) { me.mem.toHalf = true; W.log('read', { who: id, why: 'the touch is on: in to half for the 32' }); }
        if (me.mem.toHalf) return to(me, car.p[0] - inf * 0.8, car.p[1] + 1.2, PHY.vmax, 3);
        return to(me, Math.min(me.lane ?? me.p[0], car.p[0] - inf * (LKW().drag_width_m ?? 8)), car.p[1] + (LKW().depth_m ?? 1.5), PHY.vmax, 2);
      }
      if (id === 'RL') return to(me, car.p[0] + inf * (S.r3_side_m ?? 2.5), car.p[1] + (S.r3_wait_m ?? 4), PHY.vmax, 3);
      return support(W, me, car);
    }
    if (car && car.id === 'LL') {
      // LL jogs with it, draws their link out, then feeds it back infield to the middle.
      if (id === 'LL') {
        const dLL = P.dLL, chase = dLL.v[0] < -(S.chase_ms ?? 2) || len(dLL.p[0] - me.p[0], dLL.p[1] - me.p[1]) < (S.chase_close_m ?? 4);
        const mid = ['RL', 'RM', 'LM'].map(q => P[q]).filter(a => a.p[0] > me.p[0] && a.p[1] >= me.p[1] - 0.3).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
        if (me.mem.heldT == null) me.mem.heldT = W.t;
        if (mid && (chase || W.t - me.mem.heldT > (S.ll_hold_s ?? 1.2))) { if (!me.mem.fed) { me.mem.fed = true; W.log('read', { who: id, why: `their link chases out: back infield to ${mid.id}` }); } return { vx: me.v[0], vy: me.v[1], pass: mid.id }; }
        return { vx: -0.5, vy: -(S.ll_jog_ms ?? 2.5) };
      }
      if (id === 'RL' || id === 'RM') return to(me, g[0] + (id === 'RL' ? 0 : 3), car.p[1] + 1.5, PHY.vmax, 3); // into the channel, behind LL's ball
      return support(W, me, car);
    }
  }
  if (W.touches === 3 && P.RL.mem.fedWrap && W.ruck.dumper === 'RM') {
    // The left 32 Short (part of the set play): RM dumps and splits out, LL is half and pops to RL on the short line
    // into the left 32 channel, then wraps round behind him to his inside.
    if (!W.ruck.half) W.ruck.half = 'LL';
    const inf = Math.sign(25 - m[0]) || 1, g = gap(P.dLM, P.dLL);
    // As any 32 Short: behind the toucher, on towards the heels of the next man outside him (usually their LL).
    const te = [...W.events].reverse().find(e => e.k === 'touch'), tch = te && te.by && P[te.by];
    const outMan = tch ? (W.D.map(k => P[k]).filter(q => q !== tch && (q.p[0] - tch.p[0]) * -inf > 0.5).sort((a, b) => Math.abs(a.p[0] - tch.p[0]) - Math.abs(b.p[0] - tch.p[0]))[0] || P.dLL) : P.dLL;
    const heels = () => [outMan.p[0] + inf * (S.heels_in_m ?? 0.5), outMan.p[1] - (S.heels_m ?? 1.5)];
    // Before the ball is down (RM still placing it) LL is already going in to the ball and RL is setting his strike;
    // they don't drift off in support of the dumper.
    if (car && car.id === 'RM' && W.ball.who === 'RM') {
      if (id === 'LL') return to(me, m[0], m[1] + 0.6, PHY.vmax, 4);
      if (id === 'RL') return to(me, m[0] + inf * (S.r3_side_m ?? 2.5), m[1] + (S.r3_depth_m ?? 2.5) + 1, PHY.vmax, 3);
    }
    // The finish (Pete, 15 Dec 2026): ending on a 32 lets us go into any 32 move; picked beforehand. 'long': the 32 Long
    // back across: RL runs a hard short line at the ruck, then bounces out into the 32 channel on the other side (their
    // right middle and right link) as LL lifts it, and LL throws the long ball; LM and RW wide outside him for a 3 on 2.
    // 'auto' (Pete, 15 Dec 2026): the attack picks the finish from what it sees at the touch, and says which.
    if ((W.finish ?? 'short') === 'auto' && !W._finishCall) W._finishCall = callFinish(W, m, inf, outMan, tch);
    if ((W._finishCall || W.finish || 'short') === 'long') {
      const ch = () => [(P.dRM.p[0] + P.dRL.p[0]) / 2, Math.max(P.dRM.p[1], P.dRL.p[1]) + (S.long_front_m ?? 1)];
      const rl = P.RL, rlGo = rl.mem.longGo;
      if (id === 'LL' && (ground || (W.half === 'LL' && W.ball.who === 'LL' && me.mem.popped !== W.ruck.n))) {
        if (ground) return quickPick(W, me);
        if (rlGo && len(rl.p[0] - me.p[0], rl.p[1] - me.p[1]) < (S.long_range_m ?? 12) && rl.p[1] >= me.p[1] - 0.3) { me.mem.popped = W.ruck.n; W.log('read', { who: id, why: 'the long ball to RL bouncing out' }); return { vx: 0, vy: -1, pass: 'RL' }; }
        return { vx: 0, vy: -0.5 };
      }
      if (id === 'RL' && W.ball.who !== 'RL' && !inAir(W, 'RL') && !(car && car.id !== 'LL')) {
        // The hard short line at the ruck until LL has it, then the bounce out (the trigger for the long ball).
        if (W.ball.who === 'LL' && W.half === 'LL') { rl.mem.longGo = true; return kickOut(W, me, ch(), { swerve: true, plant: true }); }
        return to(me, m[0] + inf * 1.5, m[1] + 2, S.long_set_ms ?? 5, 3);
      }
      if ((id === 'LM' || id === 'RW') && !(car && car.id === id)) { const k = id === 'LM' ? 1 : 2, c0 = ch(); return to(me, Math.min(48, c0[0] + inf * (S.long_gap_m ?? 4.5) * k), (car ? car.p[1] : m[1]) + 2 + k, PHY.vmax, 2); }
      if (car && car.id === 'RL') {
        if (id === 'RL') return readAndPlay(W, me, { options: ['LM', 'RW', 'LL'], prefer: () => { const c0 = ch(); return [c0[0], c0[1] - 2]; }, attackFirst: true });
        if (id === 'LL') return { vx: clamp((m[0] + inf * (S.half_gap_m ?? 1.5) - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy: -(S.decoy_ms ?? 6) }; // the half attacks the gap beside the ruck: a decoy
        return support(W, me, car);
      }
    }
    if (id === 'LL' && (ground || (W.half === 'LL' && W.ball.who === 'LL' && me.mem.popped !== W.ruck.n))) { const w = ruckHalf(W, me, 'RL'); if (w.pass) me.mem.popped = W.ruck.n; return w; }
    if (id === 'RL' && W.ball.who !== 'RL' && !inAir(W, 'RL') && !(car && car.id !== 'LL')) return strikeAt(W, me, [bx + inf * (S.r3_side_m ?? 2.5), by + (S.r3_depth_m ?? 2.5)], [bx + inf * 0.3, by + 0.3], heels(), S, 'LL'); // as any 32 Short: behind the toucher, on towards the heels of their link
    if (id === 'RM' && W.ball.who !== 'RM') { const sx = m[0] - inf * (S.r3_split_m ?? 5); if (ground && W.t < W.ruck.rollAt) return dumperClear(W, me, [sx, m[1] + 1.5]); return to(me, sx, (car ? car.p[1] : m[1]) + 1.5, PHY.vmax, 3); }
    if (car && car.id === 'RL') {
      // LL pops and wraps round behind RL, then bounces out to his outside (Pete, 15 Dec 2026): he knows the wrap is coming,
      // so he runs his support under control (C-ATT-SUPPORT-01) and changes direction behind RL instead of following the
      // short line in; out there he keeps their LL honest.
      if (id === 'LL') {
        const behind = me.p[1] > car.p[1] + 0.8 || (me.p[0] - car.p[0]) * -inf > 0.5; // round behind him, or already outside him
        if (behind) me.mem.bounced = me.mem.bounced || (me.p[0] - car.p[0]) * -inf > -0.5;
        const tx = me.mem.bounced ? car.p[0] - inf * (S.ll_bounce_m ?? 3.5) : car.p[0], ty = car.p[1] + (me.mem.bounced ? (S.ll_bounce_depth_m ?? 1.5) : (S.ll_wrap_depth_m ?? 2));
        const w = { vx: car.v[0] + (tx - me.p[0]) * 3, vy: Math.max(car.v[1], -PHY.vmax) + (ty - me.p[1]) * 3 }, v = len(w.vx, w.vy) || 1, cap = Math.max(SPP().support_ms ?? 6, len(car.v[0], car.v[1]) + 0.5);
        return v > cap ? { vx: w.vx / v * cap, vy: w.vy / v * cap } : w;
      }
      // He keeps attacking the hole behind the toucher, on towards the heels of their link: the options come off that
      // (their link not cornering: step him on the outside).
      if (id === 'LW') return to(me, car.p[0] - inf * (S.lw_r3_m ?? 7), car.p[1] + 2, PHY.vmax, 3); // the outside option: he comes with RL, not off to the touchline
      if (id === 'RL') { return readAndPlay(W, me, { options: ['RM', 'LW', 'LL', 'LM'], prefer: heels, attackFirst: true, platform: true }); }
      return support(W, me, car);
    }
  }
  return openPlay(W, me);
}
