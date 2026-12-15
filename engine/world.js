// The match world: players, ball, touches, rucks, onside line, outcomes.
// Brains (attack and defence behaviours) decide what each player wants; the world
// applies physics and the laws.
import R from './rules.json' with { type: 'json' };
import { PHY, steer, canTouch, inFront, len, clamp } from './physics.js';
import { applyStress } from './defence/stress.js';
import { leadPass, flightPos, INTERCEPT } from './ball.js';

const RETIRE = R['L-ONSIDE-01'].settings.retire_m;   // L-ONSIDE-01
const RUCK = R['C-DUMP-01'].settings;                 // C-DUMP-01
const SUBPOS = (R['C-ATT-SUBPOS-01'] && R['C-ATT-SUBPOS-01'].settings) || {}; // C-ATT-SUBPOS-01
const outOfPos = (W, id) => { const m = W.P[id] && W.P[id].mem; if (!m || SUBPOS.on === false || W.latch === id) return false; return !!(m.subOff || m.entering || (m.subOnAt != null && W.t - m.subOnAt < (SUBPOS.fresh_s ?? 2))); };
const TEMPO = (R['C-RUCK-TEMPO-01'] && R['C-RUCK-TEMPO-01'].settings) || {}; // C-RUCK-TEMPO-01
const TOUCHES = R['L-SIX-01'].settings.touches;       // L-SIX-01
const RESET = (R['C-GEN-RESET-01'] && R['C-GEN-RESET-01'].settings) || {}; // C-GEN-RESET-01
const DIVE = R['E-DIVE-01'].settings;                 // E-DIVE-01
const RET = (R['E-RETREAT-01'] && R['E-RETREAT-01'].settings) || {}; // E-RETREAT-01
const DDIVE = (R['E-DIVE-02'] && R['E-DIVE-02'].settings) || {}; // E-DIVE-02 (defenders)
const CORNER = R['C-DEF-CORNER-01'].settings;         // C-DEF-CORNER-01 (release)

/**
 * players: [{ id, team: 'A'|'D', p: [x, y], role?, brain }]
 * ball: id of the attacker holding the ball at the start.
 * onY: the defence's onside line at the start (e.g. 10 m from a tap).
 */
