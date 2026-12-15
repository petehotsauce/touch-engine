// Level 1 defensive systems, each a set of settings on the shared defence (set.js).
// Line systems from Touch Screen; the wave and the piston from the Lions playbook.
// The rule for each is in defences/<id>.md.
import R from '../rules.json' with { type: 'json' };
import { setDefence, ballPos, roles, marks, zone, linkBiter, inPlay } from './set.js';
import { len, clamp, PHY, inFront } from '../physics.js';

const S = id => (R[id] ? R[id].settings : {});
/** Which half of the line a defender belongs to (-1 left, +1 right), fixed from where he starts. */
const sideOf = (W, id) => { W._pside ??= {}; return (W._pside[id] ??= /^d[LR][MLW]$/.test(id) ? (id[1] === 'L' ? -1 : 1) : Math.sign(W.P[id].p[0] - 25) || 1); };

/** The ruck's toucher's other middle, the one who did not make the touch (the wave's sweeper). */
const otherMiddle = (W, roles) => {
  const t = W.ruck && W.ruck.toucher;
  if (!t || roles[t] !== 'M') return null;
  return W.D.find(id => id !== t && roles[id] === 'M') || null;
};


/** The toucher's corner side (the side with fewer defenders), as the shared set works it out. */
const cornerSide = (W) => {
  const t0 = W.ruck && W.P[W.ruck.toucher]; if (!t0) return 0;
  const m0 = W.ruck.mark, left = W.D.filter(id => id !== t0.id && W.P[id].p[0] < m0[0]).length, right = W.D.length - 1 - left;
  return left < right ? -1 : left > right ? 1 : Math.sign(25 - t0.p[0]) || 1;
};
const sideOfMark = (W, d) => Math.sign(d.p[0] - W.ruck.mark[0]) || 1;
/** Shut policy settings, shared by the variants built on it. */
const shutOpts = () => ({ shut: true, gap: S('D-SHUT-01').gap ?? 0.2, cover: S('D-SHUT-01').cover ?? null, shutPace: S('D-SHUT-01').shut_pace_ms ?? 3, paces: S('D-SHUT-01').intensity_ms ?? [2.5, 3.5, 8] });

/**
 * D-HILINK-01, high link (Jon MacDonald, Classroom): corner and shut, but once onside the shutting-side link gets 2 to 3 m
 * off the line in the passing lane between the ball and his own man, close enough to touch the inside runner; the
 * shutting-side wing sits in the lane between their link and wing. Once a runner other than the half has it, normal shut.
 */
const hilinkPre = (W, me, { bp, face, to, roles: R, marks: M }) => {
  const P = S('D-HILINK-01'); if (!W.ruck || !me.onside || W.touches !== W.ruck.n) return null;
  const c = W.carrier(); if (c && !W.D.includes(c.id) && c.id !== W.half) return null;
  const sd = cornerSide(W); if (!sd || sideOfMark(W, me) !== -sd) return null; // the shutting side only
  const man = W.P[M[me.id]]; if (!man) return null;
  if (R[me.id] === 'L') { const x = bp[0] + (man.p[0] - bp[0]) * (P.lane_share ?? 0.45); return { ...to(x, W.onY + (P.link_up_m ?? 2.5), P.link_ms ?? 5), face }; }
  if (R[me.id] === 'W') { const lk = W.A.map(a => W.P[a]).filter(a => a !== man && Math.sign(a.p[0] - bp[0]) === -sd).sort((a, b) => Math.abs(b.p[0] - bp[0]) - Math.abs(a.p[0] - bp[0]))[1];
    const x = lk ? lk.p[0] + (man.p[0] - lk.p[0]) * (P.wing_share ?? 0.6) : man.p[0]; return { ...to(x, W.onY + (P.wing_up_m ?? 1), P.link_ms ?? 5), face }; }
  return null;
};

/**
 * D-BRAVE-01, brave mid–brave link (Jon MacDonald): before the touch the middle opposite the carrier shoots (brave mid)
 * and the link beyond the other middle shoots on their other middle to stop the pass between them (brave link, not as
 * far up); the middle between them (pocket mid) stays near the line, 2 m off it. After the touch the pocket mid gets back
 * and holds 2 m off the line on the inside hole, ready to shut or chase; the brave link drops straight back.
 */
const bravePre = (W, me, { bp, face, to, roles: R }) => {
  const P = S('D-BRAVE-01'), c = W.carrier(); if (!c || W.D.includes(c.id)) return null;
  const mids = W.D.filter(id => R[id] === 'M').map(id => W.P[id]);
  if (W.touches === 0) {
    const brave = mids.slice().sort((a, b) => Math.abs(a.p[0] - c.p[0]) - Math.abs(b.p[0] - c.p[0]))[0], pocket = mids.find(m => m !== brave);
    if (!brave || !pocket) return null;
    const sd = Math.sign(pocket.p[0] - brave.p[0]) || 1, link = W.D.map(id => W.P[id]).find(d => R[d.id] === 'L' && Math.sign(d.p[0] - pocket.p[0]) === sd);
    if (me === pocket) return { ...to(clamp((c.p[0] + pocket.p[0]) / 2, 2, 48), Math.min(me.p[1] + 0.5, W.onY + (P.pocket_up_m ?? 2)), 4), face };
    if (me === link) { const other = W.A.map(a => W.P[a]).filter(a => a !== c).sort((a, b) => Math.abs(a.p[0] - pocket.p[0]) - Math.abs(b.p[0] - pocket.p[0]))[0];
      if (other) return { ...to(other.p[0] - sd * 0.5, Math.min(other.p[1] - (P.link_short_m ?? 2), c.p[1] - (P.link_behind_m ?? 1.5)), P.link_ms ?? 6), face }; }
    return null;
  }
  if (!W.ruck || W.touches !== W.ruck.n || !me.onside) return null;
  const t0 = W.P[W.ruck.toucher]; if (!t0 || R[me.id] !== 'M' || me === t0 || R[t0.id] !== 'M') return null;
  if (c.id !== W.half && len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < (P.engage_m ?? 4)) return null; // ball on him: defend
  const sd = cornerSide(W), x = W.ruck.mark[0] - sd * (P.inside_m ?? 2.5);
  return { ...to(x, W.onY + (P.pocket_up_m ?? 2), 4), face };
};

