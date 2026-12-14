// Basic attacking behaviours used until the level 2-4 blocks exist: run the line,
// support, the 3 on 2 read (C-ATT-3V2-01), and playing the ball at a ruck.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';

const R3 = R['C-ATT-3V2-01'].settings;
const DV = R['E-DIVE-01'].settings;
const ARROWS = R['B-ARROWS-01'].settings;
const DUMP = (R['C-DUMP-02'] && R['C-DUMP-02'].settings) || {};

/** E-DIVE-01: would a dive now ground the ball on or over the line? And is there a defender close enough to make it worth it? */
export function shouldDive(W, me) {
  if (W.half === me.id || me.p[1] > DV.decide_m) return false;
  const vy = -me.v[1], reachY = vy * DV.keep_speed * DV.flight_s + DV.ball_ahead_m;
  if (me.p[1] > reachY) return false;
  return W.D.some(id => { const d = W.P[id]; return d.onside && Math.hypot(d.p[0] - me.p[0], d.p[1] - me.p[1]) < 3.5; });
}

/** The man with the ball: run at the line in his lane; pass to the open man when a defender bites. */
export function carrierRead(W, me) {
  if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
  const near = W.D.map(id => W.P[id]).filter(d => d.onside).map(d => ({ d, dist: len(d.p[0] - me.p[0], d.p[1] - me.p[1]) })).sort((a, b) => a.dist - b.dist);
  const bite = near.find(({ d, dist }) => d.p[1] < me.p[1] - 0.3 && dist < R3.bite_m || d.p[1] < me.p[1] - 0.3 && (dist < R3.step_in_m && ((d.v[0] - me.v[0]) * (me.p[0] - d.p[0]) + (d.v[1] - me.v[1]) * (me.p[1] - d.p[1])) / (dist || 1) > R3.step_in_speed_ms));
  if (bite) {
    const open = W.A.map(id => W.P[id]).filter(a => a !== me && a.p[1] >= me.p[1] - 0.2 && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < R3.receiver_max_m)
      .filter(a => W.D.every(id => id === bite.d.id || len(W.P[id].p[0] - a.p[0], W.P[id].p[1] - a.p[1]) > R3.open_m))
      .filter(a => W.D.every(id => { const d = W.P[id]; const ax = a.p[0] - me.p[0], ay = a.p[1] - me.p[1], L2 = ax * ax + ay * ay || 1, u = Math.max(0, Math.min(1, ((d.p[0] - me.p[0]) * ax + (d.p[1] - me.p[1]) * ay) / L2)); return id === bite.d.id && u < 0.45 || len(me.p[0] + ax * u - d.p[0], me.p[1] + ay * u - d.p[1]) > 1.5; }))
      .map(a => ({ a, room: Math.min(99, ...W.D.filter(id => id !== bite.d.id).map(id => len(W.P[id].p[0] - a.p[0], W.P[id].p[1] - a.p[1]))) }))
      .sort((x, y) => y.room - x.room)[0]?.a; // the most open man: furthest from every defender except the one who bit
    if (open) { W.log('draw', { who: me.id, by: bite.d.id, to: open.id }); return { vx: 0, vy: -PHY.vmax, pass: open.id }; }
  }
  return { vx: ((me.lane ?? me.p[0]) - me.p[0]) * 1.5, vy: -PHY.vmax };
}

/** Support runner: hold his lane, a couple of metres behind the ball, at the ball's pace. */
export function support(W, me) {
  // The man the pass is going to attacks it at full speed (C-ATT-3V2-01: hold depth, then hit the pass running).
  if (W.ball.state === 'air' && W.ball.flight.to === me.id) return { vx: ((me.lane ?? me.p[0]) - me.p[0]) * 1.0, vy: -PHY.vmax };
  const c = W.carrier(), by = c ? c.p[1] : W.ball.state === 'ground' ? W.ball.pos[1] : W.ball.state === 'air' ? W.ball.flight.p1[1] : me.p[1];
  const ty = by + (me.depth ?? 2), cv = c ? Math.min(0, c.v[1]) : 0; // keep pace with the ball, a little behind it
  return { vx: ((me.lane ?? me.p[0]) - me.p[0]) * 1.5, vy: clamp(cv + (ty - me.p[1]) * 1.5, -PHY.vmax, PHY.vmax * 0.5) };
}