export function createWorld({ players, ball, onY, seed = 1, dt = 1 / 60, endOnTouch = false, bench = null }) {
  let x = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const W = {
    t: 0, dt, rnd, seed, endOnTouch, events: [], outcome: null, touches: 0,
    P: {}, A: [], D: [],
    ball: { state: 'hold', who: ball, flight: null, pos: null },
    ruck: null,               // { mark, toucher, dumper, rollAt, half, won }
    onY,                      // defenders onside when y <= onY + 0.25
    half: null,               // id of the dummy half while he has the ball
    log(k, o = {}) { this.events.push({ t: +this.t.toFixed(2), k, ...o }); if (k === 'dummy' && this.P[o.who]) this._dummy = { t: this.t, p: this.P[o.who].p.slice() }; },
  };
  // L-SUB-01 (Pete, 15 Dec 2026): eight subs a side in the interchange boxes (ours on the left, beside halfway; theirs on
  // the right). Each player wears a number; the roles (LW..RW) stay, the man playing one changes when he subs.
  W.box = { A: { x0: -6, x1: -1, y0: 25, y1: 45, out: -1 }, D: { x0: 51, x1: 56, y0: 25, y1: 45, out: 51 } };
  W.bench = bench ? { A: bench.A.slice(), D: bench.D.slice() } : null;
  const NUM = { LW: 1, LL: 2, LM: 3, RM: 4, RL: 5, RW: 6 };
  for (const q of players) {
    const pl = { num: q.num ?? NUM[q.id.replace(/^d/, '')], ...q, p: q.p.slice(), v: q.v ? q.v.slice() : [0, 0], t: 0, // a rolling start when the scenario gives a velocity
      hip: q.team === 'D' ? Math.PI / 2 : -Math.PI / 2, onside: true, mem: {} };
    W.P[pl.id] = pl; (pl.team === 'A' ? W.A : W.D).push(pl.id);
  }
  W.carrier = () => (W.ball.state === 'hold' ? W.P[W.ball.who] : null);
  /** L-SUB-01: send a player off: he runs to his team's box; once in it, the next man on the bench comes on in his role. */
  W.subOff = id => { const pl = W.P[id]; if (pl && W.bench && !pl.mem.subOff && W.ball.who !== id) { pl.mem.subOff = true; W.log('sub_go', { who: id, num: pl.num }); } };
  W.pass = (fromId, toId, ahead, opts = {}) => {
    // E-DIVE-02 (Pete, 15 Dec 2026, the Backdoor): a defender fixed on the passer (close, facing him) can't dive out
    // onto the receiver straight away: his hips are on the passer for fixed_s.
    { const pa = W.P[fromId]; for (const id of W.D) { const d = W.P[id], dx = pa.p[0] - d.p[0], dy = pa.p[1] - d.p[1], L = len(dx, dy) || 1;
      if (L < (DDIVE.fixed_m ?? 3) && (Math.cos(d.hip) * dx + Math.sin(d.hip) * dy) / L > 0.5) d.fixedUntil = W.t + (DDIVE.fixed_s ?? 0.6); } }
    // E-PASS-04 (Pete, 14 Dec 2026): the pass is placed into the receiver's running line, so he catches it
    // without breaking stride: he keeps running that line, at full pace, while it is in the air.
    // His line is the way he is running, but always up the pitch: a receiver still coming round (a wrap) runs
    // forward and across, never back, onto the ball.
    const rc = W.P[toId], sp = len(rc.v[0], rc.v[1]);
    let dir = lineDir(rc);
    // A pass that pushes him out (Pete, 15 Dec 2026): for a man set to attack outside (mem.pushOut = the outward side),
    // the ball goes direct and hard onto an outward line in front of him, so he takes it running out.
    if (rc.mem.pushOut) { const ox = rc.mem.pushOut * (R['C-ATT-ENGAGE-01'] ? (R['C-ATT-ENGAGE-01'].settings.push_x ?? 0.5) : 0.5); dir = [ox, -Math.sqrt(1 - ox * ox)]; }
    const f = leadPass(W.P[fromId], rc, ahead || (T => runLine(rc, dir, T)), W.t, true, opts);
    f.dir = dir;
    // Where his line would have taken him; if the ball can't go there (it would be forward), he checks his run
    // and arrives where it lands instead.
    const free = leadPass(W.P[fromId], rc, ahead || (T => runLine(rc, dir, T)), W.t, false, opts);
    if (free.p1[1] < f.p1[1] - 0.05) f.check = true;
    W.ball = { state: 'air', who: null, flight: f, pos: null };
    if (W.half === fromId) W.half = null;
    const rel = (f.p1[1] - f.p0[1]) / f.T - f.vp[1];
    W.log('pass', { from: fromId, to: toId, type: f.type, ...(f.catchPass ? { catch: true } : {}), ...(rel < -0.05 ? { fwd: +rel.toFixed(2) } : {}) });
    return f;
  };
  /** Where a pass to toId would land if the passer threw it now, ignoring the forward rule: the read uses it to
   *  pass only to a man the ball can reach without going forward (L-FORWARD-01). */
  W.planPass = (fromId, toId, opts = {}) => {
    const rc = W.P[toId], sp = len(rc.v[0], rc.v[1]);
    const dir = lineDir(rc);
    return leadPass(W.P[fromId], rc, T => runLine(rc, dir, T), W.t, false, opts);
  };
  return W;
}

/** The receiver's running line for a pass (E-PASS-04): the way he runs, always up the pitch (forward and
 *  across at most), and straight up the touchline when he is within 3 m of it, never off the pitch. */
export function lineDir(rc) {
  const sp = len(rc.v[0], rc.v[1]);
  let dir = sp > 1 ? [rc.v[0] / sp, rc.v[1] / sp] : [0, -1];
  if (dir[1] > -0.6) { const lx = Math.max(-0.8, Math.min(0.8, dir[0])); dir = [lx, -Math.sqrt(1 - lx * lx)]; }
  if ((rc.p[0] > 47 && dir[0] > 0) || (rc.p[0] < 3 && dir[0] < 0)) dir = [0, -1];
  return dir;
}

export const predict = (pl, T) => [pl.p[0] + pl.v[0] * T, pl.p[1] + pl.v[1] * T];
/** Where a player will be after T s running his line `dir` flat out from his current speed (E-PHYS-01). */
export function runLine(pl, dir, T) {
  let v = Math.max(0, pl.v[0] * dir[0] + pl.v[1] * dir[1]), x = 0; const dt = 0.02;
  for (let t = 0; t < T; t += dt) { v += PHY.a0 * (1 - v / PHY.vmax) * dt; x += v * dt; }
  return [pl.p[0] + dir[0] * x, pl.p[1] + dir[1] * x];
}