/**
 * D-SCOOPD-01, scoop defence (Jon MacDonald): the far middle is back onside when the half scoops. He does not shut
 * straight onto the scooper (that gives the offload 3 v 2): he steps into the lane between the scooper and his
 * nearest support to cut the pass, then shuts.
 */
const scoopPre = (W, me, { face, to, roles: R }) => {
  const P = S('D-SCOOPD-01'); if (!W.ruck || !me.onside || R[me.id] !== 'M' || me.id === W.ruck.toucher) return null;
  const c = W.carrier(); if (!c || W.D.includes(c.id) || c.id !== W.half || W.ball.state !== 'hold') return null;
  if (me.mem.scoopCut) return null;
  const sup = W.A.map(a => W.P[a]).filter(a => a !== c && a.p[1] >= c.p[1] - 1.5).sort((a, b) => len(a.p[0] - c.p[0], a.p[1] - c.p[1]) - len(b.p[0] - c.p[0], b.p[1] - c.p[1]))[0];
  if (!sup) return null;
  const lx = c.p[0] + (sup.p[0] - c.p[0]) * 0.5, ly = Math.min(c.p[1], sup.p[1]) - 1;
  if (len(lx - me.p[0], ly - me.p[1]) < (P.cut_m ?? 1.2)) { me.mem.scoopCut = true; return null; }
  return { ...to(lx, ly, P.cut_ms ?? 6), face };
};

/**
 * Midfield to line defence (Pete, 15 Dec 2026): a midfield system (piston, wave) hands over to the team's line defence
 * policy once the ball is within line_m of their try line, and stays there for the rest of the set.
 */
