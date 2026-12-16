// Level 1: the defence. One brain with the reads every system shares, and settings that
// make the systems (systems.js): mark your man, stand in the gap off the line, bite, step
// in when your neighbour is beaten, hesitate when it is in doubt, retire once a touch is
// imminent, pull a corner, release. Sources: research/defence-sources.md (Touch Screen) and,
// for the wave and the piston, the Lions playbook.
import { PHY, len, dirFactor, inFront, clamp } from '../physics.js';
import R from '../rules.json' with { type: 'json' };
const RUCKS = R['C-DUMP-01'].settings;
const RT = (R['C-DEF-RETIRE-01'] && R['C-DEF-RETIRE-01'].settings) || {};
const MA = (R['C-DEF-MIDALERT-01'] && R['C-DEF-MIDALERT-01'].settings) || {};
const LB = (R['C-DEF-LINKBITE-01'] && R['C-DEF-LINKBITE-01'].settings) || {};
const OS = (R['C-DEF-OUTSIDE-01'] && R['C-DEF-OUTSIDE-01'].settings) || {};
const CT = (R['C-DEF-CATCH-01'] && R['C-DEF-CATCH-01'].settings) || {};
const WD = (R['C-DEF-WIDTH-01'] && R['C-DEF-WIDTH-01'].settings) || {};
const EN = (R['C-DEF-ENGAGE-01'] && R['C-DEF-ENGAGE-01'].settings) || {};
const ZN = (R['C-DEF-ZONE-01'] && R['C-DEF-ZONE-01'].settings) || {};

export const SET = {
  // Post-touch: stand in the gap on the inside of your man, a step off the line (C-DEF-GAP-01).
  gap: 0.5,         // share of the way from your man to the next attacker inside him (0 = on him)
  off: { M: 1.0, L: 2.5, W: 3.5 }, // metres in front of the onside line once set
  hold: true,       // hold and react; false = come up to meet (press)
  lineSpeed: 3.0,   // when coming up: how fast (m/s)
  meet: 1.5,        // when coming up: stop about this far in front of your man
  lateReach: true,  // against a running dummy half: hold, show the hole, reach in late when he is about level (Pre & Post Touch); against a live runner the middles stay tight
  blade: 45,        // degrees: open-side hips turned out (C-DEF-BLADE-01)
  corner: 30,       // degrees off straight back for the toucher's corner (C-DEF-CORNER-01)
  retreat: null,    // cap on getting back onside (m/s); the wave is slow getting back
  style: 'zone',    // touch style: 'dominant', 'light', or 'zone' (dominant in midfield, light near the line) (C-DEF-TOUCH-01)
  doubt: 0.25,      // s: two defenders' times to the carrier this close: the outside one hesitates
  hesitate: 0.3,    // s
  imminentS: 0.6,   // s: the biter this close (in time) to the carrier means the touch is imminent
  overrun: null,    // (W, me) => metres past the onside line he retires to (default 0.3)
  turnRun: null,    // m: further offside than this, turn and run back (null = always back off facing the ball)
  shoot: false,     // the biter shoots up to meet the carrier early (pressing systems), instead of getting into his path and waiting
  cover: null,      // who covers the beaten toucher at the pick: 'mid' (chases hard), 'link' (shuts in), 'both' (Pete, 14 Dec 2026)
  toucherBeaten: null, // share of rucks where the toucher is out of the next phase (default C-DUMP-01 toucher_beaten)
  shut: false,      // corner-shut / squeeze: the open side each take the man inside their own once onside
  paces: null,      // m/s: the policy's intensity range, one picked per ruck (caps the cover chase and the shut)
  shutPace: null,   // m/s: a shutting biter's cap (conservative shut: step up and in, don't shoot hard); null = blitz
  pre: null,        // a system's own move that overrides the shared reads: (W, me, ctx) => want or null
  slot: null,       // a system's own standing position: (W, me, ctx) => { x, y, cap?, face? } or null
};

export const ballPos = W => W.ball.state === 'hold' ? W.P[W.ball.who].p : W.ball.state === 'ground' ? W.ball.pos : W.ball.flight.p1;

/** Marking: defenders and attackers in order across the pitch, one to one (C-DEF-MARK-01). */
/**
 * C-DEF-WIDTH-01 (Pete, 15 Dec 2026, the wave v the sub box Long: five defenders in a third of the pitch, following men
 * who were subbing off): an attacker running off to his box, not yet on the field, or just on by the touchline is in
 * nobody's channel; the defence marks and spaces itself on the attackers in play, so it keeps its width.
 */
