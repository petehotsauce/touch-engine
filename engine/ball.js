// Passing, catching and interceptions (E-PASS-02, E-PASS-03, E-INTERCEPT-01).
import R from './rules.json' with { type: 'json' };
import { len, clamp, PHY } from './physics.js';

const P2 = R['E-PASS-02'].settings, IC = R['E-INTERCEPT-01'].settings, FWD = (R['L-FORWARD-01'] && R['L-FORWARD-01'].settings) || {};

/** Pass type, ball speed and release time for a pass of `d` metres (E-PASS-02). */
export function passType(d) {
  if (d <= P2.pop.range_m[1]) return { type: 'pop', v: P2.pop.ball_ms, rel: P2.pop.release_s };
  if (d <= P2.flat.range_m[1]) {
    const [a, b] = P2.flat.ball_ms, [r0, r1] = P2.flat.range_m;
    return { type: 'flat', v: a + (b - a) * clamp((d - r0) / (r1 - r0), 0, 1), rel: P2.flat.release_s };
  }
  return { type: 'long', v: P2.long.ball_ms, rel: P2.long.release_s };
}

/**
 * A lead pass from passer to receiver: aimed where the receiver will be, never
 * forward out of the hands (L-FORWARD-01, judged by the hands: Pete 14 Dec).
 * `ahead(t)` predicts the receiver's position t seconds from now.
 */
export function leadPass(passer, receiver, ahead, now, clampFwd = true) {
  const p0 = passer.p.slice(), vp = passer.v.slice();
  let p1 = receiver.p.slice(), T = 0.2, pt;
  for (let j = 0; j < 8; j++) {
    pt = passType(len(p1[0] - p0[0], p1[1] - p0[1]));
    T = pt.rel + len(p1[0] - p0[0], p1[1] - p0[1]) / pt.v;
    p1 = ahead(T);
    // L-FORWARD-01 (Pete, 14 Dec 2026: a pass that travels forward over the ground is forward, whatever the
    // passer's speed): the ball may not land nearer the try line than where it left his hands (fwd_tol_m).
    if (clampFwd) p1[1] = Math.max(p1[1], p0[1] - (FWD.fwd_tol_m ?? 0.5));
    p1[0] = clamp(p1[0], 0.5, 49.5);
  }
  return { from: passer.id, to: receiver.id, t0: now, p0, p1, T, type: pt.type, rel: pt.rel, vp };
}

/** Ball position in flight (released after `rel`, then straight to p1). */
export function flightPos(f, t) {
  const u = clamp((t - f.t0 - f.rel) / Math.max(0.01, f.T - f.rel), 0, 1);
  return [f.p0[0] + (f.p1[0] - f.p0[0]) * u, f.p0[1] + (f.p1[1] - f.p0[1]) * u];
}

// A defender within 0.5 m of the ball in flight catches it (the 70% case, treated as
// certain for now); within his hand reach (1 m) it is logged as a risk.
export const INTERCEPT = { catchDist: 0.5, riskDist: IC.hand_reach_m, react: IC.react_s ?? PHY.react };