function toLine(P, mid) {
  const name = P.line_system; if (!name || !SYSTEMS[name]) return mid;
  const line = SYSTEMS[name].make();
  return (W, me) => {
    if (!W._lineD) {
      const c = W.carrier && W.carrier(), y = c ? c.p[1] : W.ball.pos ? W.ball.pos[1] : W.ruck ? W.ruck.mark[1] : 99;
      if (y < (P.line_m ?? 12)) { W._lineD = true; W.log('read', { who: me.id, why: `inside ${P.line_m ?? 12} m: into the line defence (${SYSTEMS[name].name})` }); }
    }
    return (W._lineD ? line : mid)(W, me);
  };
}
const EX = () => S('C-DEF-PISTON-EXPOSED-01');
const WDS = () => S('C-DEF-WIDTH-01');
function exposedSideOn(W, me, to, face) {
  const X = EX(); if (X.on === false || !me.onside) return null;
  const f = W.ball.state === 'air' ? W.ball.flight : null, c = f ? W.P[f.to] : W.ball.who && W.P[W.ball.who];
  if (!c || W.D.includes(c.id) || c.id === W.half) return null;
  // the swim: once he is side on, a pass out goes with him
  if (f && me.mem.sideOn && W.t - me.mem.sideOn < (X.hold_s ?? 3)) { const sd = me.mem.sideSd; if (Math.sign(f.p1[0] - me.p[0]) === sd || Math.abs(f.p1[0] - me.p[0]) < 3) return { ...to(f.p1[0] - sd * (X.inside_m ?? 0.7), f.p1[1] - 1, PHY.vmax), face, noReact: true }; }
  if (f) return null;
  const near = X.near_m ?? 9, ahead = me.p[1] - W.onY;
  if (!me.mem.sideOn && ahead < (X.up_m ?? 1.5)) return null;                       // he has come up
  const up = W.D.map(id => W.P[id]).filter(d => d.onside && d.down == null && d.p[1] - W.onY >= (X.up_m ?? 1.5) && len(d.p[0] - c.p[0], d.p[1] - c.p[1]) < near);
  const atk = W.A.map(id => W.P[id]).filter(a => !a.off && inPlay(W, a) && a.p[1] >= c.p[1] - 2 && len(a.p[0] - c.p[0], a.p[1] - c.p[1]) < (X.atk_m ?? 8));
  if (!up.includes(me) || up.sort((a, b) => len(a.p[0] - c.p[0], a.p[1] - c.p[1]) - len(b.p[0] - c.p[0], b.p[1] - c.p[1]))[0] !== me) return null;
  if (atk.length < up.length + 1 || atk.length < 2) { me.mem.sideOn = null; return null; }
  // the outside option: the side the ball is going (his run, else away from the ruck)
  const m = W.ruck ? W.ruck.mark : c.p, sd = Math.abs(c.v[0]) > 1 ? Math.sign(c.v[0]) : (Math.sign(c.p[0] - m[0]) || 1);
  const o = atk.filter(a => a !== c && Math.sign(a.p[0] - c.p[0]) === sd).sort((a, b) => Math.abs(a.p[0] - c.p[0]) - Math.abs(b.p[0] - c.p[0]))[0];
  if (!o || sd * (o.p[0] - me.p[0]) < (X.outside_m ?? 1)) return null;           // the option is outside him: two on him
  // ...and nobody else can take him: no other defender between the carrier and him, or near him, within reach in depth
  const cover = W.D.map(id => W.P[id]).filter(d => d !== me && d.onside && d.down == null && Math.abs(o.p[1] - d.p[1]) < (X.cover_depth_m ?? 6) && (sd * (d.p[0] - c.p[0]) > 0 && sd * (d.p[0] - o.p[0]) < (X.cover_out_m ?? 3)));
  if (cover.length) { me.mem.sideOn = null; return null; }
  if (!me.mem.sideOn) W.log('read', { who: me.id, why: `too exposed (${atk.length} attackers v ${up.length} up): side on between ${c.id} and ${o.id}` });
  me.mem.sideOn = W.t; me.mem.sideSd = sd;
  if (len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < (X.take_m ?? 2)) return null;      // he's on me: make the touch
  const tx = c.p[0] + sd * Math.min(X.shade_m ?? 2, 0.4 * Math.abs(o.p[0] - c.p[0])), ty = Math.min(me.p[1], c.p[1] - (X.gap_m ?? 2.5));
  return { ...to(tx, ty, X.speed_ms ?? 4), face: Math.atan2(c.p[1] - me.p[1], (c.p[0] + o.p[0]) / 2 - me.p[0]), noReact: true };
}
export const SYSTEMS = {
  // Line defence: four core policies (D-LINE-*, Pete 14 Dec 2026), each a setting or two on the shared base.
  // Corner-hold (D-HOLD-01): toucher pulls his corner; the open side hold in the gaps.
  hold: { name: 'Corner–hold', make: () => setDefence({ cover: S('D-HOLD-01').cover ?? null, paces: S('D-HOLD-01').intensity_ms ?? [2, 3, 4.5] }) },
  // Corner-shut (D-SHUT-01): toucher pulls his corner; the open side get onside, then shut in on the man inside their own.
  shut: { name: 'Corner–shut', make: () => setDefence({ shut: true, gap: S('D-SHUT-01').gap ?? 0.2, cover: S('D-SHUT-01').cover ?? null, shutPace: S('D-SHUT-01').shut_pace_ms ?? 3, paces: S('D-SHUT-01').intensity_ms ?? [2.5, 3.5, 8] }) },
  // Squeeze (D-SQUEEZE-01): nobody pulls a corner; the long side each take the man inside their own; the far winger is free.
  squeeze: { name: 'Squeeze', make: () => setDefence({ shut: true, corner: 0, gap: S('D-SQUEEZE-01').gap ?? 0.2, cover: S('D-SQUEEZE-01').cover ?? null, paces: S('D-SQUEEZE-01').intensity_ms ?? [2.5, 3.5, 6] }) },

  // Jon MacDonald's line defences (Classroom), as variants of corner–shut.
  hilink: { name: 'High link', make: () => setDefence({ ...shutOpts(), pre: hilinkPre }) },
  brave: { name: 'Brave mid–brave link', make: () => setDefence({ ...shutOpts(), pre: bravePre }) },
  scoopd: { name: 'Scoop defence', make: () => setDefence({ ...shutOpts(), pre: scoopPre }) },

  // D-CHANNEL-01: the link stands high in the channel between our link and middle.
  channel: { name: 'Channel (corner–hold)', make: () => setDefence({ off: { L: S('D-CHANNEL-01').link_off_m ?? 4 }, paces: S('D-HOLD-01').intensity_ms ?? [2, 3, 4.5] }) },

  // D-PRESS-01: take control of the 7 m: come up to make the touch beyond it.
  press: { name: 'Press (corner–shut)', make: () => setDefence({ hold: false, lineSpeed: S('D-PRESS-01').line_speed_ms ?? 4, meet: 1.0, style: 'dominant', lateReach: false, shoot: true, shut: true, gap: 0.2, paces: S('D-PRESS-01').intensity_ms ?? [4, 6, 8] }) },

  // D-MANON-01: man-on: stand on your man, not in the gap.
  // Man on (D-MANON-01): everyone, toucher included, retires straight back and marks the man in front.
  manon: { name: 'Man on', make: () => setDefence({ gap: 0, corner: 0, off: { M: 1.5, L: 2, W: 3 }, cover: S('D-MANON-01').cover ?? 'mid', paces: S('D-MANON-01').intensity_ms ?? [2.5, 4, 6] }) },

  // D-WAVE-01 (Lions): the line retires together and rolls up together; the man opposite the ball
  // goes slightly ahead to make the touch, the rest follow in a shallow curve marking their own
  // man; nobody shoots past the line. Slow getting back. One middle sweeps behind.
  wave: {
    name: 'Wave', make: (over = {}) => {
      const P = { ...S('D-WAVE-01'), ...over };
      // The line is shaped on the ball, not on the attackers (Pete): the middles either side of it, the links
      // outside them, the wingers keeping their width (but no wider than their man).
      // Getting back (Pete, 14 Dec 2026): each man goes back between 7 and 7.5 m, as some overrun the line.
      const ov = (W, me) => { const k = (W.ruck ? W.ruck.n : 0) * 131 + me.id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), (W.seed || 1) * 7) ; const r = ((Math.sin(k) * 10000) % 1 + 1) % 1; return (P.overrun_min_m ?? 0) + r * ((P.overrun_max_m ?? 0.5) - (P.overrun_min_m ?? 0)); };
      const waveX = (W, me, bp, man) => {
        const r = roles(W)[me.id], sd = sideOf(W, me.id);
        // C-DEF-WIDTH-01 (Pete, 15 Dec 2026): with the ball near a touchline the touchline is a defender; the point and
        // the wing cover that corner, and the middles and links shape on a ball no nearer the touchline than edge_m, so
        // the line keeps its width instead of five men piling into a third of the pitch.
        const E = WDS().shape_edge_m ?? 18, bx0 = clamp(bp[0], E, 50 - E);
        if (r === 'M') return clamp(bx0 + sd * (P.mid_x_m ?? 1.5), 2, 48);
        if (r === 'L') return clamp(bx0 + sd * (P.link_x_m ?? 6.5), 2, 48);
        const edge = sd < 0 ? 0 : 50, band = P.winger_band_m ?? 10, x = man ? man.p[0] + (bp[0] - man.p[0]) * 0.1 : me.p[0];
        return sd < 0 ? clamp(x, 3, band) : clamp(x, 50 - band, 47);
      };
      const wave = setDefence({
        hold: false, style: 'dominant', lateReach: false, retreat: P.retreat_ms ?? 3.4, toucherRetreat: P.toucher_retreat_ms ?? null, brake: P.brake_ms2 ?? null,
        overrun: ov,
        // Pete, 14 Dec 2026: the man opposite the ball is the furthest forward and makes the touch; the men
        // either side tuck in behind him in the curve and don't bite (a drive through the middle channel is
        // the middle's: he recovers and makes the next one). Only the man opposite goes to the ball.
        pre: (W, me, o) => (P.point ?? true) ? pointPre(W, me, o) : linePre(W, me, o),
        slot: (W, me, o) => wslot(W, me, o),
      });
      // Jon's point defence (Classroom, 'Midfield defence - Point Defence'; Pete, 15 Dec 2026: the wave should hold six
      // phases of a weave). One man, opposite the ball, goes forward at a quick jog to make the touch: the point. The
      // rest stay flat and tight a few metres behind him, on their toes, sliding with the ball, so they are ready to step
      // up if it is passed away; they only drop when the touch is certain. On a pass the old point drops back into the line
      // and the man opposite the receiver becomes the point.
      function pointPre(W, me, { bp, face, to, roles, marks }) {
        const c = W.carrier(); if (!c || W.D.includes(c.id) || !me.onside) return null;
        const key = c.id + ':' + (W.ruck ? W.ruck.n : 0) + ':' + (W._bchg ?? 0);
        const cand = W.D.filter(id => W.P[id].onside && W.P[id].down == null);
        const pickPt = () => { const mids = cand.filter(id => roles[id] === 'M'), mx = mids.length ? Math.min(...mids.map(id => Math.abs(W.P[id].p[0] - c.p[0]))) : 99;
          return cand.filter(id => roles[id] === 'M' || Math.abs(W.P[id].p[0] - c.p[0]) < mx - (P.mid_pref_m ?? 3)).sort((a, b) => Math.abs(W.P[a].p[0] - c.p[0]) - Math.abs(W.P[b].p[0] - c.p[0]))[0]; };
        if (!W._wpt || W._wpt.k !== key || !cand.includes(W._wpt.d) || c.p[1] < W.P[W._wpt.d].p[1] - 0.5) { const lb = linkBiter(W, c); W._wpt = { k: key, d: lb && cand.includes(lb) ? lb : pickPt() }; } // C-DEF-LINKBITE-01: the sweeper is the link's
        const pt = W._wpt.d && W.P[W._wpt.d]; if (!pt) return null;
        const dC = len(c.p[0] - me.p[0], c.p[1] - me.p[1]);
        if (pt === me) {
          W._bite = { k: (W._bite && W._bite.k) || key, d: me.id, at: W.t };
          // Close: go and make it. Else a quick jog into his path, just ahead of the line.
          if (dC < (P.point_close_m ?? 3.5)) return { ...to(c.p[0] + c.v[0] * 0.25, c.p[1] + c.v[1] * 0.25, PHY.vmax), face };
          const ty = Math.max(W.onY, Math.min(c.p[1] - (P.opp_meet_m ?? 1.0), me.p[1] + (P.opp_ahead_m ?? 3)));
          return { ...to(c.p[0] + c.v[0] * (P.opp_lead_s ?? 0.3), ty, P.opp_speed_ms ?? 5), face };
        }
        // He runs at me: defend normally.
        if (Math.abs(me.p[0] - c.p[0]) < (P.tuck_engage_m ?? 1.2) && dC < 2.5) return null;
        const man = W.P[marks[me.id]]; if (!man) return null;
        const x = waveX(W, me, [c.p[0], c.p[1]], man);
        // The touch is certain (the point is on him): drop now, towards where the next onside line will be.
        const dP = len(c.p[0] - pt.p[0], c.p[1] - pt.p[1]);
        if (dP < (P.drop_when_m ?? 1.6) && inFront(pt, c.p[0], c.p[1])) return { ...to(x, c.p[1] - 7 - 0.3, P.retreat_ms ?? 5), face };
        // Flat and tight a few metres behind the point, never behind the onside line, never past his own man.
        const y = Math.max(W.onY, Math.min(pt.p[1] - (P.line_back_m ?? 2.5) - (P.curve ?? 0.3) * Math.abs(x - pt.p[0]) * 0.3, man.p[1] - 1.5));
        return { ...to(x, y, P.line_speed_ms ?? 3.5), face };
      }
      function linePre(W, me, { bp, face, to, roles, marks }) {
          const c = W.carrier(); if (!c || W.D.includes(c.id) || !me.onside) return null;
          // The man opposite: a middle while the ball is in the middle channel (the toucher once he is back
          // onside, else the other middle); a link only when the carrier is out in the link's channel.
          const mids = W.D.filter(id => roles[id] === 'M' && W.P[id].onside), mx = mids.length ? Math.min(...mids.map(id => Math.abs(W.P[id].p[0] - c.p[0]))) : 99;
          const pool = W.D.filter(id => W.P[id].onside && (roles[id] === 'M' || Math.abs(W.P[id].p[0] - c.p[0]) < mx - (P.mid_pref_m ?? 3)));
          const opp = pool.sort((a, b) => Math.abs(W.P[a].p[0] - c.p[0]) - Math.abs(W.P[b].p[0] - c.p[0]))[0];
          if (!opp) return null;
          if (opp === me.id) {
            // The man opposite: slightly ahead of the line, into the carrier's path, square, to make the touch.
            W._bite = { d: me.id, at: W.t };
            const ty = Math.max(W.onY, Math.min(c.p[1] - (P.opp_meet_m ?? 1.0), me.p[1] + (P.opp_ahead_m ?? 3)));
            return { ...to(c.p[0] + c.v[0] * (P.opp_lead_s ?? 0.3), ty, P.opp_speed_ms ?? 5), face };
          }
          // Snipe (Pete, 14 Dec 2026): after two touches the man next to the one opposite (a link or the other
          // middle) may come in from the side at the carrier for relief. Risky: it leaves his space open.
          const sn = P.snipe_after;
          if (sn != null && W.touches >= sn && W.touches < (P.snipe_until ?? 99)) {
            const nb = W.D.filter(id => id !== opp && W.P[id].onside && (roles[id] === 'M' || roles[id] === 'L')).sort((a, b) => Math.abs(W.P[a].p[0] - c.p[0]) - Math.abs(W.P[b].p[0] - c.p[0]))[0];
            if (nb === me.id) return { ...to(c.p[0] + c.v[0] * 0.3, c.p[1] + c.v[1] * 0.3 - 0.5, P.snipe_speed_ms ?? 7), face };
          }
          if (otherMiddle(W, roles) === me.id && roles[opp] !== 'M') return null;
          const man = W.P[marks[me.id]], o = W.P[opp]; if (!man) return null;
          const dx = Math.abs(me.p[0] - c.p[0]);
          if (dx < (P.tuck_engage_m ?? 1.2) && len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < 2.5) return null; // he runs at me: defend normally
          const x0 = waveX(W, me, bp, man), x = x0 + (o.p[0] - x0) * (P.tuck_in ?? 0);
          const y = Math.max(W.onY, Math.min(o.p[1] - (P.tuck_back_m ?? 1) - (P.curve ?? 0.3) * Math.abs(x - o.p[0]), man.p[1] - 1.5));
          return { ...to(x, y, P.line_speed_ms ?? 3.5), face };
      }
      function wslot(W, me, { bp, roles, marks }) {
          if (W.ball.state === 'ground') { const m = W.P[marks[me.id]]; return m ? { x: waveX(W, me, bp, m), y: Math.max(0, W.onY - ov(W, me)) } : null; } // set around the ball, where he got back to
          // The sweeper: the middle who did not make the touch sits behind the line, off the ruck on the side away from the toucher.
          if (otherMiddle(W, roles) === me.id && W.ruck) {
            const t = W.P[W.ruck.toucher], sd = Math.sign(W.ruck.mark[0] - (t ? t.p[0] : 25)) || 1;
            return { x: clamp(W.ruck.mark[0] + sd * (P.sweep_x_m ?? 4.5), 2, 48), y: Math.max(0, W.onY - (P.sweep_back_m ?? 3)) };
          }
          const man = W.P[marks[me.id]]; if (!man) return null;
          const wx = waveX(W, me, bp, man), curve = (P.curve ?? 0.3) * Math.abs(wx - bp[0]);
          return { x: wx, y: clamp(bp[1] - (P.meet_m ?? 4.5) - curve, W.onY, Math.max(W.onY, man.p[1] - 1.5)), cap: P.line_speed_ms ?? 3.5 };
      }
      return toLine(P, wave);
    },
  },

  // D-PISTON-01 (Lions 4-2, as Pete describes it, 14 Dec 2026): every other man in the line goes up,
  // e.g. LW LM RL, then LL RM RW on the next touch. The middle opposite the ball carrier and the link on
  // the far side shoot as the dummy half lifts the ball; the winger on the middle's side steps up and in
  // a little. The other three are the next line, set on the onside line. On the first and third touches
  // the near link goes up too, to cover the attack's box. After the third touch the line goes flat.
  piston: {
    name: '4-2 piston',
    // A drive starts like a ruck (Pete, 15 Dec 2026): the first shooters are already set on the line, the middle nearer
    // the ball 1 m off it and the far link 3.5 m off it on the other side, squeezed in on the slip ball.
    startAt: (pos, bx, over = {}) => {
      const P = { ...S('D-PISTON-01'), ...over }; if (P.first_set === false) return pos;
      const near = Math.abs(pos.dLM[0] - bx) <= Math.abs(pos.dRM[0] - bx) ? -1 : 1, mid = near < 0 ? 'dLM' : 'dRM', link = near < 0 ? 'dRL' : 'dLL';
      const out = { ...pos, [mid]: [bx + near * (P.mid_x_m ?? 1), pos[mid][1]] };
      if ((P.players ?? 3) >= 2) out[link] = [bx - near * (P.link_x_m ?? 3.5), pos[link][1]];
      return out;
    },
    make: (over = {}) => {
      const P = { ...S('D-PISTON-01'), ...over };
      const side = sideOf;
      const plan = (W, bp) => {
        const key = W.ruck ? W.ruck.n : 0;
        if (W._pis && W._pis.key === key) return W._pis;
        const R = roles(W), mark = W.ruck ? W.ruck.mark : bp;
        const of = (r, sd) => W.D.find(id => R[id] === r && side(W, id) === sd);
        // Which half goes: on the first touch the side whose middle is nearer the ball; then they alternate.
        let sd;
        if (!W._pis) { const l = of('M', -1), r = of('M', 1); sd = Math.abs(W.P[l].p[0] - mark[0]) <= Math.abs(W.P[r].p[0] - mark[0]) ? -1 : 1; }
        else sd = -W._pis.sd;
        const phase = key + 1, extra = (P.extra_link_touches ?? [1, 3]).includes(phase);
        // Piston size (Jon): 1 = the middles take turns; 2 = a middle and the far link (runner and wrapper); 3 = plus the
        // winger on the middle's side (runner, wrapper and inside ball).
        const n = P.players ?? 3;
        const shooters = [of('M', sd), n >= 2 ? of('L', -sd) : null, extra && n >= 3 ? of('L', sd) : null].filter(Boolean);
        W._zoneBall = { n: key, ids: shooters.slice(0, 2) }; // C-DEF-ZONE-01: the middle and the far link are the ball pair; any other shooter holds a channel
        return (W._pis = { key, sd, mark, shooters: new Set(shooters), stepper: n >= 3 ? of('W', sd) : null, phase });
      };
      // Wingers keep their width (Pete): they hold within winger_band_m of their touchline unless the ball
      // carrier is close to them, so they never get drawn into the ruck.
      const wingGuard = (W, me, { bp, face, to }, up = P.winger_off_m ?? 2) => {
        if (roles(W)[me.id] !== 'W' || !me.onside) return null;
        const sd = side(W, me.id), edge = sd < 0 ? 0 : 50, c = W.carrier && W.carrier();
        if (c && !W.D.includes(c.id) && Math.abs(c.p[0] - me.p[0]) < (P.winger_engage_m ?? 7)) return null; // his man or the ball is on him: defend normally
        const band = P.winger_band_m ?? 10, x = clamp(me.p[0], Math.min(edge, edge - sd * band), Math.max(edge, edge - sd * band));
        let xs = clamp(x, sd < 0 ? 3 : 50 - band, sd < 0 ? band : 47);
        // Jon (Pistons, 'Get tight!'): the wings about 20 m apart, 25 at most: no further than wing_ball_m from the ball.
        xs = zone(W, me, xs); // C-DEF-ZONE-01, then Jon's width limit
        if (P.wing_ball_m != null) xs = clamp(xs, bp[0] - P.wing_ball_m, bp[0] + P.wing_ball_m);
        return { ...to(xs, W.onY + up), face };
      };
      // After the third touch: a conservative flat line. Everyone gets back square and holds; nobody shoots.
      const flat = setDefence({ turnRun: P.turn_run_m ?? null, hold: true, shoot: false, lateReach: false, style: 'dominant', off: { M: P.flat_off_m ?? 0, L: P.flat_off_m ?? 0, W: (P.flat_off_m ?? 0) + 1 }, gap: P.flat_gap ?? 0.5, pre: (W, me, o) => {
        const g = wingGuard(W, me, o); if (g) return g;
        // Conservative: only the man on the ball (the biter) goes forward; the rest sit a few metres behind
        // the onside line, so they are nearly onside again when the next touch is made.
        const c = W.carrier(); if (!c || W.D.includes(c.id) || (W._bite && W._bite.d === me.id)) return null;
        if (c.p[1] - W.onY < (P.flat_drop_m ?? 6)) return null; // touch coming: the shared set drops the others early (legal once it is imminent)
        if (Math.abs(c.p[0] - me.p[0]) < (P.flat_engage_m ?? 2.5) && len(c.p[0] - me.p[0], c.p[1] - me.p[1]) < 4) return null;
        const man = W.P[marks(W)[me.id]], x = zone(W, me, man ? man.p[0] + (o.bp[0] - man.p[0]) * (P.squeeze ?? 0.3) : me.p[0]);
        return { ...o.to(x, Math.max(0, W.onY - (P.flat_depth_m ?? 3))), face: o.face };
      } });
      const piston = setDefence({
        turnRun: P.turn_run_m ?? null, style: 'dominant', lateReach: false, shoot: true,
        pre: (W, me, { bp, face, to }) => {
          const pl = plan(W, bp), m = pl.mark, v = P.shoot_speed_ms ?? 8, my = side(W, me.id);
          const ground = W.ball.state === 'ground';
          // The engaged side's winger: up and in a little, to take away the space his link leaves.
          if (me.id === pl.stepper) {
            if (!me.onside) return null;
            // Pete, 15 Dec 2026: the winger goes forward with his middle and the far link (two lines, one of each
            // position in each). He sets on the onside line at his width, goes on the half's hands with them and
            // comes up on the outside man on his side, taking away the last pass; the touch is his only if the
            // carrier comes to him.
            if (P.winger_shoot ?? true) {
              const sd = side(W, me.id), edge = sd < 0 ? 0 : 50, band = P.winger_band_m ?? 10;
              const R = roles(W), A = W.A.filter(id => W.P[id] && !W.P[id].off).map(id => W.P[id]);
              const out = A.filter(a => Math.sign(a.p[0] - m[0]) === sd).sort((a, b) => sd * (b.p[0] - a.p[0]))[0];
              const wx = zone(W, me, clamp(edge - sd * (band + (P.winger_in_m ?? 1.5)), 3, 47)); // up and in a little (Pete, 14 Dec), not out on the winger
              if (ground) return { ...to(wx, W.onY), face, noReact: true };
              const c = W.ball.who && W.P[W.ball.who];
              if (c && !W.D.includes(c.id) && Math.abs(c.p[0] - me.p[0]) < (P.winger_engage_m ?? 7)) return null; // the ball is on him: defend normally
              const ty = out ? Math.max(W.onY, out.p[1] - (P.winger_gap_m ?? 2)) : W.onY + (P.winger_up_m ?? 2);
              return { ...to(wx, ty, P.winger_shoot_ms ?? 6), face, noReact: true };
            }
            const edge = side(W, me.id) < 0 ? 0 : 50, x = clamp(edge - side(W, me.id) * (P.winger_band_m ?? 10) + -side(W, me.id) * (P.winger_in_m ?? 1.5), 3, 47), y = ground ? W.onY : W.onY + (P.winger_up_m ?? 2);
            return { ...to(x, y, P.winger_speed_ms ?? 4), face, noReact: true };
          }
          // At the pick, a shooter who isn't back onside yet is replaced by the nearest onside middle or link.
          if (!ground && !pl.fixed && (P.swap_offside ?? true)) {
            pl.fixed = true; const R = roles(W);
            for (const id of [...pl.shooters]) if (!W.P[id].onside) {
              const sub = W.D.filter(q => (R[q] === 'M' || R[q] === 'L') && W.P[q].onside && !pl.shooters.has(q)).sort((a, b) => Math.abs(W.P[a].p[0] - m[0]) - Math.abs(W.P[b].p[0] - m[0]))[0];
              if (sub) { pl.shooters.delete(id); pl.shooters.add(sub); }
            }
          }
          if (!pl.shooters.has(me.id)) {
            // The next line (Pete, 15 Dec 2026): its winger sits on the onside line with his middle and link.
            return wingGuard(W, me, { bp, face, to }, (P.winger_shoot ?? true) ? (P.next_winger_off_m ?? 0) : undefined);
          }
          const r = roles(W)[me.id], off = r === 'M' ? (P.mid_x_m ?? 1) * my : (P.link_x_m ?? 3.5) * my;
          const sx = zone(W, me, clamp(m[0] + off, 2, 48));
          if (ground && W.ruck) {
            // Set on the onside line either side of the ruck, square, watching the half; go on his hands.
            const h = W.ruck.half && W.P[W.ruck.half];
            const go = me.onside && h && len(h.p[0] - m[0], h.p[1] - m[1]) <= (P.go_m ?? 1.5) && W.t >= W.ruck.rollAt - (P.go_early_s ?? 0.4);
            if (go) return { vx: clamp((sx - me.p[0]) * 3, -v, v), vy: me.p[1] < W.onY - 0.3 ? Math.min(v, (W.onY - 0.2 - me.p[1]) / Math.max(0.05, W.ruck.rollAt - W.t)) : 0, face: Math.PI / 2, noReact: true };
            const ly = Math.max(0, W.onY - (P.load_back_m ?? 0)), lw = to(sx, ly);
            // Well offside: turn and run back to the line, then turn square (faster than backing off).
            const far = me.p[1] - ly > (P.load_turn_m ?? 2);
            return { ...lw, face: far ? Math.atan2(lw.vy, lw.vx) : Math.PI / 2, noReact: true };
          }
          if (!me.onside) return null;
          // C-DEF-PISTON-EXPOSED-01 (Pete, 15 Dec 2026): break the pattern when too exposed. A shooter who has come up
          // and finds more attackers around the ball than defenders up with him doesn't keep shooting: he gets side on
          // between the carrier and the outside option, covering the carrier, and swims out to the receiver if he passes.
          { const ex = exposedSideOn(W, me, to, face); if (ex) return ex; }
          // Shoot: the middle at the ball, the links at the first receivers on their side.
          const half = W.half && W.P[W.half], aim = r === 'M' ? 0.4 * my : (P.link_aim_m ?? 1.5) * my;
          if (W.ball.state === 'air') { const f = W.ball.flight; return { ...to(zone(W, me, f.p1[0] + aim), f.p1[1] - 1.0, v), face, noReact: true }; }
          {
            const c = W.ball.who && W.P[W.ball.who];
            if (c && !W.D.includes(c.id)) {
              // First touch (Pete, 15 Dec 2026): the slip inside to the other middle mustn't beat the piston. The middle
              // stepping up covers both (aims a little inside the carrier, towards his pass), and the far link squeezes in
              // to cover that pass.
              if (W.touches === 0 && (P.first_cover ?? true)) {
                const toward = r === 'M' ? (Math.sign(25 - c.p[0]) || my) : my; // the middle: the pass back towards the middle; the link: the pass to his side
                const opt = W.A.map(q => W.P[q]).filter(a => a !== c && !a.off && Math.sign(a.p[0] - c.p[0]) === toward).sort((a, b) => len(a.p[0] - c.p[0], a.p[1] - c.p[1]) - len(b.p[0] - c.p[0], b.p[1] - c.p[1]))[0];
                if (opt) {
                  // A carrier dragging away from that pass (the weave) is just a carrier: the middle goes at him.
                const away = Math.sign(c.v[0]) === -Math.sign(opt.p[0] - c.p[0]) && Math.abs(c.v[0]) > 1;
                if (away && r !== 'M') return null; // the far link: no slip coming, back to his own man
                // The carrier is past (or level with) the middle who stepped up: everyone goes at him.
                const sm = [...pl.shooters].map(q => W.P[q]).find(q => roles(W)[q.id] === 'M');
                const beat = sm && sm !== me && (c.p[1] < sm.p[1] + (P.first_beat_m ?? 0.8) || sm.diving);
                if (!beat) {
                const k = r === 'M' ? (away ? 0 : (P.first_mid_cover ?? 0.25)) : (P.first_link_lane ?? 0.55);
                  const tx = c.p[0] + (opt.p[0] - c.p[0]) * k, ty = c.p[1] + (opt.p[1] - c.p[1]) * k - (r === 'M' ? 0.5 : 1.0);
                  if (r === 'M') return { ...to(tx, ty, v), face };
                  // Squeeze across, level with the middle who stepped up, not up into their line.
                  const ty2 = sm ? Math.min(ty, sm.p[1] + (P.first_link_up_m ?? 0.5)) : ty;
                  const dx = tx - me.p[0], dy = ty2 - me.p[1], dd = len(dx, dy) || 1, sp = Math.min(P.first_link_ms ?? 7, dd * 3);
                  return { vx: dx / dd * sp, vy: dy / dd * sp, face, noReact: true };
                }
                }
              }
            }
          }
          if (half && W.ball.who === half.id) return { ...to(sx, half.p[1] - 1.5, v), face, noReact: true };
          const c = W.ball.who && W.P[W.ball.who];
          if (c && !W.D.includes(c.id)) {
            // Shoot through him: full speed at where he will be, no easing off, so the touch is square (C-DUMP-01).
            const lead = P.shoot_lead_s ?? 0.3, tx = zone(W, me, c.p[0] + c.v[0] * lead + aim), ty = c.p[1] + c.v[1] * lead - 0.5, dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1;
            return !P.shoot_through ? { ...to(tx, ty, v), face } : { vx: dx / d * v, vy: dy / d * v, face, style: 'dominant' };
          }
          return null;
        },
        // Everyone else (the next line): set on the onside line, squeezed towards the ruck.
        slot: (W, me, { bp, marks }) => {
          if (W.touches >= (P.flat_after_touch ?? 3) || W._pisFlat) return null;
          const man = W.P[marks[me.id]]; if (!man) return null;
          return { x: man.p[0] + (bp[0] - man.p[0]) * (P.squeeze ?? 0.3), y: Math.max(0, W.onY - (P.next_depth_m ?? 0)) };
        },
      });
      // Pistons broken (Jon; Pete, 15 Dec 2026): a touch made by a man who was not one of that phase's shooters is a touch
      // on the second line. Nobody is left onside and set to shoot at the next runner, so the line goes flat at once:
      // the links hold back, the middles recover.
      const broken = W => {
        if (P.broken_flat === false || W._pisSeen === W.touches) return !!W._pisFlat;
        W._pisSeen = W.touches;
        const e = [...W.events].reverse().find(x => x.k === 'touch');
        if (e && W._pis && W.touches >= (P.broken_from_touch ?? 2) && !W._pisFlat) {
          // The next shooters are the middle and far link who did not go up last time. If the touch came so far on that
          // the middle is still well offside (more than he can make up before the ball is played), he cannot be set to
          // shoot: the pistons are broken.
          const R = roles(W), sd = -W._pis.sd, mid = W.D.find(id => R[id] === 'M' && side(W, id) === sd);
          const off = mid ? W.P[mid].p[1] - (e.y - (P.onside_m ?? 5)) : 0;
          const second = e.by && !W._pis.shooters.has(e.by);
          if (off > (P.broken_offside_m ?? 3) || second) { W._pisFlat = true; W.log('read', { who: mid || e.by, why: second ? 'pistons broken: touch on the second line, the line goes flat' : `pistons broken: their next shooter is ${off.toFixed(1)} m offside, the line goes flat` }); }
        }
        return !!W._pisFlat;
      };
      return toLine(P, (W, me) => (broken(W) || W.touches >= (P.flat_after_touch ?? 3) ? flat : piston)(W, me));
    },
  },
  // Jon's piston sizes (Classroom, 'Midfield defence - Pistons'): 2-player against arrows (runner and wrapper, no inside ball),
  // 1-player against a drive with one option. The 3-player piston above is for tram lines.
  piston2: { name: '2-player piston', startAt: (pos, bx) => SYSTEMS.piston.startAt(pos, bx, { players: 2 }), make: (o = {}) => SYSTEMS.piston.make({ players: 2, ...o }) },
  piston1: { name: '1-player piston', startAt: (pos, bx) => SYSTEMS.piston.startAt(pos, bx, { players: 1 }), make: (o = {}) => SYSTEMS.piston.make({ players: 1, ...o }) },
};

export const makeDefence = (id, extra) => (extra ? setDefence(extra) : SYSTEMS[id].make());