export function inPlay(W, a) {
  if (WD.on === false) return true;
  const m = a.mem || {};
  if (m.subOff || m.entering) return false;
  return !(m.subOnAt != null && W.t - m.subOnAt < (WD.fresh_s ?? 1.5) && Math.min(a.p[0], 50 - a.p[0]) < (WD.edge_m ?? 4));
}
export function marks(W) {
  const live = W.A.filter(id => inPlay(W, W.P[id]));
  const key = (W.ruck ? W.ruck.n : 0) + ':' + W.D.length + ':' + live.join(',');
  if (W._marks && W._marks.key === key) return W._marks.m;
  const ds = W.D.map(id => W.P[id]).sort((a, b) => a.p[0] - b.p[0]);
  const as = (live.length ? live : W.A).map(id => W.P[id]).sort((a, b) => a.p[0] - b.p[0]);
  const m = {};
  ds.forEach((d, i) => { const a = as[Math.round(i * (as.length - 1) / Math.max(1, ds.length - 1))]; if (a) m[d.id] = a.id; });
  W._marks = { key, m };
  return m;
}

/** Roles across the line: wingers outside, links next, middles inside (6 a side: W L M M L W). */
export function roles(W) {
  if (W._roles && W._roles.n === W.D.length) return W._roles.r;
  const ds = W.D.map(id => W.P[id]).sort((a, b) => a.p[0] - b.p[0]), n = ds.length, r = {};
  // A full line named by position (dLW … dRW) keeps those roles even if a man starts out of order (the piston's squeezing link).
  if (n >= 6 && ds.every(d => /^d[LR][WLM]$/.test(d.id))) { ds.forEach(d => { r[d.id] = d.id[2]; }); W._roles = { n, r }; return r; }
  ds.forEach((d, i) => { const e = Math.min(i, n - 1 - i); r[d.id] = n >= 6 ? (e === 0 ? 'W' : e === 1 ? 'L' : 'M') : n >= 4 ? (e === 0 ? 'L' : 'M') : 'M'; });
  W._roles = { n, r };
  return r;
}

/**
 * C-DEF-ZONE-01 (Pete, 15 Dec 2026): own your channel. Only two defenders at the ball (the two nearest it: the toucher
 * or biter and one shooter); every other defender holds a channel: at least ball_pair_radius_m from the ball, and his
 * gap to the next man in towards the ball at least the channel width for his place (tight next to the ball, wider
 * further out; scaled down when the touchline leaves less room, never below min_gap_m). A gap wider than max_gap_m
 * outside him with an attacker in it, he closes. Pushes only outwards from the ball, so a man standing between two
 * attackers in his channel is where the rule wants him. Applies to where a defender stands, not to the man going at
 * the carrier.
 */
export function zone(W, me, x) {
  if (ZN.on === false || !W.ball) return x;
  const bp = ballPos(W); if (!bp) return x;
  const bx = bp[0], by = bp[1], live = W.D.map(id => W.P[id]).filter(d => !d.mem.subOff && !d.mem.entering);
  // the ball pair: a system may name it (the piston's middle and far link: runner and wrapper), else the two nearest the ball
  const named = W._zoneBall && W._zoneBall.n === (W.ruck ? W.ruck.n : 0) ? W._zoneBall.ids : null;
  if (!W._zone || W._zone.t !== W.t) W._zone = { t: W.t, pair: named ? new Set(named) : new Set(live.slice().sort((a, b) => len(a.p[0] - bx, a.p[1] - by) - len(b.p[0] - bx, b.p[1] - by)).slice(0, ZN.ball_pair ?? 2).map(d => d.id)) };
  if (W._zone.pair.has(me.id)) return x;
  const sd = Math.sign(me.p[0] - bx) || Math.sign(x - bx) || 1, dist = d => sd * (d.p[0] - bx), myD = dist(me);
  const mine = live.filter(d => !W._zone.pair.has(d.id) && dist(d) > -0.5);   // the channel men on my side of the ball
  const inside = mine.filter(d => d !== me && dist(d) < myD).sort((a, b) => dist(b) - dist(a));
  const k = inside.length, W0 = ZN.channel_widths_m ?? [4, 6, 9], wd = j => W0[Math.min(j, W0.length - 1)];
  const room = (sd > 0 ? 48.5 - bx : bx - 1.5), need = (ZN.ball_pair_radius_m ?? 3) + mine.slice(1).reduce((t, _, j) => t + wd(j), 0);
  const sc = Math.min(1, Math.max(0.2, room / Math.max(1, need))), minG = ZN.min_gap_m ?? 3;
  let lo = (ZN.ball_pair_radius_m ?? 3) * sc;                                       // the ball pair's space
  if (inside[0]) lo = Math.max(lo, dist(inside[0]) + Math.max(minG * Math.min(1, sc * 1.5), wd(k - 1) * sc)); // the man inside me
  let d = Math.max(sd * (x - bx), lo);
  // the max gap: the next man out is too far away with an attacker between us: I close it
  const outer = mine.filter(q => dist(q) > myD).sort((a, b) => dist(a) - dist(b))[0], mx = ZN.max_gap_m ?? 10;
  if (outer && dist(outer) - d > mx && W.A.some(a => { if (!inPlay(W, W.P[a])) return false; const da = sd * (W.P[a].p[0] - bx); return da > d && da < dist(outer); })) d = Math.max(d, dist(outer) - mx);
  return outsideHold(W, me, clamp(bx + sd * d, 1.5, 48.5), live);
}
/**
 * C-DEF-OUTSIDE-01 (Pete, 15 Dec 2026, the Long v piston: their link stepped infield while the attack threatened outside
 * him, and the near link ran through the hole). A defender off the ball with more attackers outside him (towards his
 * touchline, within range) than team-mates outside him doesn't step infield: he holds his line or goes out with them.
 */
