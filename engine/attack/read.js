// C-ATT-READ-01: reading defenders' actions, the core of every attacking decision (Pete, 14 Dec 2026).
// The carrier runs his play's line (its first port of call) until a defender commits: steps in on
// him, corners very hard at him, or bites in on someone else. A defender who commits leaves a man;
// the carrier passes to the attacker that leaves free (behind him, a clear lane, room from every
// defender who has not committed), in the play's order of preference. Each new carrier reads again.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';
import { passType } from '../ball.js';
import { stressed } from '../defence/stress.js';

const STR = (R['C-DEF-STRESS-01'] && R['C-DEF-STRESS-01'].settings) || {};
const EG = (R['C-ATT-ENGAGE-01'] && R['C-ATT-ENGAGE-01'].settings) || {};
const ZNs = (R['C-ATT-ZONE-01'] && R['C-ATT-ZONE-01'].settings) || {};
const CP = (R['C-ATT-CATCHPASS-01'] && R['C-ATT-CATCHPASS-01'].settings) || {}, RD = (R['C-ATT-READ-01'] && R['C-ATT-READ-01'].settings) || {}, RF = (R['L-FORWARD-01'] && R['L-FORWARD-01'].settings) || {};

/**
 * Is defender d a threat (Pete, 15 Dec 2026)? Attackers are not afraid of being touched by an offside player unless
 * he is close to being onside, as in the side-step rule: onside, or within near_onside_m of the onside line.
 */
export const threat = (W, d) => d.onside || d.p[1] - (W.onY ?? -99) <= (RD.near_onside_m ?? 1.5); // the cornering toucher seen coming is C-ATT-CORNER-01's
/**
 * Nobody is engaging the carrier (Pete, 15 Dec 2026): no live defender within free_m of him coming at him. He keeps
 * attacking, and the men outside him bounce out wider for a stronger overlap (C-ATT-ENGAGE-01).
 */
export function unpressured(W, c) {
  if (!c) return false;
  return !W.D.some(id => { const d = W.P[id]; return threat(W, d) && d.down == null && len(d.p[0] - c.p[0], d.p[1] - c.p[1]) < (EG.free_m ?? 5) && closing(d, c) > 1; });
}

/** How fast defender d is closing on attacker a (m/s). */
export const closing = (d, a) => { const dx = a.p[0] - d.p[0], dy = a.p[1] - d.p[1], L = len(dx, dy) || 1; return (d.v[0] * dx + d.v[1] * dy) / L; };

/** Has defender d committed, and to what? Returns a short reason or null. */
export function committed(W, d, me) {
  // Defenders he is rounding against the grain are not triggers: they are going the other way (C-ATT-GRAIN-01).
  if (me.mem.grainIds && W.t - (me.mem.grainT ?? -9) < 0.2 && me.mem.grainIds.includes(d.id) && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) > PHY.reach) return null;
  const seen = threat(W, d) || (me.mem.cornerCall === 'beat' && W.ruck && W.ruck.toucher === d.id); // the toucher he has decided to step (C-ATT-CORNER-01)
  if (!seen || d.p[1] > me.p[1] - (RD.in_front_m ?? 0.3)) return null; // only defenders in front of him: one chasing from behind is beaten while he keeps running
  const dist = len(d.p[0] - me.p[0], d.p[1] - me.p[1]);
  if (!threat(W, d)) return contact(d, me) < (RD.decide_s ?? 1.0) ? 'closes on him' : null; // the cornering toucher counts only for the step, never as a pass trigger
  if (dist < (RD.bite_m ?? 1.8)) return 'is on him';
  // C-ATT-CATCHPASS-01 (Pete, 15 Dec 2026): just after the catch, his outside defender (away from the pass) rushing him
  // is a trigger: a catch-pass to the man outside.
  if (me.mem.caughtAt != null && W.t - me.mem.caughtAt < (CP.window_s ?? 0.6) && me.mem.catchFromX != null
    && Math.sign(d.p[0] - me.p[0]) === Math.sign(me.p[0] - me.mem.catchFromX) && dist < (CP.rush_m ?? 9) && closing(d, me) >= (CP.rush_ms ?? 3)) return 'rushes him';
  // The quick release (Pete, 15 Dec 2026): a defender shooting hard at him (closing at shoot_ms or more from within
  // shoot_m) is anticipated, by a pre-call or by seeing him coming, so it's a trigger at once, earlier than others.
  if (dist < (RD.shoot_m ?? 7) && closing(d, me) >= (RD.shoot_ms ?? 4)) return 'shoots at him';
  if (dist < (RD.step_in_m ?? 5) && Math.sign(me.p[0] - d.p[0]) * d.v[0] > (RD.step_in_speed_ms ?? 1.5)) return 'steps in';
  if (dist < (RD.hard_corner_m ?? 4) && closing(d, me) > (RD.hard_corner_ms ?? 3)) return 'comes hard';
  // Chases too hard: coming across at him fast from the side (the non-touching middle cornering hard).
  if (dist < (RD.chase_m ?? 6) && Math.sign(me.p[0] - d.p[0]) * d.v[0] > (RD.chase_ms ?? 2.5) && Math.abs(me.p[0] - d.p[0]) > 1) return 'chases too hard';
  // Bites in on someone else: moving fast towards the ball, away from the man outside him.
  if (Math.sign(me.p[0] - d.p[0]) * d.v[0] > (RD.bite_in_speed_ms ?? 2) && dist < (RD.bite_in_m ?? 9)) return 'bites in';
  // The decision point (Pete, 14 Dec 2026): a defender who will be on him within a second on their present
  // courses (holding his ground or coming out to meet him) forces the call: pass or step, never run into him.
  if (contact(d, me) < (RD.decide_s ?? 1.0)) return 'closes on him';
  return null;
}

/**
 * When defender d gets within touching distance of me on our present courses (s), Infinity if he never does.
 * Both men's speeds count: a link holding his ground closes as fast as the carrier runs at him.
 */
export function contact(d, me) {
  const rx = d.p[0] - me.p[0], ry = d.p[1] - me.p[1], vx = d.v[0] - me.v[0], vy = d.v[1] - me.v[1], v2 = vx * vx + vy * vy;
  const reach = PHY.reach + (RD.decide_margin_m ?? 0.6);
  if (rx * rx + ry * ry <= reach * reach) return 0;
  if (v2 < 1e-6) return Infinity;
  // Solve |r + v t| = reach for the first t > 0.
  const b = rx * vx + ry * vy, c = rx * rx + ry * ry - reach * reach, disc = b * b - v2 * c;
  if (b >= 0 || disc < 0) return Infinity;
  return (-b - Math.sqrt(disc)) / v2;
}

/**
 * C-ATT-SCAN-01 (Pete, 14 Dec 2026): the carrier scans the defenders in front of him and runs at the best gap,
 * aiming at the heels of the defenders either side of it (behind them, where a touch can't be made). A gap is
 * scored by how much room it leaves when he gets there: for every defender, how far he is from the carrier's path
 * less how far he can run in the time the carrier takes to get there. `prefer`: the play's first port of call,
 * a point [x, y]; a gap near it is worth a little more, so the play's line wins when the gaps are close. He keeps
 * scanning: a clearly better gap (more than keep_m) takes over.
 */
export function scan(W, me, prefer, peek = false) {
  const SC = (R['C-ATT-SCAN-01'] && R['C-ATT-SCAN-01'].settings) || {};
  const ahead = SC.ahead_m ?? 15, front = W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.p[1] < me.p[1] - (RD.in_front_m ?? 0.3) && me.p[1] - d.p[1] < ahead && Math.abs(d.p[0] - me.p[0]) < (SC.across_m ?? 15));
  if (!front.length) return { vx: 0, vy: -PHY.vmax, room: 99 };
  front.sort((a, b) => a.p[0] - b.p[0]);
  const posts = [{ id: 'L', p: [SC.touchline_m ?? 0.5, me.p[1]] }, ...front, { id: 'R', p: [50 - (SC.touchline_m ?? 0.5), me.p[1]] }];
  const dv = SC.defender_ms ?? 5, heels = SC.heels_behind_m ?? 2.5;
  let best = null;
  for (let i = 0; i < posts.length - 1; i++) {
    const A = posts[i], B = posts[i + 1];
    if (B.p[0] - A.p[0] < 2 * PHY.reach) continue; // no gap to speak of
    const gx = (A.p[0] + B.p[0]) / 2, gy = Math.max(-1, Math.min(A.id.length > 1 ? A.p[1] : 99, B.id.length > 1 ? B.p[1] : 99, me.p[1]) - heels);
    const dx = gx - me.p[0], dy = gy - me.p[1], L = len(dx, dy) || 1;
    let room = 99;
    for (const d of front) {
      const u = Math.max(0, Math.min(1, ((d.p[0] - me.p[0]) * dx + (d.p[1] - me.p[1]) * dy) / (L * L)));
      const off = len(me.p[0] + dx * u - d.p[0], me.p[1] + dy * u - d.p[1]);
      room = Math.min(room, off - PHY.reach - dv * (u * L / PHY.vmax));
    }
    let score = room - (SC.across_cost ?? 0.15) * Math.abs(dx); // the long way round costs ground
    if (prefer) score += (SC.prefer_m ?? 1.5) * Math.max(0, 1 - len(gx - prefer[0], gy - prefer[1]) / (SC.prefer_radius_m ?? 4));
    const key = A.id + '|' + B.id;
    if (me.mem.gap === key) score += SC.keep_m ?? 0.75;
    if (!best || score > best.score) best = { key, gx, gy, score, L, dx, dy, room };
  }
  if (!best) return { vx: 0, vy: -PHY.vmax, room: 99 };
  if (peek) { const L2 = best.L; return { vx: best.dx / L2 * PHY.vmax, vy: best.dy / L2 * PHY.vmax, room: best.room, key: best.key }; }
  if (me.mem.gap !== best.key) { me.mem.gap = best.key; W.log('scan', { who: me.id, gap: best.key.replace(/\bd/g, 'their '), score: +best.score.toFixed(1) }); }
  return { vx: best.dx / best.L * PHY.vmax, vy: best.dy / best.L * PHY.vmax };
}

/** Room an attacker has from every defender not in `gone`. */
const room = (W, a, gone) => Math.min(99, ...W.D.filter(id => threat(W, W.P[id]) && !gone.has(id)).map(id => len(W.P[id].p[0] - a.p[0], W.P[id].p[1] - a.p[1])));
/** Is the lane from me to a clear of defenders not in `gone`? */
// Any defender in the lane can get a hand to it, committed or not (15 Dec 2026: a rushing wing intercepted a catch-pass); only beaten men are ignored.
const laneClear = (W, me, a, gone) => W.D.every(id => {
  if (gone.has(id)) return true;
  const d = W.P[id], ax = a.p[0] - me.p[0], ay = a.p[1] - me.p[1], L2 = ax * ax + ay * ay || 1;
  // Where he is now and where he will be half-way through a pass (lane_look_s), on his present course.
  return [0, RD.lane_look_s ?? 0.5].every(t => { const qx = d.p[0] + d.v[0] * t, qy = d.p[1] + d.v[1] * t, u = Math.max(0, Math.min(1, ((qx - me.p[0]) * ax + (qy - me.p[1]) * ay) / L2));
    // C-ATT-SPLIT-01: the flat ball to a splitting dumper leaves at once; a defender closing on the carrier's hands
    // (the near end of the lane) is touching him, not cutting the pass.
    if (a.id && behindFor(W, a) < 0 && u < (SPL().near_u ?? 0.3)) return true;
    return len(me.p[0] + ax * u - qx, me.p[1] + ay * u - qy) > (RD.lane_m ?? 1.5); });
});

