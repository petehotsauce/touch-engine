// Player physics (level 0). Every number comes from the rule files via rules.json.
// Coordinates: x 0-50 m from the left touchline; y metres from the try line the
// attack is running at (attack runs towards y = 0; defenders face +y).
import R from './rules.json' with { type: 'json' };

const S = id => R[id].settings;
const deg = d => (d * Math.PI) / 180;

export const PHY = {
  vmax: S('E-PHYS-01').top_speed_ms,              // E-PHYS-01
  a0: S('E-PHYS-01').max_accel_ms2,
  back: S('E-DIR-01').backward_factor,             // E-DIR-01
  side: S('E-DIR-01').sideways_factor,
  hipRate: deg(S('E-HIPS-01').hip_turn_deg_s),     // E-HIPS-01
  grip: S('E-HIPS-01').lateral_grip_ms2,
  cut: S('E-HIPS-01').plant_cut_speed_factor,
  fix: deg(S('E-FIX-01').fix_hip_angle_deg),       // E-FIX-01
  reach: S('E-REACH-02').reach_m,                  // E-REACH-02
  reachArc: deg(S('E-REACH-02').reach_arc_deg),
  react: S('E-REACT-01').react_s,                  // E-REACT-01
};

export const len = (x, y) => Math.hypot(x, y);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** Share of top speed available running in direction (ux, uy) with hips at angle `hip` (E-DIR-01). */
export function dirFactor(hip, ux, uy) {
  const c = Math.cos(hip) * ux + Math.sin(hip) * uy;
  return c >= 0 ? PHY.side + (1 - PHY.side) * c : PHY.side + (PHY.back - PHY.side) * -c;
}

/**
 * Move one player for one time step.
 * want: { vx, vy } desired velocity; face: angle he wants his hips at if he does
 * not need to turn and run (e.g. towards the ball); cap: optional speed cap;
 * cut: true on the step a carrier plants a foot (side step, E-HIPS-01).
 */
export function steer(pl, want, dt) {
  const ws = len(want.vx, want.vy);
  const ux = ws > 1e-6 ? want.vx / ws : 0, uy = ws > 1e-6 ? want.vy / ws : 0;
  // Hips: keep facing `face` while that direction allows the speed he wants;
  // otherwise turn and run. Turning takes time (E-HIPS-01).
  let hipTarget = want.face ?? (ws > 0.5 ? Math.atan2(uy, ux) : pl.hip);
  if (ws > 0.5 && want.face != null && ws > PHY.vmax * dirFactor(want.face, ux, uy) + 0.3) hipTarget = Math.atan2(uy, ux);
  const d = angTo(pl.hip, hipTarget), m = PHY.hipRate * dt;
  pl.hip += clamp(d, -m, m);
  // Speed allowed in that direction with the hips where they are now (E-DIR-01).
  const cap = Math.min(want.cap ?? PHY.vmax, PHY.vmax * (ws > 1e-6 ? dirFactor(pl.hip, ux, uy) : 1));
  const s = Math.min(ws, cap);
  let tx = ux * s, ty = uy * s;
  if (want.cut && !pl.cutUntil) { pl.v[0] *= PHY.cut; pl.v[1] *= PHY.cut; pl.cutUntil = pl.t + 0.35; }
  // Acceleration falls as speed rises (E-PHYS-01); braking and a planted cut get full grip.
  // Split the change of velocity into along his run (speeding up: falls with speed; braking: full)
  // and across it (turning: limited by grip), as E-PHYS-01 and E-HIPS-01 say.
  const sp = len(pl.v[0], pl.v[1]);
  const cutting = pl.cutUntil && pl.t < pl.cutUntil;
  const ax = tx - pl.v[0], ay = ty - pl.v[1];
  if (sp < 0.5 || cutting) {
    const lim = (cutting ? PHY.a0 + PHY.grip : PHY.a0) * dt, a = len(ax, ay), f = a > lim ? lim / a : 1;
    pl.v[0] += ax * f; pl.v[1] += ay * f;
  } else {
    const ux2 = pl.v[0] / sp, uy2 = pl.v[1] / sp;
    let along = ax * ux2 + ay * uy2, across = -ax * uy2 + ay * ux2;
    const accLim = (along > 0 ? Math.max(0.8, PHY.a0 * (1 - sp / PHY.vmax)) : PHY.a0) * dt, latLim = Math.max(PHY.grip, PHY.a0) * dt;
    along = clamp(along, -accLim, accLim); across = clamp(across, -latLim, latLim);
    pl.v[0] += along * ux2 - across * uy2; pl.v[1] += along * uy2 + across * ux2;
  }
  pl.p[0] += pl.v[0] * dt; pl.p[1] += pl.v[1] * dt;
  pl.t += dt;
  if (pl.cutUntil && pl.t >= pl.cutUntil) pl.cutUntil = 0;
  if (!want.face && len(pl.v[0], pl.v[1]) > 1 && pl.team === 'A') pl.hip = Math.atan2(pl.v[1], pl.v[0]);
}

/** Is `other` in front of or beside `pl`'s hips (within the reach arc)? */
export function inFront(pl, x, y) {
  const dx = x - pl.p[0], dy = y - pl.p[1], d = len(dx, dy);
  if (d < 1e-6) return true;
  return Math.cos(pl.hip) * dx / d + Math.sin(pl.hip) * dy / d >= Math.cos(PHY.reachArc / 2) - 1e-9;
}

/** Can defender `d` touch carrier `c` now? Within reach and in front or beside (E-REACH-02). */
export const canTouch = (d, c) => len(c.p[0] - d.p[0], c.p[1] - d.p[1]) <= PHY.reach && inFront(d, c.p[0], c.p[1]);

/** Fixed: hips turned 90 degrees or more away from facing up the pitch (E-FIX-01). Defenders face +y. */
export const isFixed = d => Math.abs(angTo(Math.PI / 2, d.hip)) >= PHY.fix;