function outsideHold(W, me, x, live) {
  if (OS.on === false) return x;
  const out = me.p[0] < 25 ? -1 : 1, rng = OS.range_m ?? 15;
  const atk = W.A.map(id => W.P[id]).filter(a => !a.off && inPlay(W, a) && out * (a.p[0] - me.p[0]) > (OS.outside_m ?? 0.5) && Math.abs(a.p[0] - me.p[0]) < rng && a.p[1] > me.p[1] - (OS.past_m ?? 2)).length;
  const def = live.filter(d => d !== me && d.onside && d.down == null && out * (d.p[0] - me.p[0]) > 0).length;
  if (atk <= def) return x;
  if (out * (x - me.p[0]) < 0 && !me.mem.outHold) { me.mem.outHold = W.t; W.log('read', { who: me.id, why: `${atk} attacker${atk === 1 ? '' : 's'} outside him, ${def ? def + ' team-mate' + (def === 1 ? '' : 's') : 'no team-mates'}: he holds, no step infield` }); }
  return out < 0 ? Math.min(x, me.p[0]) : Math.max(x, me.p[0]);
}

/** C-DEF-LINKBITE-01: the link a sweeping carrier is running into (his man to bite in on), or null. Logged once per carrier. */
export function linkBiter(W, c) {
  if (LB.on === false || !c || Math.abs(c.v[0]) <= (LB.sweep_vx_ms ?? 2.5)) return null;
  const dir = Math.sign(c.v[0]);
  // a sweeper: he has come round the back of the ruck and is well past the mark towards the link (not a runner off the half)
  if (!W.ruck || dir * (c.p[0] - W.ruck.mark[0]) < (LB.past_mark_m ?? 4)) return null;
  const R0 = roles(W), on = W.D.map(id => W.P[id]).filter(d => d.onside && d.down == null);
  const link = on.filter(d => R0[d.id] === 'L' && Math.sign(d.p[0] - c.p[0]) === dir && Math.abs(d.p[0] - c.p[0]) < (LB.range_m ?? 10) && d.p[1] < c.p[1] && c.p[1] - d.p[1] < (LB.depth_m ?? 12)).sort((a, b) => Math.abs(a.p[0] - c.p[0]) - Math.abs(b.p[0] - c.p[0]))[0];
  if (!link || on.some(d => d !== link && Math.sign(d.p[0] - c.p[0]) === dir && Math.abs(d.p[0] - c.p[0]) < Math.abs(link.p[0] - c.p[0]) - 0.5)) return null;
  const k = c.id + ':' + (W.ruck ? W.ruck.n : 0); if (W._lbLog !== k) { W._lbLog = k; W.log('read', { who: link.id, why: `the sweeper is coming into the gap inside him: the link bites in on ${c.id}` }); }
  return link.id;
}

export function channelMan(W, c) {
  if (EN.on === false) return null;
  return W.D.map(id => W.P[id]).filter(d => d.onside && d.down == null && d.p[1] < c.p[1] && Math.abs(d.p[0] - c.p[0]) < (EN.channel_m ?? 3.5) && c.p[1] - d.p[1] < (EN.range_m ?? 12))
    .sort((a, b) => len(a.p[0] - c.p[0], a.p[1] - c.p[1]) - len(b.p[0] - c.p[0], b.p[1] - c.p[1]))[0] || null;
}

/** Rough time for defender d to reach carrier c (s). */
export function tti(d, c) {
  const dx = c.p[0] + c.v[0] * 0.3 - d.p[0], dy = c.p[1] + c.v[1] * 0.3 - d.p[1], L = len(dx, dy) || 1e-6;
  const v = PHY.vmax * dirFactor(d.hip, dx / L, dy / L);
  return Math.max(0, L - PHY.reach) / Math.max(2, v) + (inFront(d, c.p[0], c.p[1]) ? 0 : 0.5);
}

/**
 * C-DEF-CORNER-01 (Pete, 15 Dec 2026): the corner's angle depends on the space. The less room between the ruck and the
 * touchline on the side they corner to, the shallower the corner: full angle from space_m of room, down to min_share.
 */