/** Advance the world one step. */
export function step(W) {
  if (W.outcome) return;
  const dt = W.dt;
  // 1. Every player decides, then moves.
  const wants = {};
  // Reaction time (E-REACT-01): when the ball changes hands, defenders carry on with
  // what they were doing for PHY.react seconds before they respond to it.
  // A catch by the man the pass was thrown to is not a new change: they reacted to the pass already.
  const bkey = (W.ball.state === 'ground' ? 'ground' : 'p') + ':' + (W.ball.who || (W.ball.flight && W.ball.flight.to) || '');
  if (bkey !== W._bkey) { W._bkey = bkey; W._bchg = W.t; }
  const hkey = W.ball.state + ':' + (W.ball.who || '');
  if (hkey !== W._hkey) { W._hkey = hkey; if (W.ball.state === 'hold') W.heldSince = W.t; }
  for (const id of [...W.A, ...W.D]) {
    const pl = W.P[id];
    if (pl.team === 'D' && W.t - (W._bchg ?? -9) < PHY.react && pl._last && !pl._last.noReact) wants[id] = pl._last;
    else if (W.ball.state === 'air' && W.ball.flight.to === id && W.ball.flight.check) { const f = W.ball.flight, me = W.P[id], left = Math.max(0.1, f.t0 + f.T - W.t), dx = f.p1[0] - me.p[0], dy = f.p1[1] - me.p[1], d = len(dx, dy) || 1, sp = Math.min(PHY.vmax, d / left); wants[id] = { vx: dx / d * sp, vy: dy / d * sp }; } // checks his run to take a pass that can't go forward
    else if (W.ball.state === 'air' && W.ball.flight.to === id && W.ball.flight.dir && !pl.mem.kicked) {
      // Runs onto the pass (E-PASS-04); a man kicking out keeps his kick line. Checking his run (Pete, 15 Dec 2026): if he
      // sees a defender rushing in on him, he eases off to check_ms instead of accelerating, to buy time for his pass.
      const RDs = (R['C-ATT-READ-01'] || {}).settings || {};
      const mateOut = side => W.A.some(aid => { const a = W.P[aid]; return a !== pl && side * (a.p[0] - pl.p[0]) > 2 && a.p[1] >= pl.p[1] - 1 && Math.abs(a.p[0] - pl.p[0]) < 12; });
      const rush = RDs.check_ms != null && W.D.some(did => { const d = W.P[did]; if (!d.onside || d.down != null) return false; const dx = pl.p[0] - d.p[0], dy = pl.p[1] - d.p[1], L = len(dx, dy) || 1; return d.p[1] < pl.p[1] && L < (RDs.check_seen_m ?? 8) && (d.v[0] * dx + d.v[1] * dy) / L > (RDs.check_rush_ms ?? 3) && mateOut(Math.sign(pl.p[0] - d.p[0]) || 1); }); // a man in front rushing in, with a team-mate the other side of him to pass to
      const sp = rush ? Math.min(PHY.vmax, Math.max(RDs.check_ms, 0)) : PHY.vmax;
      if (rush && !pl.mem.checked) { pl.mem.checked = true; W.log('check', { who: id }); }
      wants[id] = { vx: W.ball.flight.dir[0] * sp, vy: W.ball.flight.dir[1] * sp };
    }
    else if (pl.mem.subOff) { const B = W.box[pl.team], tx = (B.x0 + B.x1) / 2, ty = clamp(pl.p[1], B.y0 + 2, B.y1 - 2), dx = tx - pl.p[0], dy = ty - pl.p[1], d = len(dx, dy) || 1; wants[id] = { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; } // L-SUB-01: off to the box, flat out
    else wants[id] = pl.brain(W, pl) || { vx: 0, vy: 0 };
    // C-GEN-RESET-01: a reset after a failed attempt near the line. The attack is in no rush: everyone but the dumper and
    // the half jogs back into his line shape (his lane, reset_depth_m behind the mark) while the ball comes back.
    if (pl.team === 'A' && W.ruck && W.ruck.reset && W.ball.state === 'ground' && id !== W.ruck.dumper && id !== W.ruck.half && W.t < W.ruck.rollAt - (RESET.ready_s ?? 0.6)) {
      const m = W.ruck.mark, tx = clamp(pl.lane ?? pl.p[0], 2, 48), ty = m[1] + (RESET.depth_m ?? 3), dx = tx - pl.p[0], dy = ty - pl.p[1], dd = len(dx, dy) || 1, sp = Math.min(RESET.jog_ms ?? 4, dd * 2);
      wants[id] = { vx: dx / dd * sp, vy: dy / dd * sp };
    }
    if (pl.team === 'D') wants[id] = applyStress(W, pl, wants[id]); // C-DEF-STRESS-01
    // An attacker without the ball never runs over the touchline (Pete, 14 Dec 2026: the wing ran off the pitch).
    const w = wants[id];
    if (pl.team === 'A' && W.ball.who !== id && w && !pl.mem.subOff && !pl.mem.entering) {
      if (w.vx > 0) w.vx = Math.min(w.vx, Math.max(0, (48.5 - pl.p[0]) * 3));
      else if (w.vx < 0) w.vx = Math.max(w.vx, -Math.max(0, (pl.p[0] - 1.5) * 3));
    }
    pl._last = { ...wants[id], pass: undefined };
  }
  for (const id of [...W.A, ...W.D]) {
    const pl = W.P[id];
    pl.style = wants[id].style ?? pl.style;
    // E-DIVE-01: a carrier who dives is committed: no steering, no pass, ball first.
    if (wants[id].dive && !pl.dive && W.ball.state === 'hold' && W.ball.who === id && W.half !== id) {
      const sp = len(pl.v[0], pl.v[1]) || 1;
      pl.dive = { t0: W.t, v: [pl.v[0] * DIVE.keep_speed, pl.v[1] * DIVE.keep_speed], dir: [pl.v[0] / sp, pl.v[1] / sp] };
      W.log('dive', { who: id, y: +pl.p[1].toFixed(1) });
    }
    // E-DIVE-02: a defender on the ground (after a dive) can't move; a diving defender is committed to his line.
    if (pl.down != null) { if (W.t < pl.down) { pl.v = [0, 0]; pl.t += dt; continue; } pl.down = null; }
    if (pl.ddive) {
      pl.p[0] += pl.ddive.v[0] * dt; pl.p[1] += pl.ddive.v[1] * dt; pl.v = pl.ddive.v.slice(); pl.t += dt;
      if (W.t - pl.ddive.t0 >= (DDIVE.flight_s ?? 0.4)) { if (!pl.ddive.hit) W.log('dive_miss', { who: id }); pl.mem.lieDir = Math.atan2(pl.ddive.dir[1], pl.ddive.dir[0]); pl.down = W.t + (pl.ddive.hit ? (DDIVE.touch_down_s ?? 1.0) : (DDIVE.miss_down_s ?? 1.8)); pl.ddive = null; pl.v = [0, 0]; }
      continue;
    }
    if (pl.team === 'D' && pl.onside && DDIVE.min_speed_ms != null && shouldDDive(W, pl)) {
      const sp = len(pl.v[0], pl.v[1]) || 1, k = DDIVE.keep_speed ?? 0.85;
      pl.ddive = { t0: W.t, v: [pl.v[0] * k, pl.v[1] * k], dir: [pl.v[0] / sp, pl.v[1] / sp] };
      W.log('ddive', { who: id, on: W.ball.who });
      continue;
    }
    if (pl.dive) { pl.p[0] += pl.dive.v[0] * dt; pl.p[1] += pl.dive.v[1] * dt; pl.v = pl.dive.v.slice(); pl.t += dt; continue; }
    // E-RETREAT-01: planting after the retreat: he can only stop, not push off yet.
    if (pl.settleUntil != null && W.t < pl.settleUntil) wants[id] = { ...wants[id], vx: 0, vy: 0 };
    steer(pl, wants[id], dt);
    pl.p[0] = clamp(pl.p[0], pl.mem.subOff || pl.mem.entering ? -6 : -1, pl.mem.subOff || pl.mem.entering ? 56 : 51);
    if (pl.mem.entering && pl.p[0] > 0.5 && pl.p[0] < 49.5) pl.mem.entering = false; // on the pitch
    // L-SUB-01: in the box: he is off, and the next man comes on in his role at the box's edge.
    if (pl.mem.subOff) { const B = W.box[pl.team]; if (pl.p[0] > B.x0 - 0.5 && pl.p[0] < B.x1 + 0.01 && pl.p[1] > B.y0 && pl.p[1] < B.y1 || (pl.team === 'D' && pl.p[0] >= B.x0 && pl.p[1] > B.y0 && pl.p[1] < B.y1)) {
      const off = pl.num, on = W.bench[pl.team].shift(); W.bench[pl.team].push(off);
      W.log('sub', { team: pl.team, role: id, off, on });
      pl.num = on; pl.mem = { entering: true, subOnAt: W.t }; pl.p = [B.out, clamp(pl.p[1], B.y0 + 1, B.y1 - 1)]; pl.v = [pl.team === 'A' ? 3 : -3, 0];
      continue;
    } }
    if (pl.team === 'A' && W.ball.who !== id && !pl.mem.subOff && !pl.mem.entering) { const x = clamp(pl.p[0], 0.3, 49.7); if (x !== pl.p[0]) { pl.p[0] = x; pl.v[0] = 0; } } // a support player stays on the pitch
    if (wants[id].pass && W.ball.state === 'hold' && W.ball.who === id) {
      // C-ATT-SUBPOS-01 (Pete, 15 Dec 2026): a man going off to the box, or just on from it, is out of position: no pass
      // to him (the latch, coming on to take the ball, excepted). The pass goes to the nearest man in position behind
      // the carrier within reach instead, or is not made.
      let to = wants[id].pass;
      if (outOfPos(W, to)) { const alt = W.A.filter(k => k !== id && !outOfPos(W, k) && W.P[k].p[1] >= pl.p[1] + 0.3 && len(W.P[k].p[0] - pl.p[0], W.P[k].p[1] - pl.p[1]) < (SUBPOS.reach_m ?? 10)).sort((a, b) => len(W.P[a].p[0] - pl.p[0], W.P[a].p[1] - pl.p[1]) - len(W.P[b].p[0] - pl.p[0], W.P[b].p[1] - pl.p[1]))[0];
        if (!pl.mem.subPosLog || pl.mem.subPosLog !== to) { pl.mem.subPosLog = to; W.log('read', { who: id, why: `${to} is going on or off: ${alt ? 'to ' + alt + ' instead' : 'no pass'}` }); }
        to = alt || null; }
      if (to) W.pass(id, to, null, { catchPass: !!wants[id].catchPass, float: !!wants[id].float });
    }
  }
  W.t += dt;
  // 2. Onside (L-ONSIDE-01): a defender is onside once he is back behind the line.
  // E-RETREAT-01 (Pete, 15 Dec 2026): the toucher, retreating on his corner angle with his hips turned, has to plant
  // (turn_s) when he reaches onside before he can push off again. The rest of the line backs off facing the ball,
  // and the physics (braking from the backpedal) already limits them.
  for (const id of W.D) { const d = W.P[id]; if (!d.onside && d.p[1] <= W.onY + 0.25) { d.onside = true; if (d.v[1] < -0.5 && W.ruck && W.ruck.toucher === id) d.settleUntil = W.t + (RET.turn_s ?? 0.3); W.log('onside', { who: id }); } }
  // 3. Ball in flight: interceptions (E-INTERCEPT-01), then the catch.
  if (W.ball.state === 'air') {
    const f = W.ball.flight, bp = flightPos(f, W.t);
    if (W.t - f.t0 >= INTERCEPT.react) for (const id of W.D) {
      const d = W.P[id]; if (!d.onside) continue;
      const dd = len(d.p[0] - bp[0], d.p[1] - bp[1]);
      const facing = Math.cos(d.hip) * (bp[0] - d.p[0]) + Math.sin(d.hip) * (bp[1] - d.p[1]) >= -0.05;
      if (!facing) continue;
      if (dd <= INTERCEPT.catchDist) { W.outcome = { k: 'intercept', by: id, t: W.t }; W.log('intercept', { by: id, to: f.to }); return; }
      if (dd <= INTERCEPT.riskDist && !f.risk) { f.risk = id; W.log('risk', { by: id, to: f.to, d: +dd.toFixed(2) }); }
    }
    if (W.t - f.t0 >= f.T) { W.ball = { state: 'hold', who: f.to, flight: null, pos: null }; const rc = W.P[f.to]; rc.mem.caughtAt = W.t; rc.mem.catchFromX = f.p0[0]; W.log('catch', { who: f.to }); }
  }
  // 4. The ball on the ground: the half picks it up (L-ROLLBALL-01).
  if (W.ball.state === 'ground' && W.ruck && W.t >= W.ruck.rollAt) {
    const h = W.ruck.half && W.P[W.ruck.half];
    if (h && len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) < 1.0) {
      W.ball = { state: 'hold', who: h.id, flight: null, pos: null }; W.half = h.id; W.ruck.pickedAt = W.t;
      W.log('pick', { who: h.id });
    }
  }
  // 5. Touches (L-TOUCH-01, E-REACH-02) and tries (L-TRY-01).
  const c = W.carrier();
  if (c && c.dive) {
    // E-DIVE-01: low, so only a low reach, once the defender has reacted and got his hands down.
    const el = W.t - c.dive.t0;
    const toucher = W.D.map(id => W.P[id]).find(d => d.onside && len(c.p[0] - d.p[0], c.p[1] - d.p[1]) <= DIVE.low_reach_m && inFront(d, c.p[0], c.p[1])
      && el >= PHY.react + (d.low ? 0 : DIVE.get_low_s));
    if (toucher) { c.dive = null; return touch(W, c, toucher); }
    if (el >= DIVE.flight_s) {
      const bx = c.p[0] + c.dive.dir[0] * DIVE.ball_ahead_m, by = c.p[1] + c.dive.dir[1] * DIVE.ball_ahead_m;
      c.dive = null; c.v = [0, 0];
      if (by <= 0) { W.outcome = { k: 'try', who: c.id, t: W.t, x: bx, dive: true }; W.log('try', { who: c.id, dive: true }); return; }
      W.log('short', { who: c.id, y: +by.toFixed(1) }); return touch(W, c, null); // grounded short: played as a touch at that spot
    }
  } else if (c) {
    if (c.p[1] <= 0 && W.half !== c.id) { W.outcome = { k: 'try', who: c.id, t: W.t, x: c.p[0] }; W.log('try', { who: c.id }); return; }
    // A diving defender reaches further, straight ahead along his dive (E-DIVE-02).
    const toucher = W.D.map(id => W.P[id]).find(d => d.onside && d.down == null && (d.ddive ? diveReach(d, c, W.t) : canTouch(d, c)));
    if (toucher && toucher.ddive) toucher.ddive.hit = true;
    // The half picks up and plays it in one action (L-HALF-01): he can't be touched in the instant he lifts it.
    if (toucher && !(W.half === c.id && W.ruck && W.ruck.pickedAt === W.t)) touch(W, c, toucher);
    // C-DEF-CORNER-01: the toucher, back onside and within reach of the half, calls release.
    if (W.ruck && !W.ruck.released && W.half === c.id) { const tc = W.P[W.ruck.toucher]; if (tc && tc.onside && len(tc.p[0] - c.p[0], tc.p[1] - c.p[1]) <= CORNER.release_m) { W.ruck.released = true; W.log('release', { by: tc.id }); } }
  }
  // Defenders crouched ready on their own line (for dives): still, and within 1.5 m of the try line.
  for (const id of W.D) { const d = W.P[id]; d.low = d.p[1] < 1.5 && len(d.v[0], d.v[1]) < 1; }
}