/**
 * The carrier's decision. line: (W, me) => want, his play's first port of call. options: attacker ids in the
 * play's order of preference (default: everyone). Returns a want; a pass carries `pass`.
 */
/**
 * C-ATT-GRAIN-01 (Pete, 15 Dec 2026, the Splitter cut v corner-hold): against the grain. A carrier at speed running the
 * opposite way to the defenders in front of him (cornering the other way) rounds them: he goes hard round the far side
 * of the last of them in his direction, where they can't turn back in time. Past them, the usual reads take over
 * (engage the next defenders: if they don't bite he scores; if they do, the overlap).
 */
export function againstGrain(W, me) {
  const GR = (R['C-ATT-GRAIN-01'] && R['C-ATT-GRAIN-01'].settings) || {};
  if (GR.on === false || W.ball.who !== me.id || W.half === me.id) return null;
  const sp = len(me.v[0], me.v[1]), side = me.mem.grainSide || Math.sign(me.v[0]);
  if (!side || (!me.mem.grain && (sp < (GR.min_speed_ms ?? 4.5) || Math.abs(me.v[0]) < (GR.min_across_ms ?? 1.5)))) return null; // once he has started rounding them he keeps going
  const against = W.D.map(id => W.P[id]).filter(d => d.down == null && d.p[1] < me.p[1] + 0.5 && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) < (GR.look_m ?? 8)
    && side * (d.p[0] - me.p[0]) > -(GR.past_m ?? 1.5) && side * d.v[0] < -(GR.grain_ms ?? 1));
  if (!against.length) return null;
  const last = against.sort((a, b) => side * (b.p[0] - a.p[0]))[0]; // the furthest of them in his direction
  me.mem.grainIds = against.map(d => d.id); me.mem.grainT = W.t; me.mem.grainSide = side;
  if (!me.mem.grain) { me.mem.grain = true; W.log('grain', { who: me.id, on: against.map(d => d.id).join(',') }); }
  // Across first, hard, until he is outside the last of them; forward only a little meanwhile (they are retreating anyway).
  const tx = last.p[0] + side * (GR.round_m ?? 1.8), ty = me.p[1] - (GR.fwd_m ?? 1.2);
  const dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1;
  return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
}

/**
 * C-ATT-QUICK-01 (Pete, 15 Dec 2026): the quickie half. More than in any other play, the half anticipates the touch and
 * is there as the ball comes, giving up being a threat himself: tight behind the carrier, low, timed to arrive as the
 * ball can be played; then pick-up and pop in one action to the dumper, who has split sideways, level with the ball.
 */
const QK = () => (R['C-ATT-QUICK-01'] && R['C-ATT-QUICK-01'].settings) || {};
/** Before the touch: tight on the carrier's heels, a little to one side, a touch ahead of where he is going. */
export function quickHalf(W, me, car, side = 0) {
  const q = QK(), sd = side || Math.sign(me.p[0] - car.p[0]) || 1;
  const tx = car.p[0] + car.v[0] * (q.lead_s ?? 0.15) + sd * (q.side_m ?? 0.6), ty = car.p[1] + car.v[1] * (q.lead_s ?? 0.15) + (q.behind_m ?? 1.0);
  const k = q.track_k ?? 5;
  return { vx: clamp((tx - me.p[0]) * k + car.v[0], -PHY.vmax, PHY.vmax), vy: clamp((ty - me.p[1]) * k + car.v[1], -PHY.vmax, PHY.vmax) };
}
/** After the touch: onto the ball, timed to get there as it can be played (not early, so not stopped; never late). */
export function quickPick(W, me) {
  const q = QK(), bx = W.ball.pos[0], by = W.ball.pos[1] + (q.pick_behind_m ?? 0.2), dx = bx - me.p[0], dy = by - me.p[1], d = len(dx, dy) || 1;
  const left = W.ruck.rollAt - W.t, sp = left > 0.05 ? Math.min(PHY.vmax, d / left + (q.arrive_ms ?? 1)) : PHY.vmax;
  if (W.ruck.quickT == null) { W.ruck.quickT = W.t; }
  return { vx: dx / d * sp, vy: dy / d * sp };
}
/** Pick-up and pop in one action: at once if the dumper is level or behind (a legal ball), else at most wait_max_s. */
export function quickPop(W, me, dumper) {
  const q = QK(), r = W.P[dumper];
  if (me.mem.pickT == null) me.mem.pickT = W.t;
  // Never a forward ball: where it would land must not be ahead of where it leaves his hands (L-FORWARD-01); he holds it
  // (no step) until it is legal, and the quickie dies if it never is.
  const f = W.planPass(me.id, dumper), legal = !f || (f.p1[1] - f.p0[1]) / f.T - me.v[1] >= 0; // the world's own forward test (L-FORWARD-01)
  // He keeps moving through the pick-up and pops on the move (forward momentum keeps a flat pop legal).
  const run = { vx: me.v[0] * 0.8, vy: Math.min(me.v[1], -(q.through_ms ?? 3)) };
  if (!legal && W.t - me.mem.pickT < (q.legal_wait_s ?? 0.6)) return run;
  if (!legal) return { vx: 0, vy: -PHY.vmax }; // the quickie is gone: he runs it himself
  return { ...run, pass: dumper };
}

/**
 * C-ATT-STRETCH-01 (Pete, 15 Dec 2026): the opposite of squaring. A carrier outside his man, with his man tracking
 * out (his only option), attacks the outside hard to stretch him as far as he can; that is the trigger for the inside
 * support to chase hard for the pop inside (C-ATT-SUPPORT-01), which the read gives when the defender is committed out.
 */
export function stretchOut(W, me) {
  const ST = (R['C-ATT-STRETCH-01'] && R['C-ATT-STRETCH-01'].settings) || {};
  if (ST.on === false || W.ball.who !== me.id || W.half === me.id) return null;
  const side = me.mem.catchFromX != null ? Math.sign(me.p[0] - me.mem.catchFromX) : Math.sign(me.v[0]);
  if (!side) return null;
  const man = W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.down == null && d.p[1] < me.p[1] + 1 && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) < (ST.look_m ?? 10)).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
  const inside = W.A.some(id => { const a = W.P[id]; return a !== me && side * (me.p[0] - a.p[0]) > 0.5 && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < (ST.inside_m ?? 10); });
  if (!man || !inside || side * (me.p[0] - man.p[0]) < -(ST.level_m ?? 1.5) || side * man.v[0] < (ST.track_ms ?? 1.5)) { me.mem.stretch = false; return null; }
  if (!me.mem.stretch) { me.mem.stretch = true; W.log('stretch', { who: me.id, on: man.id }); }
  // Hard round the outside of him, as far as the touchline allows.
  const ox = side < 0 ? Math.min(me.p[0], man.p[0] - (ST.outside_m ?? 2.5)) : Math.max(me.p[0], man.p[0] + (ST.outside_m ?? 2.5)); // never back in towards him
  const tx = Math.max(ST.touch_m ?? 1.5, Math.min(50 - (ST.touch_m ?? 1.5), ox)), ty = man.p[1] - (ST.ahead_m ?? 2);
  const dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1;
  return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
}

/**
 * C-ATT-SQUARED-01 (Pete, 15 Dec 2026): a defender is squared on the carrier when his hips face the carrier (within
 * hips_deg) and he has stopped drifting across (lateral speed under lat_ms). Squared, he is slow to chase out after a pass
 * (his hips must turn first, E-HIPS-01): that is when the carrier uses the overlap.
 */
