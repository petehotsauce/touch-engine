// Passing, catching and interceptions (E-PASS-02, E-PASS-03, E-INTERCEPT-01).
import R from './rules.json' with { type: 'json' };
import { len, clamp, PHY } from './physics.js';

const CP = (R['C-ATT-CATCHPASS-01'] && R['C-ATT-CATCHPASS-01'].settings) || {}, P2 = R['E-PASS-02'].settings, IC = R['E-INTERCEPT-01'].settings, FWD = (R['L-FORWARD-01'] && R['L-FORWARD-01'].settings) || {};

/** Pass type, ball speed and release time for a pass of `d` metres (E-PASS-02). */
export function passType(d, opts = {}) {
  let pt = passType0(d);
  // A floated pop (Pete, 15 Dec 2026): the half floats it a little longer, so the runner takes it later and the half
  // has time to get round behind him.
  if (opts.float) pt = { ...pt, v: pt.v * (P2.float_k ?? 0.6), float: true };
  if (!opts.catchPass) return pt;
  // C-ATT-CATCHPASS-01: a catch-pass is quick short and medium, slower long.
  const [e0, e1, e2] = CP.extra_s ?? [0, 0.05, 0.25];
  if (d <= (CP.short_m ?? 5)) return { ...pt, rel: pt.rel + e0, catchPass: true };
  if (d <= (CP.medium_m ?? 10)) return { ...pt, rel: pt.rel + e1, catchPass: true };
  return { ...pt, rel: pt.rel + e2, v: pt.v * (CP.long_speed_factor ?? 0.85), catchPass: true };
}
function passType0(d) {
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
export function leadPass(passer, receiver, ahead, now, clampFwd = true, opts = {}) {
  const p0 = passer.p.slice(), vp = passer.v.slice();
  let p1 = receiver.p.slice(), T = 0.2, pt;
  for (let j = 0; j < 8; j++) {
    pt = passType(len(p1[0] - p0[0], p1[1] - p0[1]), opts);
    T = pt.rel + len(p1[0] - p0[0], p1[1] - p0[1]) / pt.v;
    p1 = ahead(T);
    // L-FORWARD-01 (Pete, 14 Dec 2026: a pass that travels forward over the ground is forward, whatever the
    // passer's speed): the ball may not land nearer the try line than where it left his hands (fwd_tol_m).
    if (clampFwd) p1[1] = Math.max(p1[1], p0[1] - (FWD.fwd_tol_m ?? 0.5));
    p1[0] = clamp(p1[0], 0.5, 49.5);
  }
  return { from: passer.id, to: receiver.id, t0: now, p0, p1, T, type: pt.type, rel: pt.rel, vp, ...(pt.catchPass ? { catchPass: true } : {}) };
}

/** Ball position in flight (released after `rel`, then straight to p1). */
export function flightPos(f, t) {
  const u = clamp((t - f.t0 - f.rel) / Math.max(0.01, f.T - f.rel), 0, 1);
  return [f.p0[0] + (f.p1[0] - f.p0[0]) * u, f.p0[1] + (f.p1[1] - f.p0[1]) * u];
}

// A defender within 0.5 m of the ball in flight catches it (the 70% case, treated as
// certain for now); within his hand reach (1 m) it is logged as a risk.
export const INTERCEPT = { catchDist: 0.5, riskDist: IC.hand_reach_m, react: IC.react_s ?? PHY.react };
