// Level 3 platform plays. B-32-SHORT-01 (Pete, 14 Dec 2026): from a 32 (our middle dumps for our link),
// the link has one option: pass to the runner, the opposite middle, who attacks the space behind their
// touching middle, aiming for the heels of their link. Positions are by role, from the right-hand 32:
// RM fixes and dumps, RL is the dummy half, LM runs; the rest hold their width.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';

const S = (R['B-32-SHORT-01'] && R['B-32-SHORT-01'].settings) || {};
const DUMP = (R['C-DUMP-02'] && R['C-DUMP-02'].settings) || {};

/** Seconds to cover d metres from speed v0 with the E-PHYS-01 acceleration curve. */
function runTime(d, v0 = 0) {
  let x = 0, v = v0, t = 0; const dt = 0.02;
  while (x < d && t < 3) { v += PHY.a0 * (1 - v / PHY.vmax) * dt; x += v * dt; t += dt; }
  return t;
}
const to = (me, x, y, cap = PHY.vmax, k = 2) => ({ vx: clamp((x - me.p[0]) * k, -cap, cap), vy: clamp((y - me.p[1]) * k, -cap, cap) });

export function play32Short(W, me) {
  const id = me.id, P = W.P, c = W.carrier(), dRM = P.dRM, dRL = P.dRL, dLM = P.dLM;
  const phase = W.touches; // 0: the fix; 1: the 32 short; 2+: play on
  // Phase 0: RM accelerates into the gap outside their middle and takes the touch on his outside (C-ATT-FIX-01).
  if (phase === 0) {
    const rm = P.RM;
    if (id === 'RM') return { vx: clamp((dRM.p[0] + (S.fix_outside_m ?? 1.5) - me.p[0]) * 1.5, -4, 4), vy: -PHY.vmax };
    if (id === 'RL') return { ...to(me, rm.p[0] + 1, rm.p[1] + (S.half_heels_m ?? 1.5), PHY.vmax, 3), vy: clamp((rm.p[1] + 1.5 - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + rm.v[1] * 0.9 };
    if (id === 'LM') return to(me, rm.p[0] - (S.runner_side_m ?? 2.5), rm.p[1] + (S.strike_depth_m ?? 3), PHY.vmax, 1.5);
    return to(me, me.lane ?? me.p[0], rm.p[1] + 2, 6, 1);
  }
  if (phase === 1 && W.ruck) {
    const m = W.ruck.mark;
    if (W.ball.state === 'ground') {
      if (!W.ruck.half) W.ruck.half = 'RL';
      if (id === 'RL') return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
      if (id === 'RM') return to(me, m[0], m[1] + (DUMP.behind_m ?? 0.3), DUMP.speed_ms ?? 3, 4); // dumps at the mark
      if (id === 'LM') {
        // Timed strike: take the pass at pace just inside the ball, then go.
        const h = P.RL, catchY = W.ball.pos[1] + (S.catch_behind_m ?? -0.5), holdY = W.ball.pos[1] + (S.strike_depth_m ?? 3);
        const tPick = Math.max(W.ruck.rollAt, W.t + len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6);
        const go = tPick + (S.flight_s ?? 0.25) - W.t <= runTime(Math.max(0, me.p[1] - catchY), len(me.v[0], me.v[1]));
        const bx = W.ball.pos[0] - (S.catch_inside_m ?? 1.5);
        return { vx: clamp((bx - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy: go ? -PHY.vmax : clamp((holdY - me.p[1]) * 2, -PHY.vmax, PHY.vmax) };
      }
      return to(me, me.lane ?? me.p[0], m[1] + 2, 6, 1);
    }
    // The link's one option: pass to LM.
    if (W.half === id && W.ball.who === id) return { vx: 0, vy: 0, pass: 'LM' };
    if (c && c.id === 'LM' && id === 'LM') {
      if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
      // At the heels of their link: through the space their touching middle left.
      if (me.p[1] > dRL.p[1] - 0.5) {
        const ax = dRL.p[0] - (S.heels_inside_m ?? 0.8), ay = dRL.p[1] - (S.heels_behind_m ?? 2.5), dx = ax - me.p[0], dy = ay - me.p[1], d = len(dx, dy) || 1;
        return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
      }
      return { vx: 0, vy: -PHY.vmax };
    }
    const lm = P.LM;
    if (id === 'RL') return to(me, lm.p[0] - (S.wrap_side_m ?? 2.5), lm.p[1] + (S.wrap_depth_m ?? 2.5)); // wraps round behind LM
    if (id === 'RM') return to(me, m[0] + (S.split_m ?? 6), m[1] + 1.5); // splits right
    return to(me, me.lane ?? me.p[0], lm.p[1] + 3, 6, 1);
  }
  // After LM's touch: hold (the scenario ends at the second touch).
  return { vx: 0, vy: 0 };
}