function touch(W, c, d) {
  if (d && W.half === c.id) { W.outcome = { k: 'turnover', by: d.id, t: W.t, half: true }; W.log('turnover', { by: d.id, who: c.id }); return; } // L-HALF-01
  W.touches++;
  // C-DUMP-01: the dumper wins the ruck unless the toucher is square on in front of him.
  // C-DEF-TOUCH-01: a dominant touch (midfield) is square more often but leaves the toucher standing.
  const dom = d && d.style === 'dominant';
  // Getting square is a contest against time (Pete, 14 Dec): a defender who shoots up and gets to the carrier
  // early (closing fast, little time since he committed) is square, the runner can't adjust; a flat-footed
  // defender, or one the runner has had time to read, is stepped to the side. In between, geometry decides.
  const dx = d ? c.p[0] - d.p[0] : 1, dd = d ? len(dx, c.p[1] - d.p[1]) || 1 : 1;
  const close = d ? (d.v[0] * dx + d.v[1] * (c.p[1] - d.p[1])) / dd : 0, since = W.t - (W.heldSince ?? 0); // time the runner has had with the ball to read him
  // Square on and closing hard (a piston shooter running through him) is square even if the runner has had the ball a while.
  const front = d ? (c.p[1] - d.p[1]) / dd : 0;
  const contest = !d ? 'none' : (close >= RUCK.shoot_ms && since < RUCK.adjust_s) || (close >= (RUCK.hard_close_ms ?? 99) && front >= Math.cos((RUCK.hard_angle_deg ?? 30) * Math.PI / 180)) ? 'shot' : close < RUCK.flat_ms || since >= RUCK.adjust_s ? 'read' : 'even';
  const square = contest === 'shot' || (contest === 'even' && Math.abs(dx) < RUCK.square_m * (dom ? 2 : 1) && d.p[1] < c.p[1]);
  if (dom) d.v = [0, 0];
  const sd = Math.sign(dx) || 1;
  const mark = [clamp(c.p[0], 1, 49), c.p[1]]; // the ball is played in the field of play (a touch right on the sideline is marked a metre in)
  if (!square) { mark[1] -= RUCK.won_forward_m; mark[0] = clamp(mark[0] + sd * RUCK.won_side_m, 1, 49); }
  W.onY = Math.max(mark[1] - RETIRE, 0);
  for (const id of W.D) { const q = W.P[id]; if (q.p[1] > W.onY + 0.25) q.onside = false; }
  for (const id of W.D) W.P[id].mem = {}; // a new phase: fresh reads
  W.ruck = { n: W.touches, mark, toucher: d ? d.id : null, dumper: c.id, won: !square, rollAt: W.t + (RUCK.roll_s ?? 0.35) + (square ? RUCK.lost_delay_s : 0), half: null };
  W.ball = { state: 'ground', who: null, flight: null, pos: [mark[0], mark[1] + 0.5] };
  // C-RUCK-TEMPO-01 (Pete, 15 Dec 2026): one movement at the ruck. The dumper brakes hard on the touch and goes down
  // within overrun_m, never running on and walking back. The exception: a runner going hard to beat his man, touched
  // from the side or behind, carries on with his momentum. Not in the box moves, where nobody takes that 50/50.
  if (TEMPO.on !== false) {
    const sp = len(c.v[0], c.v[1]), beating = sp >= (TEMPO.beat_ms ?? 5) && d && front < (TEMPO.beat_front ?? 0.5) && !W.boxMove;
    const vmaxDump = Math.sqrt(2 * PHY.a0 * (TEMPO.overrun_m ?? 1));
    if (!beating && sp > vmaxDump) { c.v = [c.v[0] * vmaxDump / sp, c.v[1] * vmaxDump / sp]; }
  }
  // C-GEN-RESET-01 (Pete, 15 Dec 2026): a failed attempt to score (a touch within zone_m of the line) resets both sides:
  // bringing the ball back takes a while, the defence gets set, and the attack is in no rush. Not when the touch is a
  // pre-called phase (the 32's second phase, a scripted move) or there is an obvious vulnerability (a defender, other
  // than the toucher, caught upfield of the ball, out of the line).
  if (RESET.on !== false && mark[1] < (RESET.zone_m ?? 5.5) && !(W.preCalled && W.touches <= W.preCalled)) {
    const out = W.D.filter(k => k !== (d && d.id) && W.P[k].p[1] > mark[1] + (RESET.out_m ?? 3)).length;
    if (out < (RESET.vuln_out ?? 1)) { W.ruck.reset = true; W.ruck.rollAt += RESET.reset_s ?? 3; W.log('reset', { y: +mark[1].toFixed(1) }); }
  }
  W.log('touch', { n: W.touches, who: c.id, by: d ? d.id : null, won: !square, contest, since: +since.toFixed(2), close: +close.toFixed(1), ...(dom ? { dominant: true } : {}), x: +mark[0].toFixed(1), y: +mark[1].toFixed(1) });
  if (W.endOnTouch) { W.outcome = { k: 'touch', who: c.id, by: d ? d.id : null, t: W.t, y: mark[1] }; return; }
  if (W.touches >= TOUCHES) { W.outcome = { k: 'changeover', t: W.t }; W.log('changeover'); }
}