export function squaredOn(W, d, me) {
  const SQ = (R['C-ATT-SQUARED-01'] && R['C-ATT-SQUARED-01'].settings) || {};
  if (!threat(W, d) || d.down != null || d.p[1] > me.p[1]) return false;
  const a = Math.atan2(me.p[1] - d.p[1], me.p[0] - d.p[0]), off = Math.abs(((d.hip - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
  return off <= (SQ.hips_deg ?? 30) * Math.PI / 180 && Math.abs(d.v[0]) < (SQ.lat_ms ?? 1.5) && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) <= (SQ.range_m ?? 8);
}

/**
 * C-ATT-CORNER-01 (Pete, 15 Dec 2026): the runner against a cornering toucher. Can he beat the toucher outright (be
 * clear of where the toucher gets onside, or past him, by the time he does)? Then he keeps running (the step behind
 * him is in the read). If not, one call, once: pass out to the short side he is attacking if a man there is free;
 * otherwise set up the second phase, stepping in early, infield of the first ruck, so he doesn't run away from the
 * half (who is half again).
 */
function cornerCall(W, me, options) {
  const CN = (R['C-ATT-CORNER-01'] && R['C-ATT-CORNER-01'].settings) || {};
  if (CN.on === false || !W.ruck || W.half === me.id) return null;
  const t = W.P[W.ruck.toucher];
  if (me.mem.cornerCall === 'second') return secondPhase(W, me, CN);
  if (!t || t.onside || t.down != null || me.mem.cornerCall) return null;
  const gap = t.p[1] - (W.onY ?? -99), tOn = gap / Math.max(0.5, -t.v[1]);
  if (t.p[1] > me.p[1] + 1 || tOn > (CN.look_s ?? 1.0) || len(t.p[0] - me.p[0], t.p[1] - me.p[1]) > (CN.look_m ?? 8)) return null;
  const q = [me.p[0] + me.v[0] * tOn, me.p[1] + me.v[1] * tOn], pOn = [t.p[0] + t.v[0] * tOn, W.onY];
  const beat = len(q[0] - pOn[0], q[1] - pOn[1]) > PHY.reach + (CN.beat_margin_m ?? 1.0) || q[1] < pOn[1] - (CN.past_m ?? 1.0);
  const side = Math.sign(me.v[0]) || 1;
  // Or beat him with the step behind him: time for it (step_ok_s before he is onside) and room where it lands, inside.
  const land = [me.p[0] - side * (CN.step_land_m ?? 2), me.p[1] - 1.5];
  const stepOn = tOn >= (CN.step_ok_s ?? 0.7) && W.D.map(id => W.P[id]).every(d => d === t || !d.onside || len(d.p[0] - land[0], d.p[1] - land[1]) > (CN.step_room_m ?? 4));
  if (beat || stepOn) { me.mem.cornerCall = 'beat'; W.log('corner_call', { who: me.id, call: beat ? 'beat him' : 'step him' }); return null; }
  const free = a => { const r = Math.min(...W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.id !== t.id).map(d => len(d.p[0] - a.p[0], d.p[1] - a.p[1]))); return r > (CN.free_m ?? 3); };
  const out = (options || []).map(id => W.P[id]).filter(a => a && a.id !== me.id && side * (a.p[0] - me.p[0]) > 1 && a.p[1] >= me.p[1] + (RD.behind_m ?? 0.3) && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < (CN.pass_max_m ?? 12) && free(a))
    .sort((a, b) => Math.abs(a.p[0] - me.p[0]) - Math.abs(b.p[0] - me.p[0]))[0];
  if (out) { me.mem.cornerCall = 'pass'; W.log('corner_call', { who: me.id, call: 'pass', to: out.id }); out.mem.from = me.id; out.mem.fromT = W.t; return { vx: 0, vy: -PHY.vmax, pass: out.id }; }
  me.mem.cornerCall = 'second'; me.mem.secondX = W.ruck.mark[0] - side * (CN.infield_m ?? 1.5); W.log('corner_call', { who: me.id, call: 'second phase' });
  return secondPhase(W, me, CN);
}
/** Second phase set-up: in, towards a touch infield of the first ruck, close to the half. */
function secondPhase(W, me, CN) {
  const tx = me.mem.secondX ?? me.p[0], dx = tx - me.p[0], dy = -(CN.second_fwd_m ?? 2), d = len(dx, dy) || 1, v = CN.second_ms ?? 5;
  return { vx: dx / d * v, vy: dy / d * v, cut: !me.mem.secondCut && (me.mem.secondCut = true) };
}

/**
 * C-ATT-SQUARE-01 (Pete, 15 Dec 2026): squaring up to finish the overlap. A carrier who is level with or outside his
 * man and close to the touchline (or whose passer has just turned his run infield, testing the inside) stops
 * drifting: the touchline would close him down. He turns his run out-to-in, at the heels of the gap between his man
 * and the next defender inside, keeping the defence honest; the men outside him follow his angle (C-ATT-SUPPORT-01).
 */
export function squareUp(W, me) {
  const SQ = (R['C-ATT-SQUARE-01'] && R['C-ATT-SQUARE-01'].settings) || {};
  if (SQ.on === false || W.ball.who !== me.id || W.half === me.id) return null;
  const side = me.mem.catchFromX != null ? Math.sign(me.p[0] - me.mem.catchFromX) || Math.sign(me.v[0]) : Math.sign(me.v[0]);
  if (!side) return null;
  // Only with a man outside him to use: the last man out keeps his own read.
  if (!W.A.some(id => { const a = W.P[id]; return a !== me && side * (a.p[0] - me.p[0]) > 2; })) return null;
  if (!me.mem.squared) {
    const passer = W.P[me.mem.from], tm = SQ.touch_m ?? 14;
    const nearTouch = side < 0 ? me.p[0] < tm : me.p[0] > 50 - tm;
    // The trigger: the man who passed to him had been running the same way and has turned his run infield (testing the inside).
    const passerIn = passer && passer.mem.runSide === side && W.t - (me.mem.fromT ?? -9) < 1.5 && -side * passer.v[0] > (SQ.in_ms ?? 1);
    if (!nearTouch && !passerIn) return null;
  }
  const front = W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.down == null && d.p[1] < me.p[1]);
  const man = front.sort((a, b) => Math.abs(a.p[0] - me.p[0]) - Math.abs(b.p[0] - me.p[0]))[0];
  if (!man || side * (me.p[0] - man.p[0]) < -(SQ.level_m ?? 1)) return null; // still inside his man: the overlap isn't made yet
  const inner = front.filter(d => d !== man && side * (d.p[0] - man.p[0]) < 0).sort((a, b) => Math.abs(a.p[0] - man.p[0]) - Math.abs(b.p[0] - man.p[0]))[0];
  const gx = inner ? (man.p[0] + inner.p[0]) / 2 : man.p[0] - side * (SQ.no_inner_m ?? 4), gy = Math.min(man.p[1], inner ? inner.p[1] : man.p[1]) - (SQ.heels_m ?? 2.5);
  if (!me.mem.squared) { me.mem.squared = true; W.log('square', { who: me.id, on: man.id }); }
  const dx = gx - me.p[0], dy = gy - me.p[1], d = len(dx, dy) || 1;
  return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
}


/**
 * C-ATT-SPLIT-01 (Pete, 15 Dec 2026): a man who has just dumped and split (32 short, quickie, splitter, ML) is a receiver
 * at once. A flat ball to him is fine: getting him the ball quickly beats giving him depth. He counts as an option as
 * soon as he is level with the carrier; the forward test (L-FORWARD-01) still decides if the pass is legal.
 */
const SPL = () => (R['C-ATT-SPLIT-01'] && R['C-ATT-SPLIT-01'].settings) || {};
export function behindFor(W, a) {
  const R0 = W.ruck, split = SPL().on !== false && R0 && R0.dumper === a.id && W.touches === R0.n;
  return split ? (SPL().level_m ?? -0.2) : (RD.behind_m ?? 0.3);
}

/**
 * C-ATT-RETIRING-01 (Pete, 23 Dec 2026): the short runner against the retiring toucher. He holds the ball and tries to
 * beat him on the outside first, seeing what opens up:
 *  - their link bites in: pass outside (the core read, out options only);
 *  - the toucher goes too hard at the corner: step inside him; then score, or if their other middle covers hard, the wrapper;
 *  - both middles are on him: inside to the wrapper;
 *  - nobody gets to him: he scores himself.
 * A toucher who isn't onside can't touch him, so he never triggers a pass. Returns a want, or null once the race is over.
 */
export function beatRetiring(W, me, { link, mid, out = [], wrapper }) {
  const Q = (R['C-ATT-RETIRING-01'] && R['C-ATT-RETIRING-01'].settings) || {}, m = me.mem;
  if (Q.on === false || !W.ruck || W.touches !== W.ruck.n) return null;
  const t = W.P[W.ruck.toucher], L = W.P[link], M = W.P[mid], w = W.P[wrapper];
  if (!t || !L || !M) return null;
  if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
  m.cornerCall = m.cornerCall || 'race'; // this read replaces the corner call (C-ATT-CORNER-01)
  const side = m.rrSide || (m.rrSide = Math.sign(L.p[0] - W.ruck.mark[0]) || 1), dist = d => len(d.p[0] - me.p[0], d.p[1] - me.p[1]);
  const say = (k, o) => { if (m.rr !== k) { m.rr = k; W.log('retiring', { who: me.id, call: k, on: o }); } };
  const ahead = d => threat(W, d) && d.down == null && d.p[1] < me.p[1] + 0.5;
  // A legal ball to a: behind him, not forward, lane clear, room where it lands.
  const canPass = a => {
    if (!a || a.p[1] < me.p[1] + behindFor(W, a)) return false;
    const f = W.planPass ? W.planPass(me.id, a.id, {}) : null; if (!f) return false;
    if (f.p1[1] < f.p0[1] - (RF.fwd_tol_m ?? 0.5)) return false;
    return W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.down == null).every(d => {
      const r = Math.min(PHY.react, f.T), qx = d.p[0] + d.v[0] * r, qy = d.p[1] + d.v[1] * r;
      if (len(qx - f.p1[0], qy - f.p1[1]) - PHY.reach - (RD.recover_ms ?? 4) * Math.max(0, f.T - PHY.react) < (Q.catch_room_m ?? 0.5)) return false;
      const ax = f.p1[0] - me.p[0], ay = f.p1[1] - me.p[1], u = Math.max(0, Math.min(1, ((d.p[0] - me.p[0]) * ax + (d.p[1] - me.p[1]) * ay) / (ax * ax + ay * ay || 1)));
      return u < 0.3 || len(me.p[0] + ax * u - d.p[0], me.p[1] + ay * u - d.p[1]) > (Q.lane_m ?? 1.2);
    });
  };
  const give = (a, why) => { a.mem.from = me.id; a.mem.fromT = W.t; W._readUsed = { t: W.t, ids: new Set(W.D.filter(id => ahead(W.P[id]) && dist(W.P[id]) < 5)) }; W.log('read', { who: me.id, why: `${why}: to ${a.id}`, to: a.id }); return { vx: me.v[0], vy: me.v[1], pass: a.id }; };
  const on = (d, s) => ahead(d) && (contact(d, me) < s || (dist(d) < (Q.cover_m ?? 5) && closing(d, me) > (Q.cover_ms ?? 2)));
  const tClose = dist(t) < (Q.engaged_m ?? 4) && t.p[1] < me.p[1] + 1;
  // Both middles on him (the other middle covering hard, the toucher in front or just stepped): the wrapper.
  if (on(M, Q.mid_s ?? 0.8) && (tClose || m.rr === 'inside') && canPass(w)) return give(w, m.rr === 'inside' ? 'stepped inside, their other middle covers hard' : 'both middles are on him');
  if (m.rr === 'inside') {
    if (me.cutUntil) return { vx: me.v[0], vy: me.v[1] };
    return null; // through the gap: the core read and scan take over
  }
  // Their link bites in: draw him, then the pass outside.
  const bites = ahead(L) && side * (L.p[0] - me.p[0]) > -0.5 && (contact(L, me) < (Q.link_s ?? 0.7) || (dist(L) < (Q.link_m ?? 5) && closing(L, me) > (Q.link_ms ?? 2)));
  if (bites) { say('link bites', L.id); for (const id of out) if (canPass(W.P[id])) return give(W.P[id], 'their link bites in'); }
  // Is he past the toucher, or clear of him? Then the race is won: the core read takes over.
  const lead = side * (me.p[0] - t.p[0]);
  if (lead > PHY.reach + 0.3 && (me.p[1] < t.p[1] + 1)) { say('beaten outside', t.id); return null; }
  // The toucher sells out to the corner: he will still be outside the runner when they meet, going across: step inside him.
  const going = side * t.v[0], tMeet = Math.max(0, Math.min(1.5, (me.p[1] - t.p[1] - 0.5) / Math.max(0.5, -me.v[1] + t.v[1])));
  const ahead2 = side * (t.p[0] + t.v[0] * tMeet - (me.p[0] + me.v[0] * tMeet));
  if (t.p[1] < me.p[1] && dist(t) < (Q.step_m ?? 3.5) && going > (Q.commit_ms ?? 1.5) && ahead2 > (Q.commit_m ?? 0)) {
    say('inside', t.id); m.stepped = true; t.mem.hes = W.t + (RD.step_wrongfoot_s ?? 0.3); const a = (RD.step_angle_deg ?? 60) * Math.PI / 180;
    return { vx: -side * PHY.vmax * Math.sin(a), vy: -PHY.vmax * Math.cos(a), cut: true };
  }
  // The race: flat out for the point just outside him, level with where he will be.
  say('outside', t.id);
  const T = Q.look_s ?? 0.4, tx = t.p[0] + t.v[0] * T + side * (PHY.reach + (Q.outside_m ?? 0.8)), ty = Math.min(me.p[1] - 1.5, t.p[1] + t.v[1] * T), dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1;
  return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
}

