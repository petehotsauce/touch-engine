// Level 1: a set defence (C-DEF-MARK-01) with the general reads every system shares:
// mark your man, bite when the carrier is yours, step in when your neighbour is
// beaten, hesitate when it is in doubt (C-ATT-FIX-01), start retiring once a touch
// is imminent (C-DEF-RETIRE-01), and retire to the onside line (L-ONSIDE-01).
// Individual systems (wave, pistons, ...) will be built on top of this.
import { PHY, len, dirFactor, inFront, clamp } from '../physics.js';

// Values from the research notes (research/defence-sources.md): Touch Screen only (Pete, 14 Dec 2026).
export const SET = {
  // Post-touch: stand in the gap on the inside of your man, a step off the line (Pre & Post Touch; Channel Defence).
  gap: 0.5,         // share of the way from your man to the next attacker inside him (0.5 = middle of the gap)
  off: { M: 1.0, L: 2.5, W: 3.5 }, // metres in front of the onside line once set (Origin ~1 m; link 2-4 m; winger halfway to the 7)
  hold: true,       // line defence: hold and react (show the gap, reach late); false = press: come up to meet
  lineSpeed: 3.0,   // press only: how fast the line comes up once the ball is played (m/s)
  meet: 1.5,        // press only: stop coming up about this far in front of your man
  blade: 45,        // degrees: open-side defenders turn their hips outwards, towards the pass that is left (Body Positioning)
  corner: 30,       // degrees off straight back that the toucher pulls towards the short-side corner (a sharp corner, so he can recover)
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

/** Roles across the line: wingers outside, links next, middles inside (6 a side: W L M M L W). */
function roles(W) {
  if (W._roles && W._roles.n === W.D.length) return W._roles.r;
  const ds = W.D.map(id => W.P[id]).sort((a, b) => a.p[0] - b.p[0]), n = ds.length, r = {};
  ds.forEach((d, i) => { const e = Math.min(i, n - 1 - i); r[d.id] = n >= 6 ? (e === 0 ? 'W' : e === 1 ? 'L' : 'M') : n >= 4 ? (e === 0 ? 'L' : 'M') : 'M'; });
  W._roles = { n, r };
  return r;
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
    // Offside: get back to the line first, facing the ball (L-ONSIDE-01). The toucher pulls his
    // corner: back on an angle towards the short side (the side with fewer team-mates), hips to it,
    // one eye on the ball; if the ball goes the other way he flips (Pulling a Corner; Skateboard).
    if (!me.onside) {
      if (W.ruck && W.ruck.toucher === me.id) {
        const left = W.D.filter(id => id !== me.id && W.P[id].p[0] < me.p[0]).length, right = W.D.length - 1 - left;
        const sd = left < right ? -1 : left > right ? 1 : Math.sign(25 - me.p[0]) || 1;
        const away = W.ball.state === 'hold' && Math.sign(bp[0] - me.p[0]) === -sd && Math.abs(bp[0] - me.p[0]) > 2;
        const a = (away ? 0 : C.corner) * Math.PI / 180, dy = Math.max(0.5, me.p[1] - (W.onY - 0.3));
        const w = to(me.p[0] + sd * Math.tan(a) * dy, W.onY - 0.3);
        return { ...w, face: away ? face : Math.atan2(-1, sd * Math.tan(a)) + Math.PI };
      }
      return to(me.p[0], W.onY - 0.3);
    }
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
    // Mark your man (C-DEF-MARK-01), standing in the gap on his inside, a step off the line.
    const man = W.P[marks(W)[me.id]];
    if (!man) return { vx: 0, vy: 0, face };
    const sb = Math.sign(bp[0] - man.p[0]);
    const inner = W.A.map(id => W.P[id]).filter(a => a !== man && Math.sign(a.p[0] - man.p[0]) === sb && Math.abs(a.p[0] - man.p[0]) < 15).sort((a, b) => Math.abs(a.p[0] - man.p[0]) - Math.abs(b.p[0] - man.p[0]))[0];
    const x = inner && W.ball.who !== man.id ? man.p[0] + (inner.p[0] - man.p[0]) * C.gap : man.p[0] + sb * 0.5;
    const role = roles(W)[me.id], off = C.off[role] ?? 1;
    // Hips: turned out towards the pass that is left (blading), still able to reach in (E-REACH-02 is 180 degrees).
    const out = Math.sign(me.p[0] - bp[0]) || 1, bladed = Math.PI / 2 + out * -(C.blade * Math.PI / 180) * (role === 'M' ? 0.5 : 1);
    if (W.ball.state === 'ground') return { ...to(x, W.onY), face };
    if (C.hold) { const y = Math.min(W.onY + off, Math.max(W.onY, man.p[1] - C.meet)); return { ...to(x, y, PHY.vmax), face: bladed }; }
    return to(x, clamp(man.p[1] - C.meet, 0, Math.max(me.p[1], man.p[1] - C.meet)), C.lineSpeed);
  };
}

