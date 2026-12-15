// The sub box moves on the engine (Pete, 15 Dec 2026). Box out: after defending a set on our own line we drive out
// and sub the middle pod (L-SUB-01) as we go. Each role follows the line of the first model's drawn version, with the
// passes and pick-ups at the scripted moments, while the defence plays for real; the script's clock is re-set at each
// real touch so the next phase starts from where the touch actually happened. Box in: the fresh players come on and
// attack (Slip and sweep, Step inside). After the script, open play.
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';
import { openPlay } from './moves.js';
import SUB from './subdata.js';

export const SUBPLAYS = Object.fromEntries(SUB.map(p => [p.id, p]));
const at = (pts, t) => { // a role's waypoint at script time t
  if (!pts || !pts.length) return null;
  let a = pts[0]; if (t <= a[0]) return a[1] == null ? null : [a[1], a[2]];
  for (let i = 1; i < pts.length; i++) { const b = pts[i]; if (t <= b[0]) { if (a[1] == null) return [b[1], b[2]]; const u = (t - a[0]) / ((b[0] - a[0]) || 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } a = b; }
  return a[1] == null ? null : [a[1], a[2]];
};
const P2 = (W, q) => W.P[q];
const toward = (me, x, y, k = 3) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1, sp = Math.min(PHY.vmax, d * k); return { vx: dx / d * sp, vy: dy / d * sp }; };
const runAt = (me, x, y, sp = PHY.vmax) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * sp, vy: dy / d * sp }; };

/** Box out: a brain for every role, following the drawn version. */
export function subOut(id0) {
  const P = SUBPLAYS[id0];
  return function sub(W, me) {
    const S = W._sb || (W._sb = { off: 0, bi: 0, tk: 0, subbed: {}, setT: {} });
    // The script clock: re-set at each real touch to the scripted time of that touch.
    if (W.touches > S.tk) {
      S.tk = W.touches; const ts = P.touches[W.touches - 1];
      if (ts) { S.off = W.t - ts.t; while (S.bi < P.ball.length && P.ball[S.bi].t < ts.t) S.bi++; } // passes before the touch are gone
    }
    const st = W.t - S.off, id = me.id, done = st > P.dur || W.touches > P.touches.length;
    if (done) return openPlay(W, me);
    if (me.mem.subOnAt != null) S.subbed[id] = true;
    const c = W.carrier(), ev = P.ball;
    // the next pass in the script
    while (S.bi < ev.length && ev[S.bi].k !== 'pass') S.bi++;
    const nx = ev[S.bi];
    // At a ruck: the scripted half goes to the ball, the dumper stays at the mark.
    if (W.ball.state === 'ground' && W.ruck) {
      if (!W.ruck.half) { const ts = P.touches[W.touches - 1], pk = ev.find(e => e.k === 'pick' && e.t >= (ts ? ts.t : st - 0.6)); let h = pk ? pk.who : 'LW';
        // off the script (the touch came early, or on someone else): the closest man not dumping goes to half
        const m = W.ruck.mark, dd = q => len(W.P[q].p[0] - m[0], W.P[q].p[1] - m[1]);
        if (h === W.ruck.dumper || dd(h) > 5) h = W.A.filter(q => q !== W.ruck.dumper && !W.P[q].mem.subOff && !W.P[q].mem.entering).sort((a, b) => dd(a) - dd(b))[0] || h;
        W.ruck.half = h; }
      if (id === W.ruck.half) return toward(me, W.ball.pos[0], W.ball.pos[1] + 0.3, 6);
      if (id === W.ruck.dumper) return { vx: 0, vy: 0 };
    }
    if (c && c.id === id) {
      // his pass, when it is due (or a defender is on him), and legal
      if (nx && nx.from === id) {
        const r = W.P[nx.to], due = st >= nx.t - 0.05 || W.D.some(q => { const d = W.P[q]; return d.onside && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) < 2.6; });
        if (due && r && r.p[1] >= me.p[1] - 0.3 && !r.mem.subOff) { S.bi++; return { vx: me.v[0], vy: me.v[1], pass: r.id }; }
        const danger = W.D.some(q => { const d = W.P[q]; return d.onside && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) < 2.4; });
        if (W.half === id && !danger && W.t - (W.ruck && W.ruck.pickedAt || 0) < 0.4) return { vx: 0, vy: 0 };
      }
      // the half never holds on: if the scripted man isn't there, to the nearest legal team-mate (L-HALF-01)
      if (W.half === id) { const o = W.A.map(q => P2(W, q)).filter(q => q.id !== id && !q.mem.subOff && !q.mem.entering && q.p[1] >= me.p[1] + 0.3).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0]; if (o) { if (nx && nx.from === id) S.bi++; return { vx: 0, vy: 0, pass: o.id }; } }
      if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
      const g = at(P.att[id], st + 0.6);
      return g ? runAt(me, clamp(g[0], 1, 49), Math.min(g[1], me.p[1] - 0.5)) : { vx: 0, vy: -PHY.vmax };
    }
    // Everyone else follows his line; into the box means sub off (once per role: the new man comes on in his place).
    const g0 = at(P.att[id], st + 0.35);
    // the man the next pass is for stays behind the ball, whatever his line says (he was ahead when it came early)
    // and nobody gets ahead of the ball while it is down or with the half (he can't take a pass from there)
    const by = W.ball.state === 'ground' ? W.ball.pos[1] : (c && W.half === c.id) ? c.p[1] : null;
    let g = g0 && c && nx && nx.to === id && nx.from === c.id ? [g0[0], Math.max(g0[1], c.p[1] + 1.2)] : g0;
    if (g && by != null && g[0] >= 0) g = [g[0], Math.max(g[1], by + 1)];
    if (!g) { const s0 = (P.set || {})[id]; return s0 ? toward(me, s0[0], s0[1]) : { vx: 0, vy: 0 }; }
    if (g[0] < 0 && !S.subbed[id] && W.bench) { W.subOff(id); return { vx: -PHY.vmax, vy: 0 }; }
    return toward(me, Math.max(g[0], S.subbed[id] ? 1 : g[0]), g[1], 3);
  };
}