/** Run until an outcome or `tMax` seconds. Returns the world; `frames` if asked. */
export function run(W, tMax = 20, { frames = false } = {}) {
  const fr = [];
  while (!W.outcome && W.t < tMax) {
    step(W);
    if (frames && Math.round(W.t / W.dt) % 2 === 0) fr.push({ t: W.t, P: Object.fromEntries(Object.values(W.P).map(q => [q.id, [q.p[0], q.p[1], q.hip, q.dive ? 'dive' : q.ddive ? 'dive' : q.down != null ? 'down' : '', q.dive ? Math.atan2(q.dive.dir[1], q.dive.dir[0]) : q.ddive ? Math.atan2(q.ddive.dir[1], q.ddive.dir[0]) : (q.mem.lieDir ?? q.hip), q.num]])), ball: W.ball.state === 'air' ? flightPos(W.ball.flight, W.t) : W.ball.state === 'ground' ? W.ball.pos : null, onY: W.onY, ...(W.bench ? { bench: { A: W.bench.A.slice(), D: W.bench.D.slice() } } : {}) });
  }
  if (!W.outcome) W.outcome = { k: 'time', t: W.t };
  W.frames = fr;
  return W;
}

/** E-DIVE-02: is the defender's dive reach on the carrier (within full stretch, inside the dive cone)? */
function diveReach(d, c, now) {
  const dx = c.p[0] - d.p[0], dy = c.p[1] - d.p[1], D = len(dx, dy) || 1;
  const cos = (dx * d.ddive.dir[0] + dy * d.ddive.dir[1]) / D;
  // His hands get there through the dive: reach grows from standing to full stretch over its flight.
  const el = Math.min(1, (now - d.ddive.t0) / (DDIVE.flight_s ?? 0.4));
  return D <= PHY.reach + ((DDIVE.dive_reach_m ?? 2.6) - PHY.reach) * el && cos >= Math.cos((DDIVE.max_angle_deg ?? 30) * Math.PI / 180);
}

