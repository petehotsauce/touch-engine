// Level 2 drives on the new engine (Pete, 15 Dec 2026): the 4-man drive (arrows), tram lines and the 32 weave.
// Each runs through ruck after ruck from our own 7 m line, so phases are threaded together.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';
import { readAndPlay, support, passDepth } from './read.js';

const A4 = () => (R['B-DRIVE4-01'] && R['B-DRIVE4-01'].settings) || {};
const ARROWS = R['B-ARROWS-01'].settings;
const DRIVERS = ['LL', 'LM', 'RM', 'RL'];
const other = { LM: 'RM', RM: 'LM', LL: 'RL', RL: 'LL' };
function runTime(d, v0 = 0) { let t = 0, x = 0, v = v0; while (x < d && t < 10) { v = Math.min(PHY.vmax, v + PHY.a0 * (1 - v / PHY.vmax) * 0.02); x += v * 0.02; t += 0.02; } return t; }
const to = (me, x, y, cap = PHY.vmax, k = 2) => ({ vx: clamp((x - me.p[0]) * k, -cap, cap), vy: clamp((y - me.p[1]) * k, -cap, cap) });

/**
 * B-OPEN-01, the opening mid-mid dump (Pete, 15 Dec 2026): both 4-man drives start by trying for a strong dump in the
 * 33 channel. Against a piston or a wave the middle opposite the ball carrier steps up. Our carrying middle fixes him
 * on his outside, then slips it inside before the touch to the other middle, who drives hard into the 33 channel
 * between their two middles. Returns null once the slip is made (or there is a ruck), so the drive takes over.
 */