/** Default attacking brain: carrier reads, others support; at a ruck the nearest man is half and plays it immediately. */
export function basicAttack(W, me) {
  if (W.ball.state === 'hold' && W.ball.who === me.id) {
    if (W.half === me.id) {
      // C-HALF-01: play the ball immediately, to the nearest runner who is behind the ball.
      const r = W.A.map(id => W.P[id]).filter(a => a !== me && a.id !== W.ruck?.dumper && a.p[1] >= me.p[1] - 0.2).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
      if (r) return { vx: 0, vy: 0, pass: r.id };
    }
    return carrierRead(W, me);
  }
  if (W.ball.state === 'ground' && W.ruck) {
    if (me.id === W.ruck.dumper) return { vx: 0, vy: 0 }; // rolls the ball (to become: keeps his momentum, C-DUMP-02)
    if (!W.ruck.half) W.ruck.half = W.A.filter(id => id !== W.ruck.dumper).sort((a, b) => len(W.P[a].p[0] - W.ball.pos[0], W.P[a].p[1] - W.ball.pos[1]) - len(W.P[b].p[0] - W.ball.pos[0], W.P[b].p[1] - W.ball.pos[1]))[0];
    if (me.id === W.ruck.half) { const dx = W.ball.pos[0] - me.p[0], dy = W.ball.pos[1] + 0.3 - me.p[1], d = len(dx, dy) || 1; const s = Math.min(PHY.vmax, Math.sqrt(2 * PHY.a0 * 0.6 * d)); return { vx: dx / d * s, vy: dy / d * s }; } // arrives under control, not past the ball
  }
  return support(W, me);
}

/**
 * Arrows drive (level 2 stand-in, from the playbook's FAST RUCK and TIMED STRIKE rules):
 * the next half runs on the carrier's heels so he is over the ball as it is rolled; the next
 * runner holds a strike-run behind the ball, a couple of metres to the side, and hits the
 * pass at pace; the carrier runs straight at the line (diving if it is on). Roles rotate
 * dumper -> half -> runner (three-man drive).
 */
/** Seconds to cover d metres from speed v0 with the E-PHYS-01 acceleration curve (straight run). */
function runTime(d, v0 = 0) {
  let x = 0, v = v0, t = 0; const dt = 0.02;
  while (x < d && t < 3) { v += PHY.a0 * (1 - v / PHY.vmax) * dt; x += v * dt; t += dt; }
  return t;
}

