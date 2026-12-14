// Basic attacking behaviours used until the level 2-4 blocks exist: run the line,
// support, the 3 on 2 read (C-ATT-3V2-01), and playing the ball at a ruck.
import R from '../rules.json' with { type: 'json' };
import { PHY, len } from '../physics.js';

const R3 = R['C-ATT-3V2-01'].settings;

/** The man with the ball: run at the line in his lane; pass to the open man when a defender bites. */
export function carrierRead(W, me) {
  const near = W.D.map(id => W.P[id]).filter(d => d.onside).map(d => ({ d, dist: len(d.p[0] - me.p[0], d.p[1] - me.p[1]) })).sort((a, b) => a.dist - b.dist);
  const bite = near.find(({ d, dist }) => dist < R3.bite_m || (dist < R3.step_in_m && ((d.v[0] - me.v[0]) * (me.p[0] - d.p[0]) + (d.v[1] - me.v[1]) * (me.p[1] - d.p[1])) / (dist || 1) > R3.step_in_speed_ms));
  if (bite) {
    const open = W.A.map(id => W.P[id]).filter(a => a !== me && a.p[1] >= me.p[1] - 0.2 && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < R3.receiver_max_m)
      .filter(a => W.D.every(id => id === bite.d.id || len(W.P[id].p[0] - a.p[0], W.P[id].p[1] - a.p[1]) > R3.open_m))
      .filter(a => W.D.every(id => { const d = W.P[id]; const ax = a.p[0] - me.p[0], ay = a.p[1] - me.p[1], L2 = ax * ax + ay * ay || 1, u = Math.max(0, Math.min(1, ((d.p[0] - me.p[0]) * ax + (d.p[1] - me.p[1]) * ay) / L2)); return id === bite.d.id && u < 0.45 || len(me.p[0] + ax * u - d.p[0], me.p[1] + ay * u - d.p[1]) > 1.5; }))
      .sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
    if (open) { W.log('draw', { who: me.id, by: bite.d.id, to: open.id }); return { vx: 0, vy: -PHY.vmax, pass: open.id }; }
  }
  return { vx: ((me.lane ?? me.p[0]) - me.p[0]) * 1.5, vy: -PHY.vmax };
}

/** Support runner: hold his lane, a couple of metres behind the ball, at the ball's pace. */
export function support(W, me) {
  const c = W.carrier(), by = c ? c.p[1] : W.ball.state === 'ground' ? W.ball.pos[1] : me.p[1];
  const ty = by + (me.depth ?? 2);
  return { vx: ((me.lane ?? me.p[0]) - me.p[0]) * 1.5, vy: Math.max(-PHY.vmax, (ty - me.p[1]) * 2) };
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
    if (me.id === W.ruck.half) { const dx = W.ball.pos[0] - me.p[0], dy = W.ball.pos[1] + 0.3 - me.p[1], d = len(dx, dy) || 1; const s = Math.min(PHY.vmax, d * 3); return { vx: dx / d * s, vy: dy / d * s }; }
  }
  return support(W, me);
}