export function readAndPlay(W, me, { line, prefer, options, platform = false, arc = null, noStep = false, optionsBy = null, attackFirst = false, punish = false, grain = false, feed = [] } = {}) {
  if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
  if (!punish) { const cc = cornerCall(W, me, options); if (cc) return cc; } // the punisher attacks the offside men, no corner call (C-ATT-PUNISH-01)
  if (Math.abs(me.v[0]) > 1.5 && -me.v[1] > 2) me.mem.runSide = Math.sign(me.v[0]); // the way he is running with it (C-ATT-SQUARE-01)
  if (!arc) arc = (W2, m2) => (grain ? againstGrain(W2, m2) : null) || stretchOut(W2, m2) || squareUp(W2, m2); // the grain read is for a cut (C-ATT-GRAIN-01)
  // The trigger is a defender committing on the carrier himself; defenders biting in on others only count
  // as gone when he looks for the free man.
  const gone = new Map();
  // A defender who has already committed on the man who passed to him is beaten: he counts as gone, not as a trigger.
  const used = W._readUsed && W.t - W._readUsed.t < (RD.used_s ?? 1.5) ? W._readUsed.ids : new Set();
  // ...unless he has recovered and is coming at this carrier now, in front of him (Pete, 15 Dec 2026: their winger
  // rushing in on LL in the screen was still counted as beaten).
  const live = w => w === 'is on him' || w === 'closes on him' || w === 'rushes him' || w === 'shoots at him' || w === 'comes hard';
  for (const id of W.D) { const why = committed(W, W.P[id], me); if (used.has(id) && !(live(why) && closing(W.P[id], me) > (RD.recovered_ms ?? 2))) { gone.set(id, 'beaten'); continue; } if (why) gone.set(id, why); }
  // A defender biting in right in front of him (the one he is looking at) is a trigger too: the easiest read,
  // he slips the pass to the man outside (Pete, 14 Dec 2026).
  const hv = len(me.v[0], me.v[1]) > 0.5 ? [me.v[0], me.v[1]] : [0, -1], hl = len(hv[0], hv[1]);
  const ang = id => { const d = W.P[id], dx = d.p[0] - me.p[0], dy = d.p[1] - me.p[1], L = len(dx, dy) || 1; return Math.acos(Math.max(-1, Math.min(1, (dx * hv[0] + dy * hv[1]) / (L * hl)))); };
  for (const [id, w] of gone) if (w === 'bites in' && ang(id) < (RD.look_deg ?? 45) * Math.PI / 180 && len(W.P[id].p[0] - me.p[0], W.P[id].p[1] - me.p[1]) < (RD.look_m ?? 6)) gone.set(id, 'bites in in front of him');
  // C-DEF-STRESS-01: a stressed defender stepping in is a trigger, but the carrier doesn't always read it (read_p,
  // decided once per defender per possession).
  for (const [id, w] of [...gone]) {
    const d = W.P[id];
    if (d.mem.stressStepT != null && W.t - d.mem.stressStepT < 1.5 && w !== 'beaten') {
      const key = id + ':' + (W.heldSince ?? 0).toFixed(2);
      if (!me.mem.readStress || me.mem.readStress.key !== key) me.mem.readStress = { key, ok: W.rnd() < (STR.read_p ?? 0.75) };
      if (!me.mem.readStress.ok) gone.delete(id);
    }
  }
  const trig = w => w !== 'bites in' && w !== 'beaten';
  const onMe = [...gone.values()].some(trig);
  // Close to the line with nobody square in front of him: he goes for it (dives when it is on).
  const square = W.D.some(id => { const d = W.P[id]; return threat(W, d) && d.p[1] < me.p[1] && Math.abs(d.p[0] - me.p[0]) < (RD.square_m ?? 1.0) && me.p[1] - d.p[1] < 2.5; });
  if (me.p[1] < (RD.go_line_m ?? 5) && !square) return { vx: 0, vy: -PHY.vmax };
  if (onMe) {
    const back = !platform && me.mem.from && W.t - (me.mem.fromT ?? -9) < (RD.no_return_s ?? 1.5) ? me.mem.from : null; // not straight back to the man who just passed to him
    // A defender who only closes on him (holding his ground, coming out to meet him) hasn't left anyone: he still
    // counts against the receivers, so the pass goes only if he is truly on the carrier; else the step.
    const g = new Set([...gone.entries()].filter(e => e[1] !== 'closes on him').map(e => e[0])), pool = (options || W.A).filter(id => id !== me.id && id !== back && W.P[id]);
    const open = pool.map(id => W.P[id]).filter(a => a.p[1] >= me.p[1] + behindFor(W, a) && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < (RD.receiver_max_m ?? 20) && laneClear(W, me, a, new Set([...gone.entries()].filter(e => e[1] === 'beaten').map(e => e[0]))) && room(W, a, g) > (RD.open_m ?? 2.5));
    // The man the committed defender left: on the side he came from (the nearest committed defender), then the play's order.
    // The read he makes first is the defender he is looking at (Pete, 14 Dec 2026): the committed defender most
    // straight ahead of his run (the touching-side link biting in is an easy slip pass to the man outside him);
    // then the nearest.
    const [did, why] = [...gone.entries()].filter(e => trig(e[1])).sort((x, y) => (ang(x[0]) - ang(y[0])) || (len(W.P[x[0]].p[0] - me.p[0], W.P[x[0]].p[1] - me.p[1]) - len(W.P[y[0]].p[0] - me.p[0], W.P[y[0]].p[1] - me.p[1])))[0];
    // A play can order its options by which defender committed (Pete's 32 Short tree: their other middle shutting
    // feeds the wrapper; their link stepping in feeds the dumper).
    const byD = optionsBy && optionsBy[did], from = Math.sign(W.P[did].p[0] - me.p[0]) || 1, order = id => byD ? (byD.includes(id) ? byD.indexOf(id) : 99) : pool.indexOf(id);
    // A defender who only closes on him has left no side open: then the play's order decides.
    const side = why === 'closes on him' || byD ? () => 0 : a => Math.sign(a.p[0] - me.p[0]) === from;
    open.sort((x, y) => (side(y) - side(x)) || order(x.id) - order(y.id));
    // Only pass to a man better off than him (C-ATT-READ-01, 14 Dec 2026): at least better_m more room than the
    // carrier has from the defender he is reading, or the pass just moves the problem (and ping-pongs).
    const myRoom = len(W.P[did].p[0] - me.p[0], W.P[did].p[1] - me.p[1]);
    // Momentum (Pete, 14 Dec 2026): a read pass keeps the attack going forward. The receiver must be running
    // forward at pace and not too deep; a pass that gives ground is only for setting up a platform (a play can
    // say so with `platform`).
    // Not forward over the ground (L-FORWARD-01): where the ball would meet him on his line must be behind the release.
    // Momentum (Pete, 14 Dec 2026): he takes it at pace (his speed when the ball arrives, accelerating onto it from
    // where he is), not going backwards, and no deeper than that pass needs plus max_extra_depth_m. Passes that
    // give ground are only for setting up a platform (`platform`).
    let usingCP = why === 'rushes him';
    const plan = a => W.planPass ? W.planPass(me.id, a.id, { catchPass: usingCP }) : null;
    const cpass = why === 'rushes him';
    const qrel = why === 'shoots at him'; // anticipated: no draw, no better-off margin, pop at once
    // A catch-pass receiver who is still behind the ball checks his run onto it (E-PASS-04 'check'), so it isn't forward.
    const legal = (a, f) => !f || f.p1[1] >= f.p0[1] - (RF.fwd_tol_m ?? 0.5) || (cpass && a.p[1] >= me.p[1] + (CP.check_behind_m ?? 0.5));
    const paceAt = (a, T) => { let v = Math.max(0, -a.v[1], len(a.v[0], a.v[1]) * 0.7); for (let t = 0; t < T; t += 0.02) v += PHY.a0 * (1 - v / PHY.vmax) * 0.02; return v; };
    // A free man out wide (space_m of room) is judged where the ball meets him, running onto it (Pete, 15 Dec 2026: ML, LM's
    // 3 v 2 with RW free outside); otherwise by how deep he stands now.
    const keeps = (a, f) => platform || ((f && !W.p23 && room(W, a, new Set()) >= (EG.space_m ?? 8) ? f.p1[1] : a.p[1]) - me.p[1] <= passDepth(me, a.p[0] - me.p[0]) + (RD.max_extra_depth_m ?? 3) && paceAt(a, f ? f.T : 0.5) >= (f && len(f.p1[0] - f.p0[0], f.p1[1] - f.p0[1]) <= (RD.pop_m ?? 3) || (behindFor(W, a) < 0 && !W.p23) ? (RD.pop_min_pace_ms ?? 3.5) : (RD.min_pace_ms ?? 5))); // C-ATT-SPLIT-01: a splitting dumper is fed for the ball, not his pace // a short pop to a man coming round needs less pace
    // Room when and where the ball lands: every defender gets there at recover_ms after reacting to the pass.
    // A defender carries on his present course for his reaction time (a man committed on the carrier keeps going
    // at him), then turns for the landing point at recover_ms.
    const roomAt = f => Math.min(99, ...W.D.filter(id => threat(W, W.P[id])).map(id => { const d = W.P[id], r = Math.min(PHY.react, f.T), qx = d.p[0] + d.v[0] * r, qy = d.p[1] + d.v[1] * r; return len(qx - f.p1[0], qy - f.p1[1]) - PHY.reach - (RD.recover_ms ?? 5) * Math.max(0, f.T - PHY.react); }));
    // E-PASS-03 (Pete, 14 Dec 2026: a pass straight back against the way he is running is not realistic): a pass
    // goes across the body and somewhat back, never far back against his run. A short pop (a wrapper coming round)
    // may go further back than a longer pass.
    const P3 = (R['E-PASS-03'] && R['E-PASS-03'].settings) || {};
    const natural = f => { if (!f) return true; const sp = len(me.v[0], me.v[1]); if (sp < 2) return true; const dx = f.p1[0] - f.p0[0], dy = f.p1[1] - f.p0[1], d = len(dx, dy) || 1;
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * me.v[0] + dy * me.v[1]) / (d * sp)))) * 180 / Math.PI;
      return ang <= (d <= (P3.pop_m ?? 3) ? (P3.pop_max_back_deg ?? 150) : (P3.max_back_deg ?? 115)); };
    const beatenSet = new Set([...gone.entries()].filter(e => e[1] === 'beaten').map(e => e[0]));
    // C-ATT-ENGAGE-01 (Pete, 15 Dec 2026): every defender the ball would pass across must be engaged first:
    // committed to an attacker within engage_m, beaten, on the ground or offside. A skip pass over an unengaged
    // defender goes only to an open man (no unengaged defender square on him).
    // Out of it: no threat, on the ground, diving, beaten, or the toucher still retreating (back in once onside, Pete).
    const outOfIt = d => !threat(W, d) || d.down != null || d.ddive || beatenSet.has(d.id) || (W.ruck && W.ruck.toucher === d.id && !d.onside);
    const engaged = d => outOfIt(d) || squaredOn(W, d, me) || (gone.has(d.id) && trig(gone.get(d.id)) && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) <= (EG.engage_m ?? 5)); // squared on him counts as engaged (C-ATT-SQUARED-01)
    const blockedList = []; let recvPace = 6, curRoom = 0;
    const engagedPast = f => {
      if (!f || EG.on === false) return true;
      const lo = Math.min(me.p[0], f.p1[0]), hi = Math.max(me.p[0], f.p1[0]);
      // The receiver's own man (within at_receiver_m across of where the ball lands) isn't passed across: he is the next
      // man to draw (Pete, 15 Dec 2026, ML v corner–shut: LM's 3 v 2 with RL and RW outside).
      // Only with a man of ours beyond the receiver to carry the overlap on.
      const pdir0 = Math.sign(f.p1[0] - me.p[0]) || 1, beyond = W.A.some(id => { const b = W.P[id]; return b !== me && pdir0 * (b.p[0] - f.p1[0]) > 2; }), rcv = beyond && !W.p23 ? EG.at_receiver_m ?? 1.0 : -99;
      const unfixed = W.D.map(id => W.P[id]).filter(d => d.p[0] > lo + 0.3 && d.p[0] < hi - 0.3 && pdir0 * (f.p1[0] - d.p[0]) > rcv && d.p[1] < Math.max(me.p[1], f.p1[1]) + 1 && !engaged(d));
      if (!unfixed.length) return true;
      // Open (Pete, 15 Dec 2026): from where he catches he can make a line break. Every unengaged defender in front
      // of him is too far across to get to his line before he is past: he reaches that defender's depth (both closing:
      // his pace plus the defender coming up) before the defender (reacting at the pass, so he has the flight too) covers the gap across at recover_ms.
      if (platform) return true; // a skip pass that sets up a move is allowed
      const open = W.D.map(id => W.P[id]).filter(d => !engaged(d) && d.p[1] < f.p1[1]).every(d => {
        const tR = f.T + (f.p1[1] - d.p[1]) / (Math.max(4, recvPace) + Math.max(0, d.v[1])), tD = PHY.react + Math.max(0, Math.abs(d.p[0] - f.p1[0]) - PHY.reach) / (RD.recover_ms ?? 4);
        return tR < tD; });
      if (open) return true;
      // Open too (Pete, 15 Dec 2026): he can beat his man on the outside. He lands outside the nearest unengaged
      // defender in front of him (further from the passer), so he either scores or draws the next man in; a pass
      // that unlocks the overlap.
      // The man he has to beat is the outermost unfixed defender between: open if he lands at least outside_m
      // outside him, and no other unengaged defender outside is square on him (within mark_m across).
      const pdir = Math.sign(f.p1[0] - me.p[0]) || 1;
      const hisMan = unfixed.sort((x, y) => pdir * (y.p[0] - x.p[0]))[0];
      // A defender outside who has one of our men free beyond him is drawn by the receiver: the overlap carries on
      // (Pete: the dumper beats the link, then scores or draws the winger), so he doesn't count as square on him.
      const freeBeyond = d => W.A.some(id => { const a = W.P[id]; return a !== me && pdir * (a.p[0] - d.p[0]) > 1 && pdir * (a.p[0] - f.p1[0]) > 2 && Math.abs(a.p[0] - f.p1[0]) < 14; });
      const squareOut = W.D.map(id => W.P[id]).some(d => d !== hisMan && !engaged(d) && d.p[1] < f.p1[1] && pdir * (d.p[0] - hisMan.p[0]) > 0 && Math.abs(d.p[0] - f.p1[0]) < (EG.mark_m ?? 4.5) && !freeBeyond(d));
      if (pdir * (f.p1[0] - hisMan.p[0]) > (EG.outside_m ?? 2) && !squareOut) return true;
      blockedList.push({ by: unfixed.sort((x, y) => Math.abs(x.p[0] - me.p[0]) - Math.abs(y.p[0] - me.p[0]))[0], room: curRoom });
      return false;
    };
    // The lane to where the ball will land (he runs on while it is in the air), not just to where he is now.
    // C-ATT-SPLIT-01: to a splitting dumper the flat ball is judged as the referee does (not forward relative to the
    // passer's run, as the world's own test), and a defender committed to the carrier doesn't block it: the pass
    // behind him is the point.
    const splitR = a => behindFor(W, a) < 0, legalSplit = (a, f) => !f || (f.p1[1] - f.p0[1]) / f.T - me.v[1] >= -0.05;
    const ok = a => { const f = plan(a); recvPace = paceAt(a, f ? f.T : 0.5); curRoom = room(W, a, g); return (!f || (splitR(a) ? laneClear(W, me, { id: a.id, p: f.p1 }, new Set([...beatenSet, ...gone.keys()])) : laneClear(W, me, { p: f.p1 }, beatenSet))) && (splitR(a) ? legalSplit(a, f) : legal(a, f)) && engagedPast(f) && natural(f) && keeps(a, f) && (!f || roomAt(f) >= (RD.catch_room_m ?? 0.5)); };
    // Man by man in order; for a catch-pass, if a long one won't come off he gathers and passes normally, at once
    // (no draw), rather than skipping to a man further out (C-ATT-CATCHPASS-01).
    let pick;
    // C-ATT-LONGPASS-01 (Pete, 15 Dec 2026): a long or skip pass gives a line already chasing out the flight time to
    // catch up and kills the overlap; hands are better then. Against a line whose hips face away from where it must chase
    // (an aggressive shut that hasn't recovered), it matters much less.
    const LP = (R['C-ATT-LONGPASS-01'] && R['C-ATT-LONGPASS-01'].settings) || {};
    const longAgainstChase = a => {
      if (LP.on === false) return false;
      const f = plan(a); if (!f) return false;
      const sd = Math.sign(f.p1[0] - me.p[0]) || 1, dist = Math.abs(f.p1[0] - me.p[0]);
      const skips = W.A.some(id => { const b = W.P[id]; return b !== me && b !== a && sd * (b.p[0] - me.p[0]) > 0.5 && sd * (a.p[0] - b.p[0]) > 0.5 && b.p[1] >= me.p[1] - 0.5; });
      if (dist < (LP.long_m ?? 8) && !skips) return false;
      const chasers = W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.down == null && d.p[1] < me.p[1] + 1 && sd * (d.p[0] - me.p[0]) > -2 && sd * (d.p[0] - f.p1[0]) < 4
        && sd * d.v[0] > (LP.chase_ms ?? 2) && sd * Math.cos(d.hip) > Math.cos((LP.hips_deg ?? 60) * Math.PI / 180));
      // A receiver already marked (a defender square in front of him, coming up: man on) gains nothing from the long ball either.
      const marked = W.D.some(id => { const d = W.P[id]; return threat(W, d) && d.p[1] < a.p[1] && Math.abs(d.p[0] - f.p1[0]) < (LP.marked_m ?? 2.5) && f.p1[1] - d.p[1] < (LP.marked_depth_m ?? 15) && d.v[1] > (LP.marked_up_ms ?? 0.5); });
      return chasers.length >= (LP.min_chasers ?? 1) || marked;
    };
    const insideSkip = a => {
      if (LP.inside_skip === false) return false;
      const run = me.mem.runSide || Math.sign(me.v[0]); if (!run) return false;
      const sd = Math.sign(a.p[0] - me.p[0]); if (sd !== -run) return false; // only a ball back inside, against the way he is running
      return W.A.some(id => { const b = W.P[id]; return b !== me && b !== a && sd * (b.p[0] - me.p[0]) > 0.5 && sd * (a.p[0] - b.p[0]) > 0.5 && Math.abs(b.p[1] - me.p[1]) < (LP.inside_level_m ?? 4); });
    };
    for (const pass of [0, 1]) {
      for (const a of open) {
        if (byD && !byD.includes(a.id)) continue;
        if (!cpass && !qrel && !feed.includes(a.id) && !(room(W, a, g) > myRoom + (RD.better_m ?? 1))) continue; // a play's designed feed needn't have more room than him
        // Never an inside ball that skips the man chasing up the inside (Pete, 15 Dec 2026, ML v man on: RL fed RM, over LM).
        if (insideSkip(a)) { me.mem.insideSkip = me.mem.insideSkip || {}; if (!me.mem.insideSkip[a.id]) { me.mem.insideSkip[a.id] = true; W.log('hands', { who: me.id, over: a.id, inside: true }); } continue; }
        if (pass === 0 && longAgainstChase(a)) { me.mem.longHeld = me.mem.longHeld || {}; if (!me.mem.longHeld[a.id]) { me.mem.longHeld[a.id] = true; W.log('hands', { who: me.id, over: a.id }); } continue; }
        usingCP = cpass; if (ok(a)) { pick = a; break; }
        if (cpass) { usingCP = false; if (ok(a)) { pick = a; break; } }
      }
      if (pick || (LP.fallback === false)) break;
    }
    // Pass to the space (C-ATT-ZONE-01): a ball landing in the winger's strip is his to gather, not the link's; the link is skipped and trails inside.
    if (pick && ZNs.on !== false) {
      const f0 = plan(pick), sd = f0 ? Math.sign(f0.p1[0] - me.p[0]) || 1 : 0, wing = sd < 0 ? 'LW' : 'RW', w = W.P[wing], wm = ZNs.wing_m ?? 10;
      if (f0 && pick.id !== wing && w && w !== me && (sd < 0 ? f0.p1[0] < wm : f0.p1[0] > 50 - wm) && sd * (w.p[0] - me.p[0]) > 0 && ok(w) && !longAgainstChase(w)) { if (me.mem.zoneSkip !== pick.id) { me.mem.zoneSkip = pick.id; W.log('zone', { who: me.id, to: wing, skip: pick.id }); } pick = w; }
    }
    // The man to square up: on the side with the most space (the wide option with most room that he held back).
    const blockedBy = blockedList.length ? blockedList.sort((x, y) => y.room - x.room)[0].by : null;
    // Sticky (15 Dec 2026): once he has picked a man to square up he keeps him while the bounce is live.
    const live = me.mem.engage && W.t - me.mem.engage.t < (EG.bounce_s ?? 0.6) && W.P[me.mem.engage.id] && len(W.P[me.mem.engage.id].p[0] - me.p[0], W.P[me.mem.engage.id].p[1] - me.p[1]) > (EG.engage_m ?? 5);
    if (!pick && blockedBy && !live) me.mem.engage = { id: blockedBy.id, t: W.t, t0: W.t };
    // C-ATT-ENGAGE-01: with a wide pass held back for lack of engagement and time in hand, he bounces out to square
    // up that defender now (which also takes him away from the man closing on him) rather than stepping.
    const bounceW = punish ? null : engageBounce(W, me, prefer);
    // Time before the committed defender reaches him: a pass needs the least, a step more; stepping across the
    // back of a man chasing across is easier than across the face of a man shutting in square (Pete, 14 Dec 2026).
    // Both men's speeds count (a link holding his ground closes as fast as the carrier runs at him).
    const dd = W.P[did], dist = len(dd.p[0] - me.p[0], dd.p[1] - me.p[1]), ux = (dd.p[0] - me.p[0]) / (dist || 1), uy = (dd.p[1] - me.p[1]) / (dist || 1);
    const cl = Math.max(1, closing(dd, me) + me.v[0] * ux + me.v[1] * uy);
    // An offside man can't touch before he is onside (Pete, 15 Dec 2026): his time to contact is at least his time to get onside.
    const tOn = !dd.onside && dd.v[1] < -0.5 ? Math.max(0, dd.p[1] - (W.onY ?? -99)) / -dd.v[1] : 0;
    const ttc = Math.max(Math.max(0, dist - PHY.reach) / cl, tOn);
    const across = Math.abs(dd.v[0]) > Math.abs(dd.v[1]) || (!dd.onside && closing(dd, me) < 1); // a man retreating to his corner is stepped behind, not across his face // chasing across (back of him) or square at him (his face)
    const stepWin = across ? (RD.step_back_s ?? 0.5) : (RD.step_face_s ?? 0.8);
    // Pass first (Pete, 14 Dec 2026): a legal pass to a man with clear room beats a step, unless he is within
    // dive_over_pass_m of the line with nobody square in front of him.
    if (pick && me.p[1] < (RD.dive_over_pass_m ?? 2) && !square) return { vx: 0, vy: -PHY.vmax };
    // Draw, then pass (Touch Screen: run into the line, an early pass gives the next defender a head start): a man
    // who only closes on him is drawn until he is pass_decide_s away; the decision to step stays at decide_s.
    // Attack the line first (Pete, 15 Dec 2026, the sweeper): with attackFirst he takes it into the line until his man
    // is within attack_m, unless the receiver is right on (room of super_on_m or more).
    const myMan = W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.down == null && d.p[1] < me.p[1]).sort((x, y) => len(x.p[0] - me.p[0], x.p[1] - me.p[1]) - len(y.p[0] - me.p[0], y.p[1] - me.p[1]))[0];
    const isSquared = myMan && squaredOn(W, myMan, me);
    if (isSquared && me.mem.squaredLog !== myMan.id) { me.mem.squaredLog = myMan.id; W.log('squared', { who: me.id, on: myMan.id }); }
    // He takes it into the line until his man is squared on him (or within attack_m), unless the receiver is right on or a man is rushing him (the quick release).
    const holdOn = attackFirst && pick && !feed.includes(pick.id) && why !== 'shoots at him' && why !== 'rushes him' && !isSquared && dist > (RD.attack_first_m ?? 3) && room(W, pick, g) < (RD.super_on_m ?? 8); // a man rushing him is still the quick release
    const drawing = holdOn || (pick && why === 'closes on him' && contact(dd, me) > (RD.pass_decide_s ?? 0.6));
    if (drawing) { /* keep running at him: no pass yet */ }
    else if (pick && ttc < (RD.pass_window_s ?? 0.35)) { /* too late even to pass: take the touch */ }
    else if (pick) {
      if (!me.mem.read || me.mem.read !== pick.id) { me.mem.read = pick.id; W.log('read', { who: me.id, why: `${did.replace(/^d/, 'their ')} ${why}: to ${pick.id}`, to: pick.id }); }
      pick.mem.from = me.id; pick.mem.fromT = W.t;
      W._readUsed = { t: W.t, ids: new Set([...gone.entries()].filter(e => trig(e[1])).map(e => e[0])) };
      return { vx: 0, vy: -PHY.vmax, pass: pick.id, ...(cpass && usingCP ? { catchPass: true } : {}) };
    }
    // Check the run to buy time for the pass (Pete, 15 Dec 2026): a man coming at him, a team-mate outside him to pass to
    // but no pass on yet: he eases off (to check_ms) rather than accelerating into the touch.
    const mateOut = W.A.some(id => { const a = W.P[id]; return a !== me && a.p[1] >= me.p[1] + (RD.behind_m ?? 0.3) && Math.sign(a.p[0] - me.p[0]) === Math.sign(me.p[0] - dd.p[0] || 1) && len(a.p[0] - me.p[0], a.p[1] - me.p[1]) < (RD.receiver_max_m ?? 20); });
    if (!punish && !pick && mateOut && RD.check_ms != null && closing(dd, me) > 1 && ttc < (RD.check_ttc_s ?? 1.2) && ttc > (RD.pass_window_s ?? 0.35) && !me.mem.stepped) {
      if (!me.mem.checked) { me.mem.checked = true; W.log('check', { who: me.id, on: did }); }
      const sp = len(me.v[0], me.v[1]) || 1, k = Math.min(1, RD.check_ms / sp); return { vx: me.v[0] * k, vy: me.v[1] * k };
    }
    // The play's own line (arc, e.g. the 32 Short runner holding his line to the heels of their link) comes first.
    if (!pick && !drawing && bounceW && ttc >= stepWin && !(arc && arc(W, me))) { bounceW.commit(); return { vx: bounceW.vx, vy: bounceW.vy }; }
    // Nobody free (or no time to pass): the step, if the window is big enough. Plant and go behind him: against
    // his momentum if he is chasing across, outside his far shoulder if he is square.
    // During a kick out (C-ATT-KICK-01) the kick is his move: no step on top of it.
    const kicking = me.mem.kicked != null && W.t - me.mem.kicked < (((R['C-ATT-KICK-01'] || {}).settings || {}).kick_s ?? 0.7);
    // Pete, 15 Dec 2026: holding his line never stops him stepping the cornering toucher just before he is onside.
    // Step late (overnight 14-15 Dec 2026): as late as the window allows (within step_late_s of its edge), so the
    // defender is committed and can't re-track; before that he keeps running (his arc, the scan).
    if (!pick && !drawing && (!noStep || (W.ruck && dd.id === W.ruck.toucher && !dd.onside)) && !me.mem.stepped && !kicking && ttc >= stepWin && ttc <= stepWin + (RD.step_late_s ?? 0.2)) {
      me.mem.stepped = true;
      // Step hard (Pete, 14 Dec 2026): a big lateral plant, mostly across, then on.
      const sd = across ? -Math.sign(dd.v[0]) || 1 : -(Math.sign(dd.p[0] - me.p[0]) || 1), sa = (RD.step_angle_deg ?? 60) * Math.PI / 180;
      // A step only sometimes beats him (Pete, 14 Dec 2026: the pass is the easier option): half the time at the
      // minimum window, nearly always at twice it. Beaten, he is wrong-footed for a moment (hesitates); not beaten,
      // he reads it and the carrier's plant has cost him speed (E-HIPS-01) for nothing.
      const odds = (RD.step_min_odds ?? 0.5) + ((RD.step_max_odds ?? 0.95) - (RD.step_min_odds ?? 0.5)) * Math.max(0, Math.min(1, ttc / stepWin - 1));
      const beat = W.rnd() < odds;
      if (beat) dd.mem.hes = W.t + (RD.step_wrongfoot_s ?? 0.3);
      W.log('step', { who: me.id, on: did, kind: across ? 'behind him' : 'across his face', ttc: +ttc.toFixed(2), beat, odds: +odds.toFixed(2) });
      return { vx: sd * PHY.vmax * Math.sin(sa), vy: -PHY.vmax * Math.cos(sa), cut: true };
    }
  }
  if (me.mem.stepped && me.cutUntil) return { vx: me.v[0], vy: me.v[1] };
  // A sweeper keeps his outward arc until he is outside his defender (C-ATT-SWEEP-01); then he scans.
  if (arc) { const w = arc(W, me); if (w) return w; }
  // C-DEF-STRESS-01: facing a stressed defender racing out, with no pass on, he may dummy the outside pass (once a
  // possession); a stressed defender often bites and chases out, and the scan then takes the inside gap.
  if (STR.on !== false && !onMe && !me.mem.dummied && W.half !== me.id) {
    const man = W.D.map(id => W.P[id]).filter(d => threat(W, d) && d.p[1] < me.p[1] && len(d.p[0] - me.p[0], d.p[1] - me.p[1]) < (STR.dummy_m ?? 6)).sort((a, b) => len(a.p[0] - me.p[0], a.p[1] - me.p[1]) - len(b.p[0] - me.p[0], b.p[1] - me.p[1]))[0];
    if (man && stressed(W, man)) { me.mem.dummied = true; if (W.rnd() < (STR.dummy_p ?? 0.5)) W.log('dummy', { who: me.id, on: man.id }); }
  }
  // C-ATT-ENGAGE-01: an overlap opportunity spotted (a man of his with space out wide, space_m of room) that he
  // can't use yet because a defender in between isn't engaged: he bounces out at that defender to square him up.
  if (EG.on !== false && !onMe && !(me.mem.engage && W.t - me.mem.engage.t < (EG.bounce_s ?? 0.6)) && !ownGap(W, me, prefer)) {
    // Count each side: our men out there (and him) against their defenders who can still get there. The touchline
    // is one more defender on a side where their outside man has less than touchline_gap_m to it (Pete, 15 Dec
    // 2026: a winger can give space on his outside; the touchline covers it).
    let best = null;
    for (const sd of [-1, 1]) {
      // Ours: men out that side, plus a support man close behind him (within loop_m across) who can come round.
      const ours = (options || W.A).filter(id => id !== me.id && W.P[id] && W.P[id].p[1] >= me.p[1] - 0.5 && (sd * (W.P[id].p[0] - me.p[0]) > 1 || (Math.abs(W.P[id].p[0] - me.p[0]) < (EG.loop_m ?? 4) && (W.P[id].p[1] > me.p[1] + 0.5 || (W.ruck && W.ruck.half === id)))));
      if (!ours.some(id => sd * (W.P[id].p[0] - me.p[0]) > 1)) continue;
      // Theirs: live defenders only. The man who has just made the touch is out of the game for this phase (Pete).
      // Counted where they will be shortly (proj_s on present course): a cornering defence is running to the short
      // side, so the space opens infield (Pete, 15 Dec 2026: against a corner, step infield and use the overlap there).
      const px = q => q.p[0] + q.v[0] * (EG.proj_s ?? 0.8);
      const theirs = W.D.map(x => W.P[x]).filter(q => threat(W, q) && q.down == null && !q.ddive && !(W.ruck && W.ruck.toucher === q.id) && sd * (px(q) - me.p[0]) > 1 && q.p[1] < me.p[1] + 1);
      const outer = theirs.length ? Math.max(...theirs.map(q => sd * q.p[0])) * sd : me.p[0];
      const tl = (sd < 0 ? outer : 50 - outer) < (EG.touchline_gap_m ?? 4) ? 1 : 0;
      const margin = ours.length + 1 - theirs.length - tl;
      // The next man out is the one to fix: if he is already within engage_m, he isn't jumped to square up the man
      // beyond him; the carrier keeps attacking him till he commits (Pete, 15 Dec 2026: ML, LM drifted across at their
      // wing while their link, right in front of him, made the touch).
      const nearest = [...theirs].sort((x, y) => Math.abs(x.p[0] - me.p[0]) - Math.abs(y.p[0] - me.p[0]))[0];
      if (!W.p23 && nearest && len(nearest.p[0] - me.p[0], nearest.p[1] - me.p[1]) <= (EG.engage_m ?? 5)) continue;
      const d = theirs.filter(q => len(q.p[0] - me.p[0], q.p[1] - me.p[1]) > (EG.engage_m ?? 5)).sort((x, y) => Math.abs(x.p[0] - me.p[0]) - Math.abs(y.p[0] - me.p[0]))[0];
      const space = Math.max(0, ...ours.map(id => room(W, W.P[id], new Set())));
      if (d && margin >= 0 && space >= (EG.space_m ?? 8) && (!best || margin > best.margin || (margin === best.margin && space > best.space))) best = { d, margin, space };
    }
    if (best && Math.abs(best.d.p[0] - me.p[0]) < (EG.look_across_m ?? 12)) me.mem.engage = { id: best.d.id, t: W.t, t0: W.t };
  }
  // C-ATT-ENGAGE-01: a wide pass held back because the man outside isn't engaged: bounce out and square him up.
  { const bw = engageBounce(W, me, prefer); if (bw) { bw.commit(); return { vx: bw.vx, vy: bw.vy }; } }
  // No read on: he runs. With scanning on (C-ATT-SCAN-01) he runs at the best gap, the play's line his preference.
  const SC = (R['C-ATT-SCAN-01'] && R['C-ATT-SCAN-01'].settings) || {};
  if (SC.on !== false) return scan(W, me, prefer ? prefer(W, me) : null);
  return line ? line(W, me) : { vx: 0, vy: -PHY.vmax };
}

