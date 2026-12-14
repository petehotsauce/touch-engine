// C-ATT-READ-01: reading defenders' actions, the core of every attacking decision (Pete, 14 Dec 2026).
// The carrier runs his play's line (its first port of call) until a defender commits: steps in on
// him, corners very hard at him, or bites in on someone else. A defender who commits leaves a man;
// the carrier passes to the attacker that leaves free (behind him, a clear lane, room from every
// defender who has not committed), in the play's order of preference. Each new carrier reads again.
import R from '../rules.json' with { type: 'json' };
import { PHY, len } from '../physics.js';
import { shouldDive } from './basic.js';

const RD = (R['C-ATT-READ-01'] && R['C-ATT-READ-01'].settings) || {};

/** How fast defender d is closing on attacker a (m/s). */
export const closing = (d, a) => { const dx = a.p[0] - d.p[0], dy = a.p[1] - d.p[1], L = len(dx, dy) || 1; return (d.v[0] * dx + d.v[1] * dy) / L; };

/** Has defender d committed, and to what? Returns a short reason or null. */
export function committed(W, d, me) {
  if (!d.onside || d.p[1] > me.p[1] + 1) return null;
  const dist = len(d.p[0] - me.p[0], d.p[1] - me.p[1]);
  if (dist < (RD.bite_m ?? 1.8)) return 'is on him';
  if (dist < (RD.step_in_m ?? 5) && Math.sign(me.p[0] - d.p[0]) * d.v[0] > (RD.step_in_speed_ms ?? 1.5)) return 'steps in';
  if (dist < (RD.hard_corner_m ?? 4) && closing(d, me) > (RD.hard_corner_ms ?? 3)) return 'comes hard';
  // Bites in on someone else: moving fast towards the ball, away from the man outside him.
  if (Math.sign(me.p[0] - d.p[0]) * d.v[0] > (RD.bite_in_speed_ms ?? 2) && dist < (RD.bite_in_m ?? 9)) return 'bites in';
  return null;
}

/** Room an attacker has from every defender not in `gone`. */
const room = (W, a, gone) => Math.min(99, ...W.D.filter(id => W.P[id].onside && !gone.has(id)).map(id => len(W.P[id].p[0] - a.p[0], W.P[id].p[1] - a.p[1])));
/** Is the lane from me to a clear of defenders not in `gone`? */
const laneClear = (W, me, a, gone) => W.D.every(id => {
  if (gone.has(id)) return true;
  const d = W.P[id], ax = a.p[0] - me.p[0], ay = a.p[1] - me.p[1], L2 = ax * ax + ay * ay || 1, u = Math.max(0, Math.min(1, ((d.p[0] - me.p[0]) * ax + (d.p[1] - me.p[1]) * ay) / L2));
  return len(me.p[0] + ax * u - d.p[0], me.p[1] + ay * u - d.p[1]) > (RD.lane_m ?? 1.5);
});

/**
 * The carrier's decision. line: (W, me) => want, his play's first port of call. options: attacker ids in the
 * play's order of preference (default: everyone). Returns a want; a pass carries `pass`.
 */
export function readAndPlay(W, me, { line, options } = {}) {
  if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
  // The trigger is a defender committing on the carrier himself; defenders biting in on others only count
  // as gone when he looks for the free man.
  const gone = new Map();
  // A defender who has already committed on the man who passed to him is beaten: he counts as gone, not as a trigger.
  const used = W._readUsed && W.t - W._readUsed.t < (RD.used_s ?? 1.5) ? W._readUsed.ids : new Set();
  for (const id of W.D) { if (used.has(id)) { gone.set(id, 'bites in'); continue; } const why = committed(W, W.P[id], me); if (why) gone.set(id, why); }
  const onMe = [...gone.values()].some(w => w !== 'bites in');
  // Close to the line with nobody square in front of him: he goes for it (dives when it is on).
  const square = W.D.some(id => { const d = W.P[id]; return d.onside && d.p[1] < me.p[1] && Math.abs(d.p[0] - me.p[0]) < (RD.square_m ?? 1.0) && me.p[1] - d.p[1] < 2.5; });
  if (me.p[1] < (RD.go_line_m ?? 5) && !square) return { vx: 0, vy: -PHY.vmax };
  if (onMe) {
    const back = me.mem.from && W.t - (me.mem.fromT ?? -9) < (RD.no_return_s ?? 1.5) ? me.mem.from : null; // not straight back to the man who just passed to him
    const g = new Set(gone.keys()), pool = (options || W.A).filter(id => id !== me.id && id !== back && W.P[id]);
    const open = pool.map(id => W.P[id]).filter(a => a.p[1] >= me.p[1] + (RD.behind_m ?? 0.3) && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < (RD.receiver_max_m ?? 20) && laneClear(W, me, a, g) && room(W, a, g) > (RD.open_m ?? 2.5));
    // The man the committed defender left: on the side he came from (the nearest committed defender), then the play's order.
    const [did, why] = [...gone.entries()].filter(e => e[1] !== 'bites in').sort((x, y) => len(W.P[x[0]].p[0] - me.p[0], W.P[x[0]].p[1] - me.p[1]) - len(W.P[y[0]].p[0] - me.p[0], W.P[y[0]].p[1] - me.p[1]))[0];
    const from = Math.sign(W.P[did].p[0] - me.p[0]) || 1, order = id => pool.indexOf(id);
    open.sort((x, y) => ((Math.sign(y.p[0] - me.p[0]) === from) - (Math.sign(x.p[0] - me.p[0]) === from)) || order(x.id) - order(y.id));
    const pick = open[0];
    if (pick) {
      if (!me.mem.read || me.mem.read !== pick.id) { me.mem.read = pick.id; W.log('read', { who: me.id, why: `${did.replace(/^d/, 'their ')} ${why}: to ${pick.id}`, to: pick.id }); }
      pick.mem.from = me.id; pick.mem.fromT = W.t;
      W._readUsed = { t: W.t, ids: new Set([...gone.entries()].filter(e => e[1] !== 'bites in').map(e => e[0])) };
      return { vx: 0, vy: -PHY.vmax, pass: pick.id };
    }
  }
  return line ? line(W, me) : { vx: 0, vy: -PHY.vmax };
}