const OP = () => (R['B-OPEN-01'] && R['B-OPEN-01'].settings) || {};
function opener(W, me) {
  const S = OP(); if (S.on === false || W.ruck || W._open === 'done') return null;
  const c = W.carrier(); if (!c) return null;
  const carrier = W._open || c.id; if (!['LM', 'RM'].includes(carrier)) { W._open = 'done'; return null; }
  W._open = carrier;
  const inside = other[carrier], sd = carrier === 'LM' ? -1 : 1; // sd: the carrier's outside
  const dm = W.P['d' + carrier], dn = W.P['d' + inside];
  if (c.id !== carrier) { W._open = 'done'; W.log('read', { who: inside, why: 'opening dump: slipped inside, driving the 33 channel' }); return null; }
  const gap = (dm.p[0] + dn.p[0]) / 2;
  if (me.id === carrier) {
    // Fix him on his outside shoulder, and slip it inside just before he can touch.
    const r = W.P[inside], dx = dm.p[0] - me.p[0], dy = me.p[1] - dm.p[1], d = len(dx, dy);
    const close = Math.max(0.5, -(me.v[1] - dm.v[1])), ttc = (d - PHY.reach) / close;
    const behind = r.p[1] >= me.p[1] + (S.behind_m ?? 0.4);
    // Is the slip covered? A defender other than the man he is fixing near the pass, or on the inside middle.
    const lane = (a, b, q) => { const ux = b[0] - a[0], uy = b[1] - a[1], L = ux * ux + uy * uy || 1, t = clamp(((q[0] - a[0]) * ux + (q[1] - a[1]) * uy) / L, 0, 1); return len(q[0] - a[0] - t * ux, q[1] - a[1] - t * uy); };
    const covered = W.D.map(id => W.P[id]).some(q => q !== dm && q !== dn && !/W$/.test(q.id) && (lane(me.p, r.p, q.p) < (S.cover_m ?? 1.6) || len(q.p[0] - r.p[0], q.p[1] - r.p[1]) / (S.cover_speed_ms ?? 6) < len(r.p[0] - me.p[0], r.p[1] - me.p[1]) / 10 + (S.cover_extra_s ?? 0.6)));
    if (covered && !me.mem.stepIn && dy > 0 && (d < (S.step_m ?? 3.2) || (d < 4 && ttc < (S.step_ttc_s ?? 0.55)))) { me.mem.stepIn = true; W.log('read', { who: me.id, why: 'opening dump: slip covered, fixed him on the outside, stepping inside into the 33' }); }
    if (me.mem.stepIn) return { vx: clamp((gap - me.p[0]) * 3, -PHY.vmax, PHY.vmax), vy: -(S.carry_ms ?? 6) };
    if (!covered && behind && dy > 0 && (d < (S.slip_m ?? 2.6) || (d < (S.slip_ttc_max_m ?? 3.5) && ttc < (S.slip_ttc_s ?? 0.45)))) return { vx: me.v[0] * 0.5, vy: me.v[1], pass: inside };
    return { vx: clamp((dm.p[0] + sd * (S.fix_out_m ?? 0.8) - me.p[0]) * 1.5, -3, 3), vy: -(S.carry_ms ?? 6) };
  }
  if (me.id === inside) {
    // Hold his width a little behind, then hit the 33 channel hard as the ball comes.
    const tx = clamp(gap, Math.min(c.p[0], c.p[0] - sd * 1.5), Math.max(c.p[0], c.p[0] - sd * 4)), ty = c.p[1] + (S.inside_depth_m ?? 1.5);
    return { vx: clamp((tx - me.p[0]) * 2 + c.v[0], -PHY.vmax, PHY.vmax), vy: clamp((ty - me.p[1]) * 2 + c.v[1], -PHY.vmax, PHY.vmax) };
  }
  return null; // links and wingers: the drive's own set-up
}
/** Jon: the piston is broken when nobody near the ruck will be back onside in time to shoot at the next pass. */
function pistonBroken(W, m) {
  const S = TR(), roll = Math.max(0, (W.ruck ? W.ruck.rollAt : W.t) - W.t) + (S.broken_pass_s ?? 0.4);
  const near = W.D.map(id => W.P[id]).filter(d => Math.abs(d.p[0] - m[0]) < (S.broken_window_m ?? 12) && !/W$/.test(d.id));
  return near.length > 0 && !near.some(d => Math.max(0, d.p[1] - W.onY) / (S.broken_retreat_ms ?? 3.5) <= roll);
}
/** Which side of the ruck the defender furthest up the pitch is on (typically the toucher; the other middle has turned to get onside). */
function upSide(W, m, fallback = 1) {
  // The toucher, read once just after the touch while he is still beside the ball (Pete: in the wave their RM touches
  // our RM, so the half goes right to RL).
  const R0 = W.ruck, t = R0 && R0.toucher && W.P[R0.toucher];
  if (t && (OP().toucher_first ?? true)) {
    // His side within the local line: where he stands relative to the defenders around him (their other middle
    // turns and runs on the other side of him).
    if (R0._tside == null) {
      const near = W.D.map(id => W.P[id]).filter(d => d !== t && !/W$/.test(d.id) && Math.abs(d.p[0] - m[0]) < (OP().up_window_m ?? 10));
      const om = /M$/.test(t.id) ? W.P[t.id.replace(/[LR]M$/, x => (x[0] === 'L' ? 'R' : 'L') + 'M')] : null; // a middle touched: his side is away from the other middle, wherever he is (Pete, 15 Dec 2026: v the piston their RL squeezing in beside the toucher had skewed the read to the right)
      const cx = om ? om.p[0] : near.length ? near.reduce((a, d) => a + d.p[0], 0) / near.length : m[0];
      if (Math.abs(t.p[0] - cx) > 0.15) R0._tside = Math.sign(t.p[0] - cx);
    }
    if (R0._tside != null) return R0._tside;
  }
  const ds = W.D.map(id => W.P[id]).filter(d => Math.abs(d.p[0] - m[0]) < (OP().up_window_m ?? 10) && !/W$/.test(d.id));
  const u = ds.sort((a, b) => b.p[1] - a.p[1])[0];
  return u && Math.abs(u.p[0] - m[0]) > 0.3 ? Math.sign(u.p[0] - m[0]) : fallback;
}
/**
 * B-DRIVE4-01, the 4-man drive (arrows): the two middles and two links rotate so nobody runs twice in a row. The man who
 * just dumped is the next dummy half; the other two are his runners, almost level with him at pace, one either side.
 * Every runner attacks the defender who made the last touch (to tire him); the half gives it to the runner with more room.
 */