/**
 * C-ATT-SUPPORT-01 (Pete, 14 Dec 2026): support players match the ball carrier's running angle, keeping their
 * place across and behind him, so the shape (and the overlap outside) holds whichever way he runs. When the ball
 * changes hands, everyone takes the new carrier's angle. `slot`: where this man sits relative to the carrier
 * when the ball arrives ([dx, dy]); default his own relative position then, at least `depth` behind.
 */
/** How deep a man dx across from carrier c must be to take a pass that isn't forward (L-FORWARD-01). */
export function passDepth(c, dx, r = null) {
  const SP = (R['C-ATT-SUPPORT-01'] && R['C-ATT-SUPPORT-01'].settings) || {};
  const pd = Math.abs(dx), pt = passType(pd), flight = pt.rel + pd / pt.v;
  const tol = (R['L-FORWARD-01'] && R['L-FORWARD-01'].settings && R['L-FORWARD-01'].settings.fwd_tol_m) ?? 0.5;
  // The ball lands where the receiver will be: he must be deep enough to cover his own run during the flight. A
  // receiver running faster than the carrier (the carrier slowing to square someone up) needs more depth.
  const v = Math.max(0, -c.v[1], r ? -r.v[1] : 0);
  return Math.max(0, v * flight * (SP.flight_depth_k ?? 1) - tol);
}