export function cornerAngle(W, C, sd, x) {
  const K = (R['C-DEF-CORNER-01'] && R['C-DEF-CORNER-01'].settings) || {};
  const room = sd > 0 ? 50 - x : x, share = clamp(room / (K.space_m ?? 20), K.min_share ?? 0.3, 1);
  return (C.corner ?? 0) * share;
}
export function setDefence(opt = {}) {
  const C = { ...SET, ...opt, off: { ...SET.off, ...(opt.off || {}) } };
  return (W, me) => {
    const bp = ballPos(W), face = Math.atan2(bp[1] - me.p[1], bp[0] - me.p[0]);
    const style = C.style === 'zone' ? (bp[1] > 20 ? 'dominant' : 'light') : C.style;
    const to = (x, y, cap) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy), s = Math.min(cap ?? PHY.vmax, d * 3); return d < 0.02 ? { vx: 0, vy: 0, face, style } : { vx: dx / d * s, vy: dy / d * s, face, cap, style }; };
    // A system's own move that comes before everything else (e.g. the piston's second line), if any.
    if (C.pre) { const w = C.pre(W, me, { C, bp, face, to, style, roles: roles(W), marks: marks(W) }); if (w) return w; }
    // Cover (Pete, 14 Dec 2026): the neighbours of the toucher assume he is beaten. As the ball is lifted, the
    // policy's cover man commits on the space behind him: the other middle chases hard across, and/or the
    // touching-side link shuts in. They are the runner's triggers (C-ATT-READ-01).
    if (C.cover && W.ruck && W.half && me.onside && W.ruck.toucher) {
      const t0 = W.P[W.ruck.toucher], m0 = W.ruck.mark, R = roles(W), sideT = Math.sign(t0.p[0] - m0[0]) || 1;
      const mid = W.D.find(id => id !== t0.id && R[id] === 'M'), link = W.D.filter(id => R[id] === 'L').sort((a, b) => Math.abs(W.P[a].p[0] - t0.p[0]) - Math.abs(W.P[b].p[0] - t0.p[0]))[0];
      const mine = (me.id === mid && (C.cover === 'mid' || C.cover === 'both')) || (me.id === link && (C.cover === 'link' || C.cover === 'both'));
      const cc = W.carrier();
      if (mine && W.touches === W.ruck.n && (!cc || !W.D.includes(cc.id))) {
        const tgt = cc && cc.id !== W.half ? cc.p : [m0[0] + sideT * 0.5, m0[1] - 2];
        const dx = tgt[0] - me.p[0], dy = tgt[1] - me.p[1], d = len(dx, dy) || 1, v = Math.min(paceFor(W, C), me.id === mid ? (C.chaseSpeed ?? 7) : (C.shutSpeed ?? 5)); // the cover chases only as hard as this ruck's intensity
        if (d > 0.3) return { vx: dx / d * v, vy: dy / d * v, face: Math.atan2(dy, dx), style };
      }
    }
    // Offside: back to the line, facing the ball (L-ONSIDE-01). The toucher pulls his corner
    // towards the short side, hips to it, and flips if the ball goes the other way (C-DEF-CORNER-01).
    if (!me.onside) {
      if (W.ruck && W.ruck.toucher === me.id) {
        const left = W.D.filter(id => id !== me.id && W.P[id].p[0] < me.p[0]).length, right = W.D.length - 1 - left;
        const sd = left < right ? -1 : left > right ? 1 : Math.sign(25 - me.p[0]) || 1;
        const away = W.ball.state === 'hold' && Math.sign(bp[0] - me.p[0]) === -sd && Math.abs(bp[0] - me.p[0]) > 2;
        const a = (away ? 0 : cornerAngle(W, C, sd, W.ruck.mark[0])) * Math.PI / 180, dy = Math.max(0.5, me.p[1] - (W.onY - 0.3)); // no corner in the policy (Press): straight back, never NaN
        const w = to(me.p[0] + sd * Math.tan(a) * dy, W.onY - 0.3, C.toucherRetreat ?? C.retreat ?? undefined);
        return { ...w, face: away ? face : Math.atan2(-1, sd * Math.tan(a)) + Math.PI };
      }
      // Everyone corners (Pete, 14 Dec 2026): the touch is the trigger for the whole line to retire on the same
      // angle as the toucher, towards his corner, until they hit the line; then they decide whether to step in.
      if (W.ruck && W.ruck.toucher && C.corner > 0) {
        const t0 = W.P[W.ruck.toucher], m0 = W.ruck.mark;
        const left = W.D.filter(id => id !== t0.id && W.P[id].p[0] < m0[0]).length, right = W.D.length - 1 - left;
        const sd = left < right ? -1 : left > right ? 1 : Math.sign(25 - t0.p[0]) || 1;
        const a = cornerAngle(W, C, sd, m0[0]) * Math.PI / 180, dy = Math.max(0.5, me.p[1] - (W.onY - 0.3));
        const capC = C.brake != null ? Math.min(C.retreat ?? PHY.vmax, Math.sqrt(2 * C.brake * Math.max(0, me.p[1] - (W.onY - 0.3))) + 0.3) : C.retreat ?? undefined; // braking onto the line (see below)
        const w = to(zone(W, me, clamp(me.p[0] + sd * Math.tan(a) * dy, 1, 49)), W.onY - 0.3, capC); // C-DEF-ZONE-01: cornering, but not collapsing
        return { ...w, face: Math.atan2(-1, sd * Math.tan(a)) + Math.PI };
      }
      // Everyone else retires towards where he will stand once onside (squeezing in with the system), not straight back.
      let hx = me.p[0];
      if (C.slot) { const sl = C.slot(W, me, { C, bp, face, roles: roles(W), marks: marks(W), retiring: true }); if (sl) hx = sl.x; }
      else { const man = W.P[marks(W)[me.id]]; if (man) hx = man.p[0] + (bp[0] - man.p[0]) * 0.15; }
      hx = zone(W, me, hx);
      // A system may have its men brake as they reach the line (the wave, Pete 15 Dec 2026: arriving still moving back,
      // they couldn't come forward onto the next carrier): speed capped so they can stop on the line.
      const ty0 = W.onY - (C.overrun ? C.overrun(W, me) : 0.3), dRet = Math.max(0, me.p[1] - ty0);
      const capR = C.brake != null ? Math.min(C.retreat ?? PHY.vmax, Math.sqrt(2 * C.brake * dRet) + 0.3) : C.retreat ?? undefined;
      const w = to(hx, ty0, capR);
      // A system may have its far-offside men turn and run back (faster) instead of backing off facing the ball.
      if (C.turnRun != null && me.p[1] - W.onY > C.turnRun) return { ...w, face: Math.atan2(w.vy, w.vx) };
      return w;
    }
    if (me.mem.hes && W.t < me.mem.hes) return { vx: 0, vy: 0, face, style };
    // C-DEF-MIDALERT-01: an alert middle reads a pass into his channel (or to his own man) and goes to meet it.
    if (MA.on !== false && W.ball.state === 'air' && roles(W)[me.id] === 'M' && W.A.includes(W.ball.flight.to) && W.t - W.ball.flight.t0 >= PHY.react) {
      const f = W.ball.flight, r = W.P[f.to], mine = W.P[marks(W)[me.id]] === r || Math.abs(f.p1[0] - me.p[0]) < (MA.channel_m ?? 4);
      if (mine && len(f.p1[0] - me.p[0], f.p1[1] - me.p[1]) < (MA.range_m ?? 8) && f.p1[1] > me.p[1] && Math.abs(f.p1[0] - 25) < (MA.middle_m ?? 12)) {
        if (!me.mem.alert) { me.mem.alert = true; W.log('alert', { who: me.id, on: r.id }); }
        return to(f.p1[0], Math.min(f.p1[1] - PHY.reach, me.p[1] + 3));
      }
    }
    // C-DEF-CATCH-01 (Pete, 15 Dec 2026, the Standard v hold: their link tracked back while our link ran straight at him):
    // the pass is going to the man running at me and I'm the nearest defender in front of the catch: I step up to meet
    // it and make the touch as he catches, rather than backing off.
    if (CT.on !== false && W.ball.state === 'air' && W.A.includes(W.ball.flight.to) && W.t - W.ball.flight.t0 >= PHY.react) {
      const f = W.ball.flight, q = f.p1, dq = len(q[0] - me.p[0], q[1] - me.p[1]);
      const nearest = W.D.map(id => W.P[id]).filter(d => d.onside && d.down == null).sort((a, b) => len(q[0] - a.p[0], q[1] - a.p[1]) - len(q[0] - b.p[0], q[1] - b.p[1]))[0];
      if (nearest === me && q[1] > me.p[1] && dq < (CT.range_m ?? 7) && Math.abs(q[0] - me.p[0]) < (CT.channel_m ?? 3.5)) {
        if (!me.mem.catchStep) { me.mem.catchStep = true; W.log('read', { who: me.id, why: `the pass is to ${f.to}, running at him: he steps up to meet the catch` }); }
        return to(q[0], Math.min(q[1] - PHY.reach * 0.8, me.p[1] + (CT.up_m ?? 3)));
      }
    }
    const c = W.carrier();
    if (c) {
      // The touching middle is beaten most of the time (Pete, 14 Dec 2026): he is out of the next phase.
      if (W.ruck && W.ruck.beaten == null) W.ruck.beaten = W.rnd() < (C.toucherBeaten ?? RUCKS.toucher_beaten ?? 0.9);
      const out = W.ruck && W.ruck.beaten ? W.ruck.toucher : null;
      const on = W.D.map(id => W.P[id]).filter(d => d.onside && d.id !== out).map(d => ({ d, t: tti(d, c) })).sort((a, b) => a.t - b.t);
      // Commit: once a defender has bitten on this carrier he stays the biter until the ball moves on,
      // unless he is beaten or off his feet in the wrong place; nobody else takes the job off him.
      const bk = c.id + ':' + (W.ruck ? W.ruck.n : 0) + ':' + (W._bchg ?? 0);
      // C-DEF-LINKBITE-01 (Pete, 15 Dec 2026): a carrier sweeping across into the gap inside a link (between him and
      // the man inside him), running towards the link, is the link's: he bites in to stop him breaking the line,
      // which forces the pass to the man outside him. The man inside him is not the first man.
      if (!W._bite || W._bite.k !== bk) {
        let d0 = on[0] ? on[0].d.id : null;
        const lb = linkBiter(W, c); if (lb) d0 = lb;
        // C-DEF-ENGAGE-01 (Pete, 15 Dec 2026, the Standard v piston: their link tracked back the length of the pitch
        // in front of our near link): a carrier running in your channel, in front of you, is yours. The man he is
        // running at engages, unless the first man is already square in front of him.
        else { const own = channelMan(W, c), f0 = d0 && W.P[d0]; if (own && own.id !== d0 && !(f0 && f0.p[1] < c.p[1] && Math.abs(f0.p[0] - c.p[0]) < (EN.square_m ?? 1.5))) { d0 = own.id; W.log('read', { who: own.id, why: `${c.id} is running in his channel at him: he engages` }); } }
        W._bite = { k: bk, d: d0 };
      }
      let b = W._bite.d && W.P[W._bite.d];
      if (!b || !b.onside || c.p[1] < b.p[1] - 0.5) { W._bite.d = on[0] ? on[0].d.id : null; b = W._bite.d && W.P[W._bite.d]; }
      const firstI = on.findIndex(o => o.d === b);
      const first = firstI >= 0 ? on[firstI] : on[0], second = on.find(o => o !== first);
      // Go for him. If he is coming at you, get into his path: be where he will be when he reaches
      // your line, square to him, so he runs into your hands. If he is past you, turn and chase.
      const go = () => {
        const fc = Math.atan2(c.p[1] - me.p[1], c.p[0] - me.p[0]);
        const coming = c.v[1] < -1 && c.p[1] > me.p[1] + 0.3 && inFront(me, c.p[0], c.p[1]);
        if (coming && C.shoot) {
          // Shoot: go forward to meet him as early as possible, square, so he has no time to adjust (C-DUMP-01).
          // (Pete, 15 Dec 2026, the Standard v piston: their link missed the near link running across him towards our box)
          // the meeting point counts the carrier's run across as well as at him: the first point he can reach in time.
          let T = 0.2; for (let k = 1; k <= 25; k++) { const t = k * 0.1, px = c.p[0] + c.v[0] * t, py = c.p[1] + c.v[1] * t; T = t; if (len(px - me.p[0], py - me.p[1]) - PHY.reach <= PHY.vmax * 0.8 * Math.max(0, t - 0.15)) break; }
          return { ...to(c.p[0] + c.v[0] * T, c.p[1] + c.v[1] * T, PHY.vmax), face: fc };
        }
        if (coming) {
          const tY = (c.p[1] - me.p[1]) / -c.v[1];
          const tx = clamp(c.p[0] + c.v[0] * tY, 0.5, 49.5), ty = me.p[1] + Math.min(1.5, (c.p[1] - me.p[1]) * 0.3);
          const dx = tx - me.p[0], dy = ty - me.p[1], dd = len(dx, dy) || 1e-6;
          // Corner–shut, conservative (Pete, 15 Dec 2026): the shutting defender steps up and in but doesn't shoot
          // hard across: his pace is capped at shutPace, so a quick release can still beat him.
          const capS = C.shut && !C.shoot && W.ruck && W.ruck.toucher !== me.id ? paceFor(W, C) : Infinity;
          return { ...to(tx, ty, Math.min(capS, PHY.vmax * dirFactor(fc, dx / dd, dy / dd))), face: fc };
        }
        let T = 0.25;
        for (let k = 1; k <= 25; k++) { const t = k * 0.1, px = c.p[0] + c.v[0] * t, py = c.p[1] + c.v[1] * t; T = t; if (len(px - me.p[0], py - me.p[1]) - PHY.reach <= PHY.vmax * 0.7 * Math.max(0, t - 0.2)) break; }
        return to(c.p[0] + c.v[0] * T, c.p[1] + c.v[1] * T);
      };
      if (first && first.d === me) {
        if (!me.mem.bit) { me.mem.bit = true; me.mem.bitAt = W.t; W.log('bite', { who: me.id, on: c.id }); }
        // Line defence: hold your ground across his line and reach in late, when he is about level.
        // A credible wrap (a team-mate coming round close behind the carrier) makes the biter hesitate: he goes flat-footed (C-DUMP-01).
        if (!me.mem.wrapHes && !me.mem.alert && W.half !== c.id && len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < 5) { // an alert middle doesn't go flat-footed (C-DEF-MIDALERT-01)
          const wr = W.A.map(id => W.P[id]).find(a => a !== c && len(a.p[0] - c.p[0], a.p[1] - c.p[1]) < RUCKS.wrap_threat_m && a.p[1] >= c.p[1] - 0.5 && Math.abs(a.v[0]) > 2);
          if (wr) { me.mem.wrapHes = true; me.mem.hes = W.t + C.hesitate; W.log('hesitate', { who: me.id, on: c.id, wrap: wr.id }); return { vx: 0, vy: 0, face, style }; }
        }
        if (C.lateReach && W.half === c.id && c.p[1] - me.p[1] > 1.2 && inFront(me, c.p[0], c.p[1])) return to(c.p[0] + c.v[0] * 0.3, me.p[1]); // against a running dummy half only: show him the hole, reach in late (a touch on him is a turnover)
        return go();
      }
      // C-DEF-MIDALERT-01 (Pete, 15 Dec 2026, the 33 Backdoor v corner-hold): a middle stays alert to a carrier coming
      // into the middle of the pitch. If the carrier is his own man, or attacking his channel, and the first man is not
      // already on him, the middle steps up to meet him rather than standing off or getting back early.
      if (MA.on !== false && roles(W)[me.id] === 'M' && first && first.d !== me && inFront(me, c.p[0], c.p[1])) {
        const mine = W.P[marks(W)[me.id]] === c || Math.abs(c.p[0] - me.p[0]) < (MA.channel_m ?? 4);
        const dc = len(c.p[0] - me.p[0], c.p[1] - me.p[1]), firstOn = len(first.d.p[0] - c.p[0], first.d.p[1] - c.p[1]) < (MA.first_on_m ?? 2);
        if (mine && dc < (MA.range_m ?? 8) && !firstOn && Math.abs(c.p[0] - 25) < (MA.middle_m ?? 12)) { if (!me.mem.alert) { me.mem.alert = true; W.log('alert', { who: me.id, on: c.id }); } return go(); }
      }
      // ...and while the first man is on the carrier, a middle whose own man is in slip range holds him (on his inside
      // shoulder, at his own line) rather than coming across: he has to be there if the ball is slipped.
      if (MA.on !== false && roles(W)[me.id] === 'M' && first && first.d !== me) {
        const mm = W.P[marks(W)[me.id]];
        if (mm && mm !== c && len(mm.p[0] - c.p[0], mm.p[1] - c.p[1]) < (RT.slip_cover_m ?? 8) && mm.p[1] - c.p[1] < (MA.slip_depth_m ?? 3) && len(first.d.p[0] - c.p[0], first.d.p[1] - c.p[1]) < (MA.first_engaged_m ?? 4)) {
          const sd = Math.sign(c.p[0] - mm.p[0]) || 1; return { ...to(mm.p[0] + sd * (MA.inside_m ?? 0.8), Math.min(me.p[1] + 1, mm.p[1] - (MA.off_m ?? 3))), face: Math.atan2(mm.p[1] - me.p[1], mm.p[0] - me.p[0]) };
        }
      }
      if (second && second.d === me && len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < 7) {
        const f = first.d, beaten = !inFront(f, c.p[0], c.p[1]) || c.p[1] < f.p[1] - 0.3;
        if (beaten) { if (!me.mem.step) { me.mem.step = true; W.log('stepin', { who: me.id, for: f.id, on: c.id }); } return go(); }
        if (second.t - first.t < C.doubt && !me.mem.hesDone && !me.mem.alert) { me.mem.hesDone = true; me.mem.hes = W.t + C.hesitate; W.log('hesitate', { who: me.id, on: c.id }); return { vx: 0, vy: 0, face, style }; }
      }
      // A touch is about to be made: the rest may start getting back (C-DEF-RETIRE-01).
      // ...but not a man whose own attacker is in slip range of the carrier (Pete, 15 Dec 2026, the 33 Backdoor): he stays
      // to take him if the ball is slipped (C-DEF-RETIRE-01).
      const myMan = W.touches === 0 && RT.slip !== false ? W.P[marks(W)[me.id]] : null, slipRange = myMan && myMan !== c && len(myMan.p[0] - c.p[0], myMan.p[1] - c.p[1]) < (RT.slip_cover_m ?? 6) && myMan.p[1] - c.p[1] < (RT.slip_depth_m ?? 3);
      if (first && first.d !== me && first.t < C.imminentS && inFront(first.d, c.p[0], c.p[1]) && !slipRange && myMan !== c) {
        const ty = Math.max(0, c.p[1] + c.v[1] * first.t - 7); // where the next onside line will be
        if (me.p[1] > ty) {
          // They corner in anticipation (Pete, 14 Dec 2026): on the same angle the toucher will pull, towards the
          // short side (fewer defenders beside the carrier), not straight back.
          if (C.corner > 0) {
            const left = W.D.filter(id => id !== first.d.id && W.P[id].p[0] < c.p[0]).length, right = W.D.length - 1 - left;
            const sd = left < right ? -1 : left > right ? 1 : Math.sign(25 - c.p[0]) || 1, tn = Math.tan(cornerAngle(W, C, sd, c.p[0]) * Math.PI / 180);
            return { ...to(clamp(me.p[0] + sd * tn * (me.p[1] - ty), 1, 49), ty, C.retreat ?? undefined), face: Math.atan2(-1, sd * tn) + Math.PI };
          }
          return to(me.p[0], ty, C.retreat ?? undefined);
        }
      }
    }
    // A system's own shape (wave, piston, ...), if it has one for this moment.
    if (C.slot) { const s = C.slot(W, me, { C, bp, face, roles: roles(W), marks: marks(W) }); if (s) return { ...to(zone(W, me, s.x), s.y, s.cap), face: s.face ?? face }; }
    // Mark your man (C-DEF-MARK-01), standing in the gap on his inside, a step off the line;
    // after the release call, man up on him (C-DEF-CORNER-01).
    let man = W.P[marks(W)[me.id]];
    if (!man) return { vx: 0, vy: 0, face, style };
    // Shut in (corner-shut, squeeze): once onside, the open side each take the attacker inside their own,
    // leaving the outside man free. The open side is the side away from the toucher's corner.
    if (C.shut && W.ruck && W.ruck.toucher !== me.id) {
      const m0 = W.ruck.mark, t = W.P[W.ruck.toucher];
      const left = W.D.filter(id => id !== W.ruck.toucher && W.P[id].p[0] < m0[0]).length, right = W.D.length - 1 - left;
      const short = C.corner > 0 ? (left < right ? -1 : left > right ? 1 : Math.sign(25 - (t ? t.p[0] : 25)) || 1) : 0;
      const mySide = Math.sign(me.p[0] - m0[0]) || 1;
      if (short === 0 || mySide === -short) {
        const inside = W.A.map(id => W.P[id]).filter(a => a !== man && (Math.sign(a.p[0] - m0[0]) === mySide || Math.abs(a.p[0] - m0[0]) < 1) && Math.abs(a.p[0] - m0[0]) < Math.abs(man.p[0] - m0[0])).sort((a, b) => Math.abs(b.p[0] - m0[0]) - Math.abs(a.p[0] - m0[0]))[0];
        if (inside) man = inside;
      }
    }
    const sb = Math.sign(bp[0] - man.p[0]);
    const inner = W.A.map(id => W.P[id]).filter(a => a !== man && Math.sign(a.p[0] - man.p[0]) === sb && Math.abs(a.p[0] - man.p[0]) < 15).sort((a, b) => Math.abs(a.p[0] - man.p[0]) - Math.abs(b.p[0] - man.p[0]))[0];
    const gap = W.ruck && W.ruck.released ? 0 : C.gap;
    let x = inner && W.ball.who !== man.id ? man.p[0] + (inner.p[0] - man.p[0]) * gap : man.p[0] + sb * 0.5;
    // C-DEF-TOUCHLINE-01 (Pete, 15 Dec 2026): the touchline is an extra defender. Marking a man near it, he can
    // give more space on the outside and shade further infield: up to shade_m when his man is on the line,
    // nothing once his man is range_m or more from it.
    const TL = (R['C-DEF-TOUCHLINE-01'] && R['C-DEF-TOUCHLINE-01'].settings) || {}, tlD = Math.min(man.p[0], 50 - man.p[0]);
    if (TL.on !== false && tlD < (TL.range_m ?? 8) && Math.sign(25 - man.p[0]) === sb) x += sb * (TL.shade_m ?? 2) * (1 - tlD / (TL.range_m ?? 8));
    x = zone(W, me, x); // C-DEF-ZONE-01: own your channel
    const role = roles(W)[me.id], off = C.off[role] ?? 1;
    const out = Math.sign(me.p[0] - bp[0]) || 1, bladed = Math.PI / 2 - out * (C.blade * Math.PI / 180) * (role === 'M' ? 0.5 : 1);
    if (W.ball.state === 'ground') return { ...to(x, W.onY), face };
    // Conservative shut (Pete, 15 Dec 2026): shutting in, he steps up and in at shutPace, not flat out.
    const capH = C.shut && !C.shoot && W.ruck && W.ruck.toucher !== me.id ? paceFor(W, C) : PHY.vmax;
    if (C.hold) { const y = Math.min(W.onY + off, Math.max(W.onY, man.p[1] - C.meet)); return { ...to(x, y, capH), face: bladed }; }
    return to(x, clamp(man.p[1] - C.meet, 0, Math.max(me.p[1], man.p[1] - C.meet)), C.lineSpeed);
  };
}

/** Intensity (Pete, 15 Dec 2026): how hard the defence comes at this ruck, its cover chasing and its shut. Each
 *  policy has its own baseline range (C.paces, m/s; the corner-shut naturally harder than the corner-hold) and picks
 *  one at each ruck, so the attack sees different chances: holding off opens the outside, coming hard triggers the
 *  quick release. Without a range there is no cap. */
function paceFor(W, C) {
  if (!W.ruck) return PHY.vmax;
  if (W.ruck.pace == null) {
    const opts = C.paces && C.paces.length ? C.paces : (C.shutPace ? [C.shutPace] : [PHY.vmax]);
    W.ruck.pace = opts[Math.floor(W.rnd() * opts.length)];
    const lo = Math.min(...opts), hi = Math.max(...opts);
    W.log('intensity', { pace: W.ruck.pace, kind: W.ruck.pace >= PHY.vmax - 0.01 ? 'blitz' : W.ruck.pace === lo ? 'hold off' : W.ruck.pace === hi ? 'come hard' : 'step in' });
  }
  return Math.min(PHY.vmax, W.ruck.pace);
}