export function drive4(W, me) {
  const S = A4(), c = W.carrier(), wing = me.id === 'LW' || me.id === 'RW';
  const o = opener(W, me); if (o) return o;
  if (wing) return to(me, me.lane ?? me.p[0], (c ? c.p[1] : W.ruck ? W.ruck.mark[1] : me.p[1]) + (S.wing_depth_m ?? 6), 6, 1.5);
  // The carrier (not the half): straight up at the hole, the space the last toucher left.
  if (c && c.id === me.id && W.half !== me.id) {
    if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
    const h = W._d4 && W._d4.hole; return { vx: h != null ? clamp((h - me.p[0]) * 1.5, -2, 2) : 0, vy: -PHY.vmax };
  }
  // Plan the next ruck once per carry: half = the man who dumped last (else the nearest driver); runners = the other two.
  const key = (W.ruck ? W.ruck.n : 0) + ':' + (c ? c.id : '');
  if (c && W.half !== c.id && DRIVERS.includes(c.id) && (!W._d4 || W._d4.key !== key)) {
    const others = DRIVERS.filter(id => id !== c.id);
    const prevDump = W.ruck && W.ruck.dumper !== c.id && others.includes(W.ruck.dumper) ? W.ruck.dumper : null;
    const half = prevDump || others.sort((a, b) => len(W.P[a].p[0] - c.p[0], W.P[a].p[1] - c.p[1]) - len(W.P[b].p[0] - c.p[0], W.P[b].p[1] - c.p[1]))[0];
    const runners = others.filter(id => id !== half).sort((a, b) => W.P[a].p[0] - W.P[b].p[0]); // [left, right]
    W._d4 = { key, half, runners, hole: W._d4 && W._d4.hole };
  }
  const D = W._d4;
  if (D && c && W.half !== c.id && DRIVERS.includes(c.id)) {
    if (me.id === D.half) return { vx: (c.p[0] - me.p[0]) * 2 + c.v[0], vy: clamp((c.p[1] + (S.half_heels_m ?? 1.5) - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + c.v[1] * 0.9 };
    const i = D.runners.indexOf(me.id);
    if (i >= 0) { const sd = i === 0 ? -1 : 1, tx = c.p[0] + sd * (S.runner_side_m ?? 3), ty = c.p[1] + (S.strike_depth_m ?? 3); return { vx: clamp((tx - me.p[0]) * 1.5 + c.v[0] * 0.5, -PHY.vmax, PHY.vmax), vy: clamp((ty - me.p[1]) * 1.5 + c.v[1], -PHY.vmax, PHY.vmax) }; }
  }
  if (W.ball.state === 'ground' && W.ruck && D) {
    if (!W.ruck.half) W.ruck.half = D.half;
    upSide(W, W.ruck.mark, 0); // latch the toucher's side while he is still beside the ball
    const m = W.ruck.mark, t = W.ruck.toucher && W.P[W.ruck.toucher];
    if (W.ruck.hole == null) { W.ruck.hole = t ? clamp(t.p[0], m[0] - (S.hole_max_m ?? 3), m[0] + (S.hole_max_m ?? 3)) : m[0]; D.hole = W.ruck.hole; }
    if (me.id === W.ruck.dumper) return { vx: clamp((m[0] - me.p[0]) * 4, -4, 4), vy: clamp((m[1] + 0.3 - me.p[1]) * 4, -4, 4) };
    if (me.id === D.half) return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
    const i = D.runners.indexOf(me.id);
    if (i >= 0) {
      // Timed strike at the toucher's hole, one either side of it, taking the pass at pace level with the ball.
      const sd = i === 0 ? -1 : 1, h = W.P[D.half], bx = W.ruck.hole + sd * (S.strike_side_m ?? 1.5);
      const tPick = Math.max(W.ruck.rollAt, W.t + (h ? len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6 : 0));
      const catchY = W.ball.pos[1] + (ARROWS.catch_behind_m ?? -0.5), holdY = W.ball.pos[1] + (S.strike_depth_m ?? 3);
      const go = tPick + (ARROWS.flight_s ?? 0.25) - W.t <= runTime(Math.max(0, me.p[1] - catchY), len(me.v[0], me.v[1]));
      return { vx: clamp((bx - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy: go ? -PHY.vmax : clamp((holdY - me.p[1]) * 2, -PHY.vmax, PHY.vmax) };
    }
    return to(me, me.lane ?? me.p[0], m[1] + 4, 6, 1);
  }
  // The half: to the runner with more room (from the nearest live defender), at once.
  if (W.half === me.id && W.ball.who === me.id && D) {
    const room = id => Math.min(...W.D.map(d => W.P[d]).filter(d => d.onside).map(d => len(d.p[0] - W.P[id].p[0], d.p[1] - W.P[id].p[1])), 99);
    // Rotation first: the runner who has run least recently, unless the other has clearly more room (room_better_m).
    W._ran = W._ran || {}; const [a1, a2] = D.runners.slice().sort((a, b) => (W._ran[a] ?? -9) - (W._ran[b] ?? -9));
    let pick = a2 && room(a2) > room(a1) + (A4().room_better_m ?? 3) ? a2 : a1;
    // Pete, 15 Dec 2026: the half passes to the side with the defender furthest up the pitch.
    if ((OP().up_side ?? true) && D.runners.length === 2) { const u = upSide(W, W.ruck.mark, 0); if (u) pick = D.runners[u < 0 ? 0 : 1]; }
    if (pick) W._ran[pick] = W.t;
    if (pick) return { vx: 0, vy: -1, pass: pick };
  }
  if (c) return support(W, me, c);
  return { vx: 0, vy: 0 };
}

const TR = () => (R['B-TRAM-01'] && R['B-TRAM-01'].settings) || {};
const WV = () => (R['B-WEAVE-01'] && R['B-WEAVE-01'].settings) || {};

/** Timed strike onto the ball at (bx, catch point), holding holdDepth behind it until it is time to go. */
function strike(W, me, bx, holdDepth, catchBehind = -0.5) {
  const h = W.ruck && W.P[W.ruck.half];
  const tPick = Math.max(W.ruck.rollAt, W.t + (h ? len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6 : 0));
  const catchY = W.ball.pos[1] + catchBehind, holdY = W.ball.pos[1] + holdDepth;
  const go = tPick + 0.3 - W.t <= runTime(Math.max(0, me.p[1] - catchY), len(me.v[0], me.v[1]));
  return { vx: clamp((bx - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy: go ? -PHY.vmax : clamp((holdY - me.p[1]) * 2, -PHY.vmax, PHY.vmax) };
}

/**
 * B-TRAM-01, tram lines (read the defence): the two links keep their width and run straight up their own lines either
 * side of the ruck. The dummy half (the middles take turns) passes out to a link and wraps round him; the other middle
 * runs the line through the middle. The link reads: their link comes in on him, to the wrapper (2 v 1 on their winger);
 * their link holds his width, he attacks the 32 himself; their middle shuts the 32, back inside to the other middle.
 * If our link is touched out wide, the half feeds the other middle short and the middles run a 33 to bring it back to the
 * middle; then the tram lines start again.
 */
export function tram(W, me) {
  const S = TR(), c = W.carrier(), id = me.id;
  // Roles by position (Pete, 15 Dec 2026): who plays link and middle can change during the set (see below).
  const RO = W._trRole || { LL: 'LL', LM: 'LM', RM: 'RM', RL: 'RL' }, roleOf = x => Object.keys(RO).find(k => RO[k] === x) || x;
  const oth = x => RO[other[roleOf(x)]], isLink = x => roleOf(x) === 'LL' || roleOf(x) === 'RL', laneOf = x => W._trLane ? W._trLane[roleOf(x)] : undefined;
  const o = opener(W, me); if (o) return o;
  if (W._trArrows) return drive4(W, me); // piston broken: arrows from here on (Jon)
  if (id === 'LW' || id === 'RW') return to(me, me.lane ?? me.p[0], (c ? c.p[1] : W.ruck ? W.ruck.mark[1] : me.p[1]) + (S.wing_depth_m ?? 6), 6, 1.5);
  // The plan for each ruck, made once the touch is made.
  if (W.ruck && (!W._tr || W._tr.n !== W.ruck.n)) {
    const prev = W._tr, m = W.ruck.mark, wide = Math.abs(m[0] - 25) > (S.wide_m ?? 12);
    // Pete, 15 Dec 2026: the closest player goes to half unless a call says otherwise; in tram lines the middles take it.
    const dist = x => len(W.P[x].p[0] - m[0], W.P[x].p[1] - m[1]);
    let half = [RO.LM, RO.RM].filter(x => x !== W.ruck.dumper).sort((a, b) => dist(a) - dist(b))[0] || RO.LM;
    // Jon's tram lines (Pete, 15 Dec 2026, overriding the closest-man rule): when our link takes the touch, the inside
    // middle, who held his width as the inside option, comes in to be half; the wrapper is the next runner.
    if (prev && prev.mode === 'tram' && W.ruck.dumper === prev.link && [RO.LM, RO.RM].includes(prev.through) && (S.inside_is_half ?? true)) half = prev.through;
    // Pete (15 Dec 2026): if our link is touched in the middle (in a middle's position, nearer the middle of the tram
    // lines than his own line), everyone takes the role of the position he is in: the inside middle, now in the other
    // middle's position, is half and feeds the link on the side of the touching (most compromised) middle; the wrapper,
    // now out wide, is that side's link; the dumper is a middle.
    if (prev && prev.mode === 'tram' && W._trLane && (S.reroll ?? true) && DRIVERS.includes(W.ruck.dumper)) {
      const cx = (W._trLane.LL + W._trLane.RL) / 2, dl = W.ruck.dumper;
      if (Math.abs(m[0] - cx) < (S.tram_m ?? 8) / 2 && (dl === prev.link || dl === prev.half || (S.reroll_all ?? false))) {
        const by = DRIVERS.slice().sort((a, b) => W.P[a].p[0] - W.P[b].p[0]);
        W._trRole = { LL: by[0], LM: by[1], RM: by[2], RL: by[3] };
        Object.assign(RO, W._trRole);
        half = [RO.LM, RO.RM].find(x => x !== W.ruck.dumper) || half;
        W.log('read', { who: half, why: `touched in the middle: roles by position, ${half} to half` });
      }
    }
    const feedSide = prev ? -prev.side : 1;
    // Jon: once the piston is broken (the touch was taken on the last line, so nobody will be onside to shoot at the
    // next pass) we stop tram lines and run arrows: a pop to a runner hitting the hole by the ruck.
    const broken = (S.switch_arrows ?? true) && pistonBroken(W, m);
    if (broken) { // Pete (15 Dec 2026): piston compromised, arrows, wherever the touch was
      W._trArrows = true; W._trPiston = false; W.ruck.half = half;
      const runners = DRIVERS.filter(x => x !== half && x !== W.ruck.dumper).sort((a, b) => Math.abs(W.P[a].p[0] - m[0]) - Math.abs(W.P[b].p[0] - m[0])).slice(0, 2).sort((a, b) => W.P[a].p[0] - W.P[b].p[0]);
      W._d4 = { key: 'tram-switch', half, runners, hole: null };
      W.log('read', { who: half, why: 'piston broken: switching to arrows' }); return drive4(W, me);
    }
    const plan = wide ? { mode: '33', half, through: oth(half), side: Math.sign(25 - m[0]) || 1 }
      : broken ? { mode: 'arrows', half, through: oth(half), side: feedSide }
      : { mode: 'tram', half, link: feedSide > 0 ? RO.RL : RO.LL, through: oth(half), side: feedSide };
    // The tram lines themselves (Pete, 15 Dec 2026): the links keep their width and run straight up their own lines; the
    // lines are set at the first ruck (and again when a 33 brings it back to the middle), not moved with every ruck.
    if (!W._trLane || plan.mode === '33') { const cx = plan.mode === '33' ? 25 : m[0], tw = S.tram_m ?? 8; W._trLane = { LL: Math.max(4, cx - tw), RL: Math.min(46, cx + tw) }; }
    W._tr = { n: W.ruck.n, ...plan }; W._trPiston = plan.mode === 'tram'; W.ruck.half = half; for (const k of DRIVERS) W.P[k].mem.pushOut = 0;
    W.log('read', { who: half, why: plan.mode === '33' ? 'touched out wide: a short ball to the other middle, a 33 back to the middle' : plan.mode === 'arrows' ? 'piston broken: arrows, pop to the runner at the hole' : `tram lines: out to ${plan.link}, wrap`, to: plan.mode === 'tram' ? plan.link : plan.through });
  }
  const T = W._tr;
  // Before the first touch: RM drives the first touch; LM comes to dummy half; links keep their width.
  if (!T) {
    if (c && c.id === id) return { vx: 0, vy: -PHY.vmax };
    if (id === 'LM' && c) return { vx: (c.p[0] - me.p[0]) * 2 + c.v[0], vy: clamp((c.p[1] + 1.5 - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + c.v[1] * 0.9 };
    return to(me, (c ? c.p[0] : 25) + ({ LL: -1, RL: 1, RM: 1 }[id] ?? 0) * (S.tram_m ?? 8), (c ? c.p[1] : me.p[1]) + 3, 6, 1.5);
  }
  const m = W.ruck.mark, ground = W.ball.state === 'ground';
  if (ground) {
    // Feed the side with the defender furthest up the pitch (Pete, 15 Dec 2026): read until the ball is lifted.
    if (T.mode === 'tram' && (OP().up_side ?? true)) { const u = upSide(W, m, T.side); if (u !== T.side) { T.side = u; T.link = u > 0 ? RO.RL : RO.LL; W.log('read', { who: T.half, why: `their toucher is on the ${u > 0 ? 'right' : 'left'}: out to ${T.link}, wrap`, to: T.link }); } }
    if (id === W.ruck.dumper) return { vx: clamp((m[0] - me.p[0]) * 4, -4, 4), vy: clamp((m[1] + 0.3 - me.p[1]) * 4, -4, 4) };
    if (id === T.half) return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
    if (T.mode === '33' && id === T.through) return strike(W, me, m[0] + T.side * (S.short_m ?? 2.5), 2.5);
    if (T.mode === 'arrows' && id === T.through) return strike(W, me, m[0] + T.side * (S.arrows_side_m ?? 1.5), S.arrows_depth_m ?? 3);
    // The far link holds his tram line too: he is the mispass option against a 3-player piston.
    if (T.mode === 'tram' && id === oth(T.link)) return strike(W, me, laneOf(id), (S.link_depth_m ?? 2.5) + 0.5);
    if (T.mode === 'tram' && id === T.link) return strike(W, me, laneOf(id), S.link_depth_m ?? 2.5);
    if (T.mode === 'tram' && id === T.through) return strike(W, me, m[0] - T.side * (S.through_side_m ?? 1), S.through_depth_m ?? 3.5);
    if (isLink(id)) return to(me, W._trLane ? laneOf(id) : m[0] + (roleOf(id) === 'RL' ? 1 : -1) * (S.tram_m ?? 8), m[1] + (S.link_depth_m ?? 2.5) + 1, 6, 1.5);
    return to(me, me.p[0], m[1] + 4, 6, 1);
  }
  // The half: out to the link (or short to the other middle), at once.
  if (W.half === id && W.ball.who === id && !(me.mem.caughtAt > (W.ruck.pickedAt ?? 0))) {
    let to2 = T.mode === 'tram' ? T.link : T.through;
    // Jon's fourth option: against a 3-player piston (three shooters covering the runner, the wrapper and the inside
    // ball) the half mispasses to the runner on the other side, who beats the first line.
    if (T.mode === 'tram' && (S.mispass ?? true) && !T.mis) {
      const up = W.D.map(q => W.P[q]).filter(d => d.onside && d.v[1] > (S.shoot_vy_ms ?? 2) && Math.abs(d.p[0] - me.p[0]) < (S.mis_window_m ?? 9)).length;
      const far = W.P[oth(T.link)];
      if (up >= 3 && far && far.p[1] >= me.p[1] - 0.5) { T.mis = true; to2 = far.id; W.log('read', { who: id, why: 'three shooters up: mispass to the far runner', to: far.id }); }
    } else if (T.mis) to2 = oth(T.link);
    const r = W.P[to2];
    if (r && r.p[1] >= me.p[1] - 0.5) { me.mem.wrapSide = T.side; return { vx: 0, vy: -2, pass: to2 }; }
    return { vx: 0, vy: -1 };
  }
  if (c && c.id === id) {
    if (T.mode === 'tram' && id === T.link) {
      // The link's read (Pete, 15 Dec 2026; Jon's tram lines). He stays square and runs straight up his tram line (not
      // out to in), so the pistons have to commit, and he never turns to find a man:
      // - their link bites in on him: pop into the space where the wrapper should be, the wrapper runs onto it;
      // - their shooting middle bites in on him: slip it inside to our middle holding his width;
      // - their link bites on the wrapper: dummy and attack the space himself, at their middle in the pocket;
      // - nobody commits: straight on and take the touch.
      if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
      const sd = T.side, theirLink = W.P[sd > 0 ? 'dRL' : 'dLL'], tch = W.P[W.ruck && W.ruck.toucher];
      const mids = ['dLM', 'dRM'].map(q => W.P[q]), shooter = mids.filter(q => q !== tch).sort((a, b) => Math.abs(a.p[0] - me.p[0]) - Math.abs(b.p[0] - me.p[0]))[0] || W.P[sd > 0 ? 'dRM' : 'dLM'];
      const wr = W.P[T.half], inn = W.P[T.through], on = d => d && d.onside && d.down == null;
      // a defender biting in on him: close and closing, or about to touch
      const bites = d => { if (!on(d)) return false; const dx = me.p[0] - d.p[0], dy = me.p[1] - d.p[1], L = len(dx, dy) || 1, cl = ((d.v[0] - me.v[0]) * dx + (d.v[1] - me.v[1]) * dy) / L; return L < (S.bite_m ?? 2.2) || (L < (S.bite_far_m ?? 4.5) && cl > (S.bite_ms ?? 2.5)); };
      const behind = q => q.p[1] > me.p[1] + 0.3;
      const wrapOn = behind(wr) && (sd * (wr.p[0] - me.p[0]) > -(S.wrap_pop_in_m ?? 1) || sd * wr.v[0] > (S.wrap_onway_ms ?? 2)) && len(wr.p[0] - me.p[0], wr.p[1] - me.p[1]) < (S.wrap_pop_m ?? 7);
      if (bites(theirLink) && wrapOn) { W.log('read', { who: id, why: `their ${theirLink.id.slice(1)} bites in: pop to the wrapper`, to: wr.id }); return { vx: me.v[0], vy: me.v[1], pass: wr.id }; }
      if (bites(shooter) && behind(inn)) { W.log('read', { who: id, why: `their ${shooter.id.slice(1)} bites in: inside to ${inn.id}`, to: inn.id }); return { vx: me.v[0], vy: me.v[1], pass: inn.id }; }
      // their link goes with the wrapper (wider than our link and moving out): the dummy, then the space, in at the pocket
      if (!me.mem.dummied && on(theirLink) && sd * (theirLink.p[0] - me.p[0]) > (S.link_gone_m ?? 1.5) && sd * theirLink.v[0] > 0.5) { me.mem.dummied = true; W._dummy = { t: W.t, p: [me.p[0], me.p[1]] }; W.log('dummy', { who: id, on: theirLink.id }); }
      const lane = W._trLane ? laneOf(id) : me.p[0];
      if (me.mem.dummied && tch) { const tx = tch.p[0] + sd * 0.5, ty = tch.p[1] - 1, dx = tx - me.p[0], dy = Math.min(-2, ty - me.p[1]), d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; }
      return { vx: clamp((lane - me.p[0]) * 1.5, -2, 2), vy: -PHY.vmax }; // square, straight up his line
    }
    // The 33 back to the middle: he runs it back infield (he was drifting out to the touchline and touched out wide again).
    if (T.mode === '33' && id === T.through) { const mid = () => [clamp(25, me.p[0] - 8, me.p[0] + 8), me.p[1] - 6]; return readAndPlay(W, me, { options: [T.half], prefer: mid, arc: (W2, m2) => { const [tx, ty] = mid(), dx = tx - m2.p[0], dy = ty - m2.p[1], d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; } }); }
    // Off the link's slip (Pete, 15 Dec 2026): the inside middle or the wrapper takes it and angles infield at their
    // middle in the pocket (the retreating toucher), to compromise the piston; then arrows, or a 33 and tram lines again.
    if (T.mode === 'tram' && (id === T.through || id === T.half)) {
      const tch = W.P[W.ruck && W.ruck.toucher], pocket = () => tch ? [tch.p[0] + (me.p[0] < tch.p[0] ? -0.5 : 0.5), tch.p[1] - 1] : [25, me.p[1] - 10];
      const arc = (W2, m2) => { const [tx, ty] = pocket(), dx = tx - m2.p[0], dy = Math.min(-2, ty - m2.p[1]), d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; };
      // Pete (15 Dec 2026): it is a 3 v 2 against the shooters, not arrows: he goes to get round them, at the pocket
      // behind them, and keeps the other two alive (passes if a shooter commits on him).
      return readAndPlay(W, me, { options: [T.link, id === T.through ? T.half : T.through], prefer: pocket, arc, attackFirst: true });
    }
    return readAndPlay(W, me, { options: DRIVERS.filter(x => x !== id) });
  }
  // The wrapper: round behind the link to his outside.
  // The wrapper and the inside man go as soon as the ball is out to the link (in the air too), flat out: the wrapper round
  // behind him to his outside, the dumper a little wide on his inside (Jon's tram lines: the runner's three options).
  // The man the pass is going to runs onto it, flat out up his line (he was stopping dead while it was in the air).
  if (W.ball.state === 'air' && W.ball.flight.to === id && T.mode === 'tram') return { vx: clamp((laneOf(id) ?? me.p[0]) - me.p[0], -2, 2), vy: -PHY.vmax };
  const lk = W.P[T.link], toLink = T.mode === 'tram' && ((c && c.id === T.link) || (W.ball.state === 'air' && W.ball.flight.to === T.link));
  if (toLink && id === T.half) {
    me.mem.pushOut = T.side; // a pop to him goes into the space outside the link, onto an outward line in front of him
    const ref = c ? lk.p : W.ball.flight.p1, ox = ref[0] + T.side * (S.wrap_side_m ?? 3), oy = ref[1] + (S.wrap_depth_m ?? 1.5);
    const outside = T.side * (me.p[0] - ref[0]) > 1;
    const [tx, ty] = outside ? [ox, oy] : [ref[0] + T.side * 0.5, Math.max(oy, ref[1] + (S.wrap_round_m ?? 1.5))]; // round the back first (a tight loop: he has to get there)
    const dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1, sp = Math.min(PHY.vmax, d * 3 + 3);
    return { vx: dx / d * sp + (c ? c.v[0] * 0.5 : 0), vy: dy / d * sp + (c ? Math.min(0, c.v[1]) * 0.8 : 0) };
  }
  if (toLink && id === T.through) {
    // Jon (Pete, 15 Dec 2026): the inside middle stays a little wider on the inside as a real option, instead of coming in
    // early to anticipate being half (C-HALF-01); he comes in only once the touch is made. Up with the link, flat out.
    // He keeps up with where the link is going (not back to the catch point), and never drops back to get there.
    // Pete (15 Dec 2026): he splits infield and holds his width there (he was following the link out); he never goes
    // further out than inside_side_m inside the link, nor further out than the ruck he dumped at.
    const lead = S.inside_lead_s ?? 0.4, ref = c ? [lk.p[0] + lk.v[0] * lead, lk.p[1] + lk.v[1] * lead] : W.ball.flight.p1, mk = W.ruck ? W.ruck.mark[0] : ref[0];
    const tx = T.side > 0 ? Math.min(ref[0] - (S.inside_side_m ?? 6), mk + (S.inside_split_m ?? 0.5)) : Math.max(ref[0] + (S.inside_side_m ?? 6), mk - (S.inside_split_m ?? 0.5)), ty = ref[1] + (S.through_depth_m ?? 1.5);
    const dx = tx - me.p[0], dy = Math.min(0, ty - me.p[1]), d = len(dx, dy) || 1, sp = len(dx, ty - me.p[1]) > 1.5 ? PHY.vmax : Math.min(PHY.vmax, d * 3 + 3);
    return { vx: dx / d * sp + (c ? c.v[0] * 0.5 : 0), vy: Math.min(0, dy / d * sp + (c ? Math.min(0, c.v[1]) * 0.8 : 0)) };
  }
  // The far link stays on his tram line, running up it level with the play and deep enough for a legal long ball:
  // when the other side breaks the line he is the man out wide to finish.
  if (c && T.mode === 'tram' && isLink(id) && W._trLane) { const ty = c.p[1] + Math.max(S.link_depth_m ?? 2.5, passDepth(c, laneOf(id) - c.p[0])); return { vx: clamp((laneOf(id) - me.p[0]) * 1.5, -4, 4), vy: clamp((ty - me.p[1]) * 2 + Math.min(0, c.v[1]), -PHY.vmax, 3) }; }
  if (c) return support(W, me, c);
  return to(me, me.p[0], me.p[1], 3, 1);
}

/**
 * B-WEAVE-01, the 32 weave (driving with 32 longs, the Lions warm-up as a drive): the carrying middle drags out towards
 * his link before he dumps; his link comes in to dummy half and hits the other middle on the out ball, running out to
 * his own side; that middle drags out to his link for the next touch. Side to side up the pitch.
 */
export function weave(W, me) {
  const S = WV(), c = W.carrier(), id = me.id;
  if (id === 'LW' || id === 'RW') return to(me, me.lane ?? me.p[0], (c ? c.p[1] : W.ruck ? W.ruck.mark[1] : me.p[1]) + (S.wing_depth_m ?? 6), 6, 1.5);
  const sideOf = x => (x === 'LM' || x === 'LL') ? -1 : 1, linkOf = x => sideOf(x) < 0 ? 'LL' : 'RL';
  // The carrying middle: drags out towards his link, then takes the touch.
  if (c && c.id === id && (id === 'LM' || id === 'RM') && !(W.half === id && !(me.mem.caughtAt > (W.ruck ? W.ruck.pickedAt ?? 0 : 0)))) {
    if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
    const s = sideOf(id), l = W.P[linkOf(id)], tx = l.p[0] - s * (S.drag_short_m ?? 3);
    return { vx: clamp((tx - me.p[0]) * 1.5, -(S.drag_ms ?? 4), S.drag_ms ?? 4), vy: -(S.carry_ms ?? 6) };
  }
  // While a middle carries: his link comes in to meet him as the next half; the other middle sets for the out ball.
  if (c && (c.id === 'LM' || c.id === 'RM') && W.ball.state === 'hold' && c.id !== id) {
    const s = sideOf(c.id);
    if (id === linkOf(c.id)) return { vx: clamp((c.p[0] + s * (S.link_meet_m ?? 2) - me.p[0]) * 2 + c.v[0], -PHY.vmax, PHY.vmax), vy: clamp((c.p[1] + 1.5 - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + c.v[1] * 0.9 };
    if (id === other[c.id]) return to(me, c.p[0] - s * (S.out_ball_m ?? 6) * 0.6, c.p[1] + (S.next_depth_m ?? 2.5) + 1, PHY.vmax, 2);
  }
  if (W.ruck && (!W._wv || W._wv.n !== W.ruck.n)) {
    const d = W.ruck.dumper, s = sideOf(d), half = linkOf(d), next = other[d] && ['LM', 'RM'].includes(d) ? other[d] : (W.P.LM.p[0] < 25 ? 'RM' : 'LM');
    W._wv = { n: W.ruck.n, s, half, next }; W.ruck.half = half;
  }
  const V = W._wv;
  if (!V) {
    if (c && c.id === id) return { vx: 0, vy: -PHY.vmax };
    const s = sideOf(id), base = { LL: 12, LM: 4.5, RM: 4.5, RL: 12 }[id];
    return to(me, (c ? c.p[0] : 25) + s * base - (c ? sideOf(c.id) * 0 : 0), (c ? c.p[1] : me.p[1]) + (id === 'LL' || id === 'RL' ? 1 : 2.5), 6, 1.5);
  }
  const m = W.ruck.mark, ground = W.ball.state === 'ground';
  if (ground) {
    if (id === W.ruck.dumper) return { vx: clamp((m[0] - me.p[0]) * 4, -4, 4), vy: clamp((m[1] + 0.3 - me.p[1]) * 4, -4, 4) };
    if (id === V.half) return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
    if (id === V.next) return strike(W, me, m[0] - V.s * (S.out_ball_m ?? 6), S.next_depth_m ?? 2.5); // the out ball, running out to his own side
    if (id === linkOf(V.next)) return to(me, m[0] - V.s * (S.link_width_m ?? 13), m[1] + 1.5, 6, 1.5);
    return to(me, me.p[0], m[1] + 3, 6, 1);
  }
  if (W.half === id && W.ball.who === id && !(me.mem.caughtAt > (W.ruck.pickedAt ?? 0))) {
    const r = W.P[V.next]; if (r.p[1] >= me.p[1] - 0.5) return { vx: 0, vy: -2, pass: V.next }; return { vx: 0, vy: -1 };
  }
  if (c && c.id === id) return readAndPlay(W, me, { options: DRIVERS.filter(x => x !== id) });
  // After the pass: the half (a link) goes back out to his width; the dumper comes round to support.
  if (c && (id === 'LL' || id === 'RL')) return to(me, c.p[0] + sideOf(id) * (S.link_width_m ?? 13) * (sideOf(id) === sideOf(c.id) ? 0.25 : 1), c.p[1] + 1.5, PHY.vmax, 2);
  if (c) return support(W, me, c);
  return to(me, me.p[0], me.p[1], 3, 1);
}