/**
 * C-ATT-ZONE-01 (Pete, 15 Dec 2026): zones and spacing. The winger owns the outer strip (wing_m from the touchline on
 * the side he supports) and keeps at least wing_touch_m off the line. A support man in the winger's strip, or closing
 * within min_gap_m of the man outside him, gives way: he trails trail_side_m inside and trail_depth_m behind the man
 * outside, as the inside option. The inside man always yields, never the winger. The half is exempt (coming to the
 * dumper when a touch is coming is right), as is a cut.
 */
function zoneAdjust(W, me, c, tx, ty) {
  const ZN = (R['C-ATT-ZONE-01'] && R['C-ATT-ZONE-01'].settings) || {};
  if (ZN.on === false || me.id === c.id || W.half === me.id || (W.ruck && W.ruck.half === me.id) || me.mem.cutting) return [tx, ty];
  const side = Math.sign(tx - c.p[0]) || Math.sign(me.p[0] - c.p[0]) || 1, wing = side < 0 ? 'LW' : 'RW', wm = ZN.wing_m ?? 10, wt = ZN.wing_touch_m ?? 3;
  if (me.id === wing) return [Math.max(wt, Math.min(50 - wt, tx)), ty];
  // The man outside him on his side (team-mates further out than his spot), nearest first.
  const outs = W.A.map(id => W.P[id]).filter(a => a !== me && a !== c && side * (a.p[0] - tx) > -0.5 && side * (a.p[0] - c.p[0]) > 0).sort((a, b) => Math.abs(a.p[0] - tx) - Math.abs(b.p[0] - tx));
  const o = outs[0], inStrip = side < 0 ? tx < wm : tx > 50 - wm, w = W.P[wing];
  if (w && w !== c && side * (w.p[0] - me.p[0]) > 0 && inStrip) { if (!me.mem.zoneLog) { me.mem.zoneLog = true; W.log('zone', { who: me.id, to: wing }); } return [w.p[0] - side * (ZN.trail_side_m ?? 3), Math.max(ty, w.p[1] + (ZN.trail_depth_m ?? 1.5))]; }
  if (o && Math.abs(o.p[0] - tx) < (ZN.min_gap_m ?? 4)) { const nx = o.p[0] - side * (ZN.min_gap_m ?? 4); if (side * (nx - c.p[0]) > 1) return [nx, ty]; }
  return [tx, ty];
}
export function support(W, me, c, slot) {
  const SP = (R['C-ATT-SUPPORT-01'] && R['C-ATT-SUPPORT-01'].settings) || {};
  // Pass and follow (14 Dec 2026, overnight): the man who has just passed loops round behind the receiver, on the
  // side he passed from, deep enough to take it back legally, instead of running on level with him.
  if (SP.follow !== false && c.mem.from === me.id && W.t - (c.mem.fromT ?? -9) < (SP.follow_s ?? 2.5)) {
    const sd = Math.sign(me.p[0] - c.p[0]) || 1;
    slot = [sd * (SP.follow_side_m ?? 2.5), Math.max(SP.follow_depth_m ?? 2, passDepth(c, SP.follow_side_m ?? 2.5))];
  }
  // A new carrier (or a pass just thrown to him): the men take up support on him at once (Pete, 15 Dec 2026: the man
  // skipped by the long ball tracks immediately). His width closes to track_m per man between them, his depth to what a
  // legal ball needs; never wider or deeper than he already is.
  if (!me.mem.sup || me.mem.sup.c !== c.id) {
    const dx = me.p[0] - c.p[0], sd = Math.sign(dx) || 1, rank = 1 + W.A.filter(id => { const a = W.P[id]; return a !== me && a !== c && sd * (a.p[0] - c.p[0]) > 0 && sd * (me.p[0] - a.p[0]) > 0; }).length;
    const wx = SP.track_m != null ? sd * Math.min(Math.abs(dx), SP.track_m * rank) : dx;
    const wy = SP.track_m != null ? Math.max(SP.depth_m ?? 1.5, Math.min(me.p[1] - c.p[1], passDepth(c, Math.abs(wx), me) + (SP.track_depth_m ?? 0.5) * rank)) : Math.max(SP.depth_m ?? 1.5, me.p[1] - c.p[1]);
    me.mem.sup = { c: c.id, off: slot || [wx, wy] };
  }
  const off = slot || me.mem.sup.off, s = len(c.v[0], c.v[1]), ux = s > 0.5 ? c.v[0] / s : 0, uy = s > 0.5 ? c.v[1] / s : -1;
  // Deep enough to take a pass that isn't forward (L-FORWARD-01, 14 Dec 2026): while the ball is in the air the
  // carrier and he both keep running, so he sits at least as deep as the carrier runs during the pass's flight
  // to him; the wider he is, the longer the flight, the deeper he sits.
  const needDepth = passDepth(c, off[0], me);
  // The carrier's angle; the slot turns with him across, but always stays behind him (never offside for a pass).
  // Never past the touchline (Pete, 14 Dec 2026: the wing ran off the pitch).
  let tx = Math.max(SP.touch_m ?? 1.5, Math.min(50 - (SP.touch_m ?? 1.5), c.p[0] + off[0])), ty = Math.max(c.p[1] + (SP.depth_min_m ?? 1), c.p[1] + off[1], c.p[1] + needDepth);
  [tx, ty] = zoneAdjust(W, me, c, tx, ty); // C-ATT-ZONE-01
  // C-ATT-STRETCH-01: the carrier stretching his man outwards is the trigger for the inside man to chase hard for the pop.
  let chase = false;
  if (c.mem.stretch && W.half !== me.id) {
    const ST = (R['C-ATT-STRETCH-01'] && R['C-ATT-STRETCH-01'].settings) || {}, cs = Math.sign(c.v[0]) || 1;
    const nearest = W.A.map(id => W.P[id]).filter(a => a !== c && cs * (c.p[0] - a.p[0]) > 0.5).sort((a, b) => Math.abs(a.p[0] - c.p[0]) - Math.abs(b.p[0] - c.p[0]))[0];
    if (nearest === me) { tx = c.p[0] - cs * (ST.pop_side_m ?? 2.5); ty = Math.max(c.p[1] + (ST.pop_depth_m ?? 1.2), c.p[1] + passDepth(c, ST.pop_side_m ?? 2.5, me)); chase = true; }
  }
  const k = chase ? (SP.chase_k ?? 3) : (SP.hold_k ?? 1.5); let vy = uy * Math.max(s, SP.min_speed_ms ?? 4) + (ty - me.p[1]) * k;
  let vx = ux * Math.max(s, SP.min_speed_ms ?? 4) + (tx - me.p[0]) * k;
  // Matching the carrier's angle never takes him over the touchline: at the line he runs up it.
  const tm = SP.touch_m ?? 1.5;
  if (vx > 0) vx = Math.min(vx, Math.max(0, (50 - tm - me.p[0]) * 3)); else vx = Math.max(vx, -Math.max(0, (me.p[0] - tm) * 3));
  // Width by tempering too (Pete, 15 Dec 2026): when the carrier angles across (a runner bouncing out), that is the
  // trigger for everyone to angle the same way, at least angle_share_min (half) of his drift. A support runner opens or
  // closes his width only by drifting across faster or slower than the carrier, never against his angle.
  // Only a runner attacking the line sets the angle: not the half at the ruck (picking up, passing, wrapping).
  if (SP.temper !== false && W.half !== c.id && !(W.ruck && W.ruck.half === c.id) && -c.v[1] > (SP.angle_fwd_ms ?? 3) && Math.abs(c.v[0]) > (SP.angle_min_ms ?? 1)) {
    const dir = Math.sign(c.v[0]), lo = (SP.angle_share_min ?? 0.5) * Math.abs(c.v[0]);
    if (dir * vx < lo) vx = dir * lo; // at least half his drift, the same way; more only to open the width
  }
  // Depth by tempering, not by running back (Pete, 15 Dec 2026): a support runner gets deeper than the man ahead of
  // him by easing his forward run, never by turning and running back. Only if he is ahead of the ball (or the
  // carrier himself is going back) may he drift back, at a jog.
  const ahead = me.p[1] < c.p[1] - (SP.ahead_m ?? 0.3);
  const backCap = Math.max(0, c.v[1]) + (ahead ? (SP.ahead_back_ms ?? 2) : 0);
  if (SP.temper !== false && vy > backCap) vy = backCap;
  // Support lines are run under control (Pete, 15 Dec 2026): not flat out, so a support runner can change direction
  // when the ball comes or the play changes. He runs no faster than support_ms, unless he must to keep up with the carrier.
  // ...until he is the target (layer 2): the ball is in the air to him, or the carrier is about to be touched and he is
  // one of the two nearest support men, so the pass is coming his way. Then he comes onto it at full pace.
  const dC = q => len(q.p[0] - c.p[0], q.p[1] - c.p[1]);
  const target = (W.ball.state === 'air' && W.ball.flight.to === me.id) || (W.D.some(d => dC(W.P[d]) < (SP.target_close_m ?? 3)) && W.A.map(a => W.P[a]).filter(a => a !== c && !a.off).sort((a, b) => dC(a) - dC(b)).slice(0, 2).includes(me) && dC(me) < (SP.target_m ?? 8));
  const v = len(vx, vy) || 1, cap = target ? PHY.vmax : Math.min(PHY.vmax, Math.max(SP.support_ms ?? PHY.vmax, len(c.v[0], c.v[1]) + (SP.keep_up_ms ?? 0.5)));
  return v > cap ? { vx: vx / v * cap, vy: vy / v * cap } : { vx, vy };
}

