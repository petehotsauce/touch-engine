// C-DEF-STRESS-01 (Pete, 15 Dec 2026): defending an overlap under stress. A defender racing out to cover an
// overlap (more attackers than defenders on his outside) is slow to come back inside and knows it; some step in
// when they think their inside man won't make it; a dummy makes a stressed defender bite and chase out harder.
import R from '../rules.json' with { type: 'json' };
import { len, PHY } from '../physics.js';

const ST = (R['C-DEF-STRESS-01'] && R['C-DEF-STRESS-01'].settings) || {};

/** Is defender d stressed: covering an overlap on his outside, running out at pace? Returns his outward side or 0. */
export function stressed(W, d) {
  const c = W.carrier && W.carrier();
  if (ST.on === false || !c || W.D.includes(c.id) || !d.onside || d.down != null || d.ddive) return 0;
  const sd = Math.sign(d.p[0] - c.p[0]) || 1;
  // A shooter in a piston facing a 3 v 2 (Pete, 15 Dec 2026, tram lines): coming up at the carrier with two attacking
  // options beside him (the wrapper and the inside man) and only one other defender up with him: he is stressed too.
  if (W._trPiston && d.v[1] > (ST.shoot_ms ?? 2) && len(d.p[0] - c.p[0], d.p[1] - c.p[1]) < (ST.shoot_near_m ?? 8)) {
    const atk = W.A.map(id => W.P[id]).filter(a => a !== c && a.p[1] >= c.p[1] - 0.5 && len(a.p[0] - c.p[0], a.p[1] - c.p[1]) < (ST.trio_m ?? 7)).length + 1;
    const up = W.D.map(id => W.P[id]).filter(q => q.onside && q.down == null && q.v[1] > (ST.shoot_ms ?? 2) && len(q.p[0] - c.p[0], q.p[1] - c.p[1]) < (ST.shoot_near_m ?? 8)).length;
    if (atk >= 3 && up <= atk - 1) return sd;
  }
  if (sd * d.v[0] < (ST.outward_ms ?? 3.5)) return 0;
  const att = W.A.map(id => W.P[id]).filter(a => a !== c && sd * (a.p[0] - d.p[0]) > -1.5 && a.p[1] < c.p[1] + 8).length;
  const def = W.D.map(id => W.P[id]).filter(q => q.onside && q.down == null && sd * (q.p[0] - d.p[0]) >= 0).length;
  return att > def - 1 && att >= def ? sd : 0; // outnumbered (or level and racing) on his outside
}

/** Adjust a defender's want for stress. Called by the world after his brain has decided. */
export function applyStress(W, d, want) {
  if (ST.on === false || !want) return want;
  const sd = stressed(W, d), c = W.carrier && W.carrier();
  if (!sd) { d.mem.stressLag = null; return want; }
  d.mem.wasStressed = W.t;
  // A dummy: a stressed defender often bites and chases out harder for bite_s, exposing his inside.
  if (W._dummy && W.t - W._dummy.t < (ST.bite_s ?? 0.5) && len(W._dummy.p[0] - d.p[0], W._dummy.p[1] - d.p[1]) < (ST.bite_m ?? 10)) {
    if (d.mem.biteKey !== W._dummy.t) { d.mem.biteKey = W._dummy.t; d.mem.bites = W.rnd() < (ST.bite_p ?? 0.7); if (d.mem.bites) W.log('stress_bite', { who: d.id }); }
    if (d.mem.bites) return { ...want, vx: sd * PHY.vmax, vy: Math.min(want.vy ?? 0, 0.5) };
  }
  // Step in: his inside man looks beaten (the carrier is nearer to him than to his inside man, and his inside man
  // is out of reach); some of the time he leaves his outside and steps in on the carrier.
  const inside = W.D.map(id => W.P[id]).filter(q => q !== d && q.onside && q.down == null && sd * (q.p[0] - d.p[0]) < 0).sort((a, b) => Math.abs(a.p[0] - d.p[0]) - Math.abs(b.p[0] - d.p[0]))[0];
  const late = !inside || (len(inside.p[0] - c.p[0], inside.p[1] - c.p[1]) > PHY.reach + (ST.late_m ?? 2) && Math.abs(c.p[0] - d.p[0]) < Math.abs(c.p[0] - inside.p[0]) + 1);
  if (late && len(c.p[0] - d.p[0], c.p[1] - d.p[1]) < (ST.step_in_range_m ?? 7)) {
    const key = c.id + ':' + (W.heldSince ?? 0).toFixed(2);
    if (d.mem.stepKey !== key) { d.mem.stepKey = key; d.mem.stepsIn = W.rnd() < (ST.step_in_p ?? 0.5); if (d.mem.stepsIn) { W.log('stress_step', { who: d.id, on: c.id }); d.mem.stressStepT = W.t; } }
    if (d.mem.stepsIn) { const dx = c.p[0] - d.p[0], dy = c.p[1] - d.p[1], L = len(dx, dy) || 1; return { ...want, vx: dx / L * PHY.vmax, vy: dy / L * PHY.vmax }; }
  }
  // Committed out: racing to cover the outside, he can't turn back inside at once (he knows it): if his brain
  // wants him back in, he keeps drifting out for lag_s first.
  if (sd * (want.vx ?? 0) < 0) {
    d.mem.stressLag = d.mem.stressLag ?? W.t;
    if (W.t - d.mem.stressLag < (ST.lag_s ?? 0.3)) return { ...want, vx: d.v[0], vy: want.vy };
  } else d.mem.stressLag = null;
  return want;
}