export function driveAttack(W, me) {
  const c = W.carrier();
  if (c && c.id === me.id && W.half !== me.id) {
    if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
    return { vx: 0, vy: -PHY.vmax }; // arrows: straight up from where he took it
  }
  // Plan the next ruck once per carry. Three-man rotation (Pete, 14 Dec 2026): each player dumps, then
  // is half, then runs. So the man who just dumped is the next half (he comes forward behind the
  // carrier), and the half who just passed wraps round the new carrier to be the runner outside him.
  // The first carry takes the nearest two.
  const key = (W.ruck ? W.ruck.n : 0) + ':' + (c ? c.id : '');
  if (c && W.half !== c.id && (!W._drive || W._drive.key !== key)) {
    const near = W.A.filter(id => id !== c.id).sort((a, b) => len(W.P[a].p[0] - c.p[0], W.P[a].p[1] - c.p[1]) - len(W.P[b].p[0] - c.p[0], W.P[b].p[1] - c.p[1]));
    const P0 = W._drive, rot = P0 && W.ruck && W.ruck.dumper !== c.id && P0.half && P0.half !== c.id;
    const half = rot ? W.ruck.dumper : near[0], runner = rot ? P0.half : near.find(id => id !== half);
    let side = rot ? P0.side : Math.sign(W.P[runner].p[0] - c.p[0]) || 1;
    if ((side > 0 && c.p[0] > 50 - (ARROWS.edge_m ?? 10)) || (side < 0 && c.p[0] < (ARROWS.edge_m ?? 10))) side = -side; // room to go round: turn back near the touchline
    W._drive = { key, half, runner, side };
  }
  const D = W._drive;
  if (D && c && W.half !== c.id) {
    if (me.id === D.half) return { vx: (c.p[0] - me.p[0]) * 2 + c.v[0], vy: clamp((c.p[1] + 1.5 - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + c.v[1] * 0.9 }; // on his heels, 1.5 m behind
    if (me.id === D.runner) { const tx = c.p[0] + D.side * 2.5, ty = c.p[1] + (W.strikeDepth ?? ARROWS.strike_depth_m); return { vx: (tx - me.p[0]) * 1.5, vy: (ty - me.p[1]) * 1.5 + c.v[1] }; }
  }
  if (W.ball.state === 'ground' && W.ruck && D) {
    if (!W.ruck.half) W.ruck.half = D.half;
    // The dumper goes to the side of the toucher (Pete, 14 Dec 2026): past the defender's shoulder, away from
    // him, still moving forward a little, so he is in position to come round as the next half (C-DUMP-02).
    if (me.id === W.ruck.dumper) {
      const t = W.ruck.toucher && W.P[W.ruck.toucher], m = W.ruck.mark;
      const sd = t ? Math.sign(m[0] - t.p[0]) || D.side : D.side;
      const tx = m[0] + sd * (DUMP.side_m ?? 1.2), ty = m[1] - (DUMP.forward_m ?? 0.6);
      return { vx: clamp((tx - me.p[0]) * 4, -(DUMP.speed_ms ?? 4), DUMP.speed_ms ?? 4), vy: clamp((ty - me.p[1]) * 4, -(DUMP.speed_ms ?? 4), DUMP.speed_ms ?? 4) };
    }
    if (me.id === D.runner) {
      // Timed strike: hold at strike depth, then go so he takes the pass just behind the ball, at pace,
      // not past it (Pete, 14 Dec 2026). Pick ~ when the ball can be played and the half is over it.
      // Keep driving at the same hole: the space the toucher left (Pete, 14 Dec 2026). Fall back to the wrap side.
      const t = W.ruck.toucher && W.P[W.ruck.toucher];
      W.ruck.hole ??= t ? clamp(t.p[0], W.ball.pos[0] - (ARROWS.hole_max_m ?? 3), W.ball.pos[0] + (ARROWS.hole_max_m ?? 3)) : null;
      const h = W.P[W.ruck.half], bx = ARROWS.same_hole === false || W.ruck.hole == null ? W.ball.pos[0] + D.side * (ARROWS.runner_side_m ?? 2.5) * 0.8 : W.ruck.hole;
      const tPick = Math.max(W.ruck.rollAt, W.t + (h ? len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6 : 0));
      const catchY = W.ball.pos[1] + (ARROWS.catch_behind_m ?? 1), holdY = W.ball.pos[1] + (W.strikeDepth ?? ARROWS.strike_depth_m);
      const go = tPick + (ARROWS.flight_s ?? 0.25) - W.t <= runTime(Math.max(0, me.p[1] - catchY), len(me.v[0], me.v[1]));
      const ty = go ? catchY - 3 : holdY, vy = go ? -PHY.vmax : clamp((ty - me.p[1]) * 2, -PHY.vmax, PHY.vmax);
      return { vx: clamp((bx - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy };
    }
  }
  if (W.half === me.id && D && W.P[D.runner]) return { vx: 0, vy: 0, pass: D.runner };
  return basicAttack(W, me);
}