/**
 * C-ATT-SWEEP-01 (Pete, 14 Dec 2026): a sweeper (a runner arcing round to collect: the 32 Short screen's winger,
 * the 33 Backdoor's sweeper) "takes off": he times his run from deep so he collects at full speed, then keeps
 * his outward arc until he is outside the defender he is beating, then straightens and plays (the 3 on 2).
 * sweepArc returns his want while he is still inside that defender (null once he is outside him).
 */
export function sweepArc(d, side) {
  const SW = (R['C-ATT-SWEEP-01'] && R['C-ATT-SWEEP-01'].settings) || {};
  return (W, me) => {
    if (!d || side * (me.p[0] - d.p[0]) > (SW.outside_m ?? 1.5) || me.p[1] < d.p[1] - 1) return null;
    // Round him, not past him: a point outside him at about his depth, so the run bends outward.
    const tx = d.p[0] + side * (SW.outside_m ?? 1.5) * 1.5, ty = Math.min(me.p[1] - 1, d.p[1] + (SW.level_m ?? 4));
    const dx = tx - me.p[0], dy = ty - me.p[1], L = len(dx, dy) || 1;
    return { vx: dx / L * PHY.vmax, vy: dy / L * PHY.vmax };
  };
}
/** Take-off: hold at `wait` until he must go to reach `catchPt` at full speed by `tCatch`, then go flat out. */
export function takeOff(W, me, wait, catchPt, tCatch, aimPast, early = 0) {
  let v = len(me.v[0], me.v[1]), x = 0, t = 0; const d = len(catchPt[0] - me.p[0], catchPt[1] - me.p[1]);
  while (x < d && t < 4) { v += PHY.a0 * (1 - v / PHY.vmax) * 0.02; x += v * 0.02; t += 0.02; }
  const going = me.mem.tookOff || tCatch - W.t <= t + early; // early: he goes that much sooner and arrives at the catch ahead of the ball, at full pace
  if (!going) return { vx: clamp((wait[0] - me.p[0]) * 2, -4, 4), vy: clamp((wait[1] - me.p[1]) * 2, -4, 4) };
  if (!me.mem.tookOff) { me.mem.tookOff = true; W.log('takeoff', { who: me.id }); }
  // Through the catch point and on along the arc towards aimPast, flat out.
  const near = len(catchPt[0] - me.p[0], catchPt[1] - me.p[1]) < 1.5 || me.mem.pastCatch;
  if (near) me.mem.pastCatch = true;
  const [tx, ty] = near ? aimPast : catchPt, dx = tx - me.p[0], dy = ty - me.p[1], L = len(dx, dy) || 1;
  return { vx: dx / L * PHY.vmax, vy: dy / L * PHY.vmax };
}