/** E-DIVE-02 (Pete, 15 Dec 2026): does a defender dive now? Only with momentum, at a carrier straight ahead and just
 *  out of reach, when he would miss on his feet; and only some of the time. */
function shouldDDive(W, d) {
  const c = W.carrier();
  if (!c || c.dive || W.D.includes(c.id)) return false;
  if (d.fixedUntil != null && W.t < d.fixedUntil) return false; // fixed on the passer
  if (W.A.some(id => id !== c.id && len(W.P[id].p[0] - d.p[0], W.P[id].p[1] - d.p[1]) < (DDIVE.engaged_m ?? 1.5))) return false; // still tied up with another attacker
  // Not diving at a man running away from him: he must be closing on the carrier (min_close_ms), not chasing him from behind.
  { const rx = c.p[0] - d.p[0], ry = c.p[1] - d.p[1], L = len(rx, ry) || 1; if (((d.v[0] - c.v[0]) * rx + (d.v[1] - c.v[1]) * ry) / L < (DDIVE.min_close_ms ?? 1.5)) return false; }
  const sp = len(d.v[0], d.v[1]);
  if (sp < (DDIVE.min_speed_ms ?? 5)) return false;
  const tf = (DDIVE.flight_s ?? 0.4) / 2, qx = c.p[0] + c.v[0] * tf, qy = c.p[1] + c.v[1] * tf;
  const dx = qx - d.p[0], dy = qy - d.p[1], D = len(dx, dy) || 1;
  if (D <= PHY.reach || D > (DDIVE.dive_reach_m ?? 2.6)) return false;
  if ((dx * d.v[0] + dy * d.v[1]) / (D * sp) < Math.cos((DDIVE.max_angle_deg ?? 30) * Math.PI / 180)) return false;
  // He would miss on his feet: on present courses the carrier never comes within standing reach in look_s.
  // Or he is rushing the passer and a dive gets him there gain_s sooner than his feet would (Pete's quickie: he dives
  // to stop the pass; if the ball has gone, he is out of the game).
  let tFeet = Infinity;
  for (let t = 0; t <= (DDIVE.look_s ?? 0.5); t += 0.05) {
    if (len(c.p[0] + c.v[0] * t - d.p[0] - d.v[0] * t, c.p[1] + c.v[1] * t - d.p[1] - d.v[1] * t) <= PHY.reach) { tFeet = t; break; }
  }
  // When the dive gets there: his reach grows from standing to full stretch over the dive.
  const tDive = (DDIVE.flight_s ?? 0.4) * Math.max(0, Math.min(1, (D - PHY.reach) / ((DDIVE.dive_reach_m ?? 2.6) - PHY.reach)));
  if (tFeet !== Infinity && tFeet - tDive < (DDIVE.gain_s ?? 0.2)) return false;
  // One decision per chance (per carrier he is diving at): he goes only some of the time.
  const key = c.id + ':' + (W.heldSince ?? 0).toFixed(2);
  if (d.mem.diveKey === key) return false;
  d.mem.diveKey = key;
  return W.rnd() < (DDIVE.chance ?? 0.5);
}