/** Box in (touch 4 onwards, the fresh men coming on): Slip and sweep, or Step inside. */
export function subIn(step) {
  return function subin(W, me) {
    const id = me.id, P = W.P, c = W.carrier(), S = W._si || (W._si = { phase: 0 });
    if (W.touches > 3 + 1 || S.open) return openPlay(W, me);
    const half = P.LW, dLM = P.dLM, dLL = P.dLL, dRM = P.dRM;
    // The ball is down at the mark with LW as half until the right middle is on and coming round.
    if (W.ball.state === 'ground' && W.ruck) {
      if (!W.ruck.half) W.ruck.half = S.phase === 0 ? 'LW' : 'LM';
      if (id === W.ruck.half) {
        // the half waits beside the ball until the right middle is coming round on his arc, then picks and feeds him
        if (S.phase === 0 && id === 'LW') { const rm = P.RM, ready = rm.p[0] > W.ball.pos[0] - 2.5 && rm.v[0] > 2 && rm.p[1] > W.ball.pos[1] + 0.5 && !rm.mem.entering; if (!ready) return toward(me, W.ball.pos[0] - 1.2, W.ball.pos[1] + 0.8, 3); }
        return toward(me, W.ball.pos[0], W.ball.pos[1] + 0.3, 6);
      }
      if (id === W.ruck.dumper) return { vx: 0, vy: 0 };
      if (S.phase === 1 && step && id === 'RL') return runAt(me, Math.min(48, (W.ball.pos[0]) + 14), W.ball.pos[1] + 2.5, PHY.vmax); // sweeping wide outside
      if (S.phase === 1 && !step) { S.open = true; return openPlay(W, me); } // the scoop: arrows from here
    }
    if (W.touches > 3 && S.phase === 0) S.phase = 1;
    if (S.phase === 1) {
      if (step && c && c.id === 'LM' && W.half === 'LM' && P.RL.p[1] >= me.p[1] - 0.3) return { vx: 0, vy: 0, pass: 'RL' };
      if (step && c && c.id === 'RL') { if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true }; const w = P.dRW; if (P.RW && w && len(w.p[0] - me.p[0], w.p[1] - me.p[1]) < 2.5 && P.RW.p[1] >= me.p[1] + 0.3) return { vx: me.v[0], vy: me.v[1], pass: 'RW' }; return runAt(me, Math.min(46, me.p[0] + 2), me.p[1] - 8); } // 2 on 1 with our winger
      if (c && c.id === 'RW') { if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true }; return runAt(me, 46, me.p[1] - 8); }
      S.open = true; return openPlay(W, me);
    }
    // Phase 0: the fresh men come on. The right link first, sprinting to his spot; the right middle round the back of
    // the half on a backdoor arc to take it at pace; the left middle close behind him (the scoop, or the next half).
    const hx = W.ball.state === 'ground' ? W.ball.pos[0] : half.p[0], hy = W.ball.state === 'ground' ? W.ball.pos[1] : half.p[1];
    if (id === 'RL') return toward(me, step ? 40 : 37, hy + 2, 4);
    if (id === 'RW') return toward(me, 45, hy + 1.5, 2);
    if (id === 'LL') return toward(me, 13, hy + 3, 3);
    if (id === 'LW') {
      if (c && c.id === 'LW') { const rm = P.RM; if (rm.p[1] >= hy + 0.3) return { vx: 0, vy: 0, pass: 'RM' }; const o = ['LM', 'LL', 'RL'].map(k => P[k]).find(q => q.p[1] >= hy + 0.3 && !q.mem.entering); return o ? { vx: 0, vy: 0, pass: o.id } : { vx: 0, vy: 0 }; }
      return toward(me, hx - 3, hy - 0.5, 2);
    }
    if (id === 'RM') {
      if (c && c.id === 'RM') {
        if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
        if (!step) return runAt(me, (dLL.p[0] + dLM.p[0]) / 2, Math.min(dLL.p[1], dLM.p[1]) - 1); // the 32 short: between their middle and link
        // Step inside: drag across as far as he can, then back in hard on the inside of their right middle (the 33).
        if (!me.mem.stepIn && (me.p[0] > dRM.p[0] - 1 || me.p[0] > 30)) me.mem.stepIn = true;
        return me.mem.stepIn ? runAt(me, dRM.p[0] - 1, dRM.p[1] - 1) : runAt(me, Math.min(34, dRM.p[0]), me.p[1] - 1.5);
      }
      // the backdoor arc round behind the half: deep first, then across and up onto the ball at pace
      return me.p[0] < hx - 0.5 ? toward(me, hx - 0.5, hy + 3, 4) : runAt(me, hx + 3, hy + 1, PHY.vmax);
    }
    if (id === 'LM') { const rm = P.RM; return toward(me, rm.p[0] - 1.5, rm.p[1] + 2, 3); }
    return { vx: 0, vy: 0 };
  };
}