/**
 * C-ATT-KICK-01 (Pete, 14 Dec 2026): the kick out. A runner going from relatively static, hips square, bursts
 * outward flat out to catch his defender out and take him on the outside. With `swerve` he changes direction
 * while accelerating: his heading bends towards the target at swerve_deg_s rather than turning in one go (the
 * 32 Long). The burst itself is the E-PHYS-01 acceleration, highest from a standstill; the defender's
 * reaction time (E-REACT-01) does the rest.
 */
export function kickOut(W, me, target, { swerve = false, rate = null, plant = false } = {}) {
  const KK = (R['C-ATT-KICK-01'] && R['C-ATT-KICK-01'].settings) || {};
  let first = false;
  if (!me.mem.kicked) { me.mem.kicked = W.t; first = true; W.log('kick', { who: me.id }); }
  // Off a hard line he plants first (E-HIPS-01: a planted cut turns with full grip), then accelerates away.
  if (plant && first) { const dx0 = target[0] - me.p[0], dy0 = target[1] - me.p[1], L0 = len(dx0, dy0) || 1; return { vx: dx0 / L0 * PHY.vmax, vy: dy0 / L0 * PHY.vmax, cut: true }; }
  const dx = target[0] - me.p[0], dy = target[1] - me.p[1], L = len(dx, dy) || 1;
  const sp = len(me.v[0], me.v[1]);
  if (!swerve || sp < 2) return { vx: dx / L * PHY.vmax, vy: dy / L * PHY.vmax };
  // His intended heading turns towards the target at the swerve rate (kept between calls, so the swerve isn't
  // held back by how fast his body has turned so far; the physics then turns him as fast as his grip allows).
  const h = me.mem.kh ?? Math.atan2(me.v[1], me.v[0]), a = Math.atan2(dy, dx);
  let d = a - h; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const step = (rate ?? KK.swerve_deg_s ?? 220) * Math.PI / 180 * (W.dt || 1 / 60), n = h + Math.max(-step, Math.min(step, d));
  me.mem.kh = n;
  return { vx: Math.cos(n) * PHY.vmax, vy: Math.sin(n) * PHY.vmax };
}

/** Outside men off a runner who is about to collect at pace (a sweeper, the long ball): they take the depth a pass
 *  from him at that pace needs (C-ATT-SUPPORT-01), set from where he will catch it, before he has it. */
export function preDepth(me, catchPt, pace, dx) {
  return catchPt[1] + Math.max(1.5, passDepth({ v: [0, -pace] }, dx));
}

/** C-ATT-ENGAGE-01 (Pete, 15 Dec 2026, the backdoor X): engaging is for when he can't get through himself. With a
 *  gap of his own (own_gap_m of room on the scan) he runs it, on his arc to the line, and keeps the overlap for later. */
function ownGap(W, me, prefer) {
  if (W.p23 || EG.own_gap_m == null || W.ball.who !== me.id || W.half === me.id) return false;
  const g = scan(W, me, prefer ? prefer(W, me) : null, true);
  return g.room >= EG.own_gap_m;
}
/** C-ATT-ENGAGE-01: bounce out at the defender to square up (his inside shoulder) while he isn't yet engaged. */
function engageBounce(W, me, prefer) {
  if (!me.mem.engage || W.t - me.mem.engage.t >= (EG.bounce_s ?? 0.6)) return null;
  if (ownGap(W, me, prefer)) { me.mem.engage = null; return null; } // the line has opened for him: he takes it
  const d = W.P[me.mem.engage.id];
  if (!d || !threat(W, d) || len(d.p[0] - me.p[0], d.p[1] - me.p[1]) <= (EG.engage_m ?? 5)) return null;
  const sd = Math.sign(d.p[0] - me.p[0]) || 1, tx = d.p[0] - sd * (EG.bounce_inside_m ?? 0.5), dx = tx - me.p[0], dy = d.p[1] - me.p[1], L = len(dx, dy) || 1;
  const want = { vx: dx / L * PHY.vmax, vy: dy / L * PHY.vmax };
  want.commit = () => { if (me.mem.bounced !== d.id) { me.mem.bounced = d.id; W.log('bounce', { who: me.id, at: d.id }); } if (W.t - (me.mem.engage.t0 ?? me.mem.engage.t) < (EG.bounce_max_s ?? 1.5)) me.mem.engage.t = W.t; }; // he keeps squaring up the same man
  return want;
}

/** C-ATT-KICK-01 (Pete, 15 Dec 2026): the carrier's jogging line, already aimed at the outside shoulder of the
 *  defender he faces (jog_out_m outside him), at approach_ms, hips to the front. */
export function jogLine(me, d, side, out = null) {
  const KK = (R['C-ATT-KICK-01'] && R['C-ATT-KICK-01'].settings) || {};
  const tx = d.p[0] + side * (out ?? KK.jog_out_m ?? 1.5), dx = tx - me.p[0], dy = d.p[1] - me.p[1], L = len(dx, dy) || 1, v = KK.approach_ms ?? 3;
  return { vx: dx / L * v, vy: dy / L * v, face: -Math.PI / 2 };
}

/**
 * C-ATT-KICK-01, the fix kick-out (Pete, 15 Dec 2026): from a rolling start, jogging on a line already aimed outside
 * the defender's shoulder, he accelerates hard along that same line (no plant) for burst_s, turning the defender's
 * hips outward; then he goes forward onto the defender's outside shoulder to take the touch and win the ruck.
 */
export function kickOutWide(W, me, d, side, target) {
  const KK = (R['C-ATT-KICK-01'] && R['C-ATT-KICK-01'].settings) || {};
  if (!me.mem.kicked) { me.mem.kicked = W.t; me.mem.kickDir = (() => { const s = len(me.v[0], me.v[1]); return s > 0.5 ? [me.v[0] / s, me.v[1] / s] : [side * 0.5, -0.87]; })(); W.log('kick', { who: me.id }); }
  if (!me.mem.kickWideDone && side * (me.p[0] - d.p[0]) < (KK.outside_m ?? 1.5) && W.t - me.mem.kicked < (KK.burst_s ?? 0.4)) {
    const k = me.mem.kickDir; return { vx: k[0] * PHY.vmax, vy: k[1] * PHY.vmax };
  }
  me.mem.kickWideDone = true;
  // Outside him: forward onto his outside shoulder to take the touch there (a fix, not a break).
  return kickOut(W, me, [d.p[0] + side * (KK.shoulder_m ?? 1.0), d.p[1] - 1]);
}

/**
 * C-DUMP-03 (Pete, 15 Dec 2026): the dumper clears the ruck as soon as the ball is played, in the direction the
 * platform or play gives him (target), never hanging about for the pick-up. Until the ball is rolled he is on it;
 * then he goes, hips to the front, never backwards. Default: clear_m towards the open side.
 */
export function dumperClear(W, me, target = null) {
  const DC = (R['C-DUMP-03'] && R['C-DUMP-03'].settings) || {};
  const m = W.ruck.mark;
  if (W.t < W.ruck.rollAt || DC.on === false && W.ball.state === 'ground') return { vx: clamp((m[0] - me.p[0]) * 4, -3, 3), vy: clamp((m[1] + 0.3 - me.p[1]) * 4, -3, 3) };
  const tg = target || [m[0] + (Math.sign(25 - m[0]) || 1) * (DC.clear_m ?? 3), m[1] + 0.5];
  const vx = clamp((tg[0] - me.p[0]) * (DC.clear_k ?? 4), -PHY.vmax, PHY.vmax), vy = Math.min(0, clamp((tg[1] - me.p[1]) * 2, -PHY.vmax, PHY.vmax));
  return { vx, vy, face: -Math.PI / 2 };
}
