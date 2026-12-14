// Level 1: a set defence (C-DEF-MARK-01) with the general reads every system shares:
// mark your man, bite when the carrier is yours, step in when your neighbour is
// beaten, hesitate when it is in doubt (C-ATT-FIX-01), start retiring once a touch
// is imminent (C-DEF-RETIRE-01), and retire to the onside line (L-ONSIDE-01).
// Individual systems (wave, pistons, ...) will be built on top of this.
import { PHY, len, dirFactor, inFront, clamp } from '../physics.js';

export const SET = {
  inside: 0.5,      // stand half a metre inside your man (towards the ball)
  lineSpeed: 3.0,   // how fast the line comes up once the ball is played (m/s)
  meet: 1.5,        // stop coming up about this far in front of your man
  doubt: 0.25,      // s: when two defenders' times to the carrier are this close, the outside one hesitates
  hesitate: 0.3,    // s: how long a hesitation lasts
  imminent: 1.6,    // m: a touch is imminent when the biting defender is this close
};

const ballPos = W => W.ball.state === 'hold' ? W.P[W.ball.who].p
  : W.ball.state === 'ground' ? W.ball.pos
  : W.ball.flight.p1;

/** Marking: defenders and attackers in order across the pitch, one to one (C-DEF-MARK-01). */
function marks(W) {
  const key = (W.ruck ? W.ruck.n : 0) + ':' + W.D.length;
  if (W._marks && W._marks.key === key) return W._marks.m;
  const ds = W.D.map(id => W.P[id]).sort((a, b) => a.p[0] - b.p[0]);
  const as = W.A.map(id => W.P[id]).sort((a, b) => a.p[0] - b.p[0]);
  const m = {};
  ds.forEach((d, i) => { const a = as[Math.round(i * (as.length - 1) / Math.max(1, ds.length - 1))]; if (a) m[d.id] = a.id; });
  W._marks = { key, m };
  return m;
}

/** Rough time for defender d to reach carrier c (s): distance at the speed his hips allow, plus a turn if c is behind him. */
function tti(d, c) {
  const dx = c.p[0] + c.v[0] * 0.3 - d.p[0], dy = c.p[1] + c.v[1] * 0.3 - d.p[1], L = len(dx, dy) || 1e-6;
  const v = PHY.vmax * dirFactor(d.hip, dx / L, dy / L);
  return Math.max(0, L - PHY.reach) / Math.max(2, v) + (inFront(d, c.p[0], c.p[1]) ? 0 : 0.5);
}

export function setDefence(opt = {}) {
  const C = { ...SET, ...opt };
  return (W, me) => {
    const bp = ballPos(W), face = Math.atan2(bp[1] - me.p[1], bp[0] - me.p[0]);
    const to = (x, y, cap) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy), s = Math.min(cap ?? PHY.vmax, d * 3); return d < 0.02 ? { vx: 0, vy: 0, face } : { vx: dx / d * s, vy: dy / d * s, face, cap }; };
    // Offside: get back to the line first, facing the ball (L-ONSIDE-01).
    if (!me.onside) return to(me.p[0], W.onY - 0.3);
    if (me.mem.hes && W.t < me.mem.hes) return { vx: 0, vy: 0, face };
    const c = W.carrier();
    if (c && W.half !== c.id) {
      // Who should go: the onside defender who can get to the carrier soonest bites.
      const on = W.D.map(id => W.P[id]).filter(d => d.onside).map(d => ({ d, t: tti(d, c) })).sort((a, b) => a.t - b.t);
      const first = on[0], second = on[1];
      const go = () => { const T = 0.25; return to(c.p[0] + c.v[0] * T, c.p[1] + c.v[1] * T); };
      if (first && first.d === me) { if (!me.mem.bit) { me.mem.bit = true; W.log('bite', { who: me.id, on: c.id }); } return go(); }
      if (second && second.d === me && len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < 7) {
        const f = first.d, beaten = !inFront(f, c.p[0], c.p[1]) || c.p[1] < f.p[1] - 0.3;
        if (beaten) { if (!me.mem.step) { me.mem.step = true; W.log('stepin', { who: me.id, for: f.id, on: c.id }); } return go(); }
        if (second.t - first.t < C.doubt && !me.mem.hesDone) { me.mem.hesDone = true; me.mem.hes = W.t + C.hesitate; W.log('hesitate', { who: me.id, on: c.id }); return { vx: 0, vy: 0, face }; }
      }
      // A touch is about to be made: everyone else may start getting back (C-DEF-RETIRE-01).
      if (first && first.d !== me && len(c.p[0] - first.d.p[0], c.p[1] - first.d.p[1]) < C.imminent && inFront(first.d, c.p[0], c.p[1]))
        return to(me.p[0], Math.min(me.p[1], c.p[1] - 7 + 1), PHY.vmax * PHY.back);
    }
    // Mark your man: inside him, on the line until the ball is played, then up to meet him.
    const man = W.P[marks(W)[me.id]];
    if (!man) return { vx: 0, vy: 0, face };
    const x = man.p[0] + Math.sign(bp[0] - man.p[0]) * C.inside;
    if (W.ball.state === 'ground') return to(x, W.onY);
    return to(x, clamp(man.p[1] - C.meet, 0, Math.max(me.p[1], man.p[1] - C.meet)), C.lineSpeed);
  };
}

