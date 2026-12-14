// Level 1 defensive systems, each a set of settings on the shared defence (set.js).
// Line systems from Touch Screen; the wave and the piston from the Lions playbook.
// The rule for each is in defences/<id>.md.
import R from '../rules.json' with { type: 'json' };
import { setDefence, ballPos, roles } from './set.js';
import { len, clamp } from '../physics.js';

const S = id => (R[id] ? R[id].settings : {});

/** The ruck's toucher's other middle, the one who did not make the touch (the wave's sweeper). */
const otherMiddle = (W, roles) => {
  const t = W.ruck && W.ruck.toucher;
  if (!t || roles[t] !== 'M') return null;
  return W.D.find(id => id !== t && roles[id] === 'M') || null;
};

export const SYSTEMS = {
  // D-HOLD-01: line defence as Touch Screen teaches it: in the gaps, off the line, hold, reach late.
  hold: { name: 'Line: hold', make: () => setDefence({}) },

  // D-CHANNEL-01: the link stands high in the channel between our link and middle.
  channel: { name: 'Line: channel', make: () => setDefence({ off: { L: S('D-CHANNEL-01').link_off_m ?? 4 } }) },

  // D-PRESS-01: take control of the 7 m: come up to make the touch beyond it.
  press: { name: 'Line: press', make: () => setDefence({ hold: false, lineSpeed: S('D-PRESS-01').line_speed_ms ?? 4, meet: 1.0, style: 'dominant', lateReach: false, shoot: true }) },

  // D-MANON-01: man-on: stand on your man, not in the gap.
  manon: { name: 'Line: man on', make: () => setDefence({ gap: 0, off: { M: 1.5, L: 2, W: 3 } }) },

  // D-WAVE-01 (Lions): the line retires together and rolls up together; the man opposite the ball
  // goes slightly ahead to make the touch, the rest follow in a shallow curve marking their own
  // man; nobody shoots past the line. Slow getting back. One middle sweeps behind.
  wave: {
    name: 'Wave', make: () => {
      const P = S('D-WAVE-01');
      return setDefence({
        hold: false, style: 'dominant', lateReach: false, retreat: P.retreat_ms ?? 3.4,
        slot: (W, me, { bp, roles, marks }) => {
          if (W.ball.state === 'ground') { const m = W.P[marks[me.id]]; return m ? { x: m.p[0] + (bp[0] - m.p[0]) * (P.squeeze ?? 0.25), y: W.onY } : null; } // set, squeezed towards the ruck
          // The sweeper: the middle who did not make the touch sits behind the line, off the ruck on the side away from the toucher.
          if (otherMiddle(W, roles) === me.id && W.ruck) {
            const t = W.P[W.ruck.toucher], sd = Math.sign(W.ruck.mark[0] - (t ? t.p[0] : 25)) || 1;
            return { x: clamp(W.ruck.mark[0] + sd * (P.sweep_x_m ?? 4.5), 2, 48), y: Math.max(0, W.onY - (P.sweep_back_m ?? 3)) };
          }
          const man = W.P[marks[me.id]]; if (!man) return null;
          const curve = (P.curve ?? 0.3) * Math.abs(man.p[0] - bp[0]);
          return { x: man.p[0] + (bp[0] - man.p[0]) * (P.squeeze ?? 0.25), y: clamp(bp[1] - (P.meet_m ?? 4.5) - curve, W.onY, Math.max(W.onY, man.p[1] - 1.5)), cap: P.line_speed_ms ?? 3.5 };
        },
      });
    },
  },

  // D-PISTON-01 (Lions 4-2): a second line, already onside behind the ball, shoots the moment the
  // dummy half lifts the ball, to meet the runner as he catches it (he has no time to adjust: the
  // touch is square, C-DUMP-01). The men who were up for the last touch drop deep to become the next
  // second line. After the third touch the shooters stop and the line goes flat.
  piston: {
    name: '4-2 piston', make: () => {
      const P = S('D-PISTON-01');
      const plan = (W, bp) => {
        const key = W.ruck ? W.ruck.n : 0;
        if (W._pis && W._pis.key === key) return W._pis;
        const mark = W.ruck ? W.ruck.mark : bp;
        // Only the middles and links work the piston (Pete; Lions sheet: shooters at the ball and the first
        // receivers); the wingers hold the width on the line. Next second line: the toucher and the middle or
        // link who can get to the holding spot soonest; they hold behind the ball and shoot at the next pick.
        const R = roles(W), inside = id => R[id] === 'M' || R[id] === 'L';
        const prev = W._pis ? W._pis.holders : new Set();
        const holders = new Set([W.ruck ? W.ruck.toucher : null].filter(id => id && inside(id)));
        const hs = id => len(W.P[id].p[0] - mark[0], W.P[id].p[1] - (mark[1] - (P.hold_back_m ?? 7.5))), spot = (a, b) => hs(a) - hs(b);
        const far = (a, b) => Math.abs(W.P[b].p[0] - mark[0]) - Math.abs(W.P[a].p[0] - mark[0]), deep = (a, b) => W.P[a].p[1] - W.P[b].p[1];
        for (const id of W.D.filter(id => inside(id) && !holders.has(id) && !prev.has(id)).sort(P.holder_pick === 'deep' ? deep : P.holder_pick === 'far' ? far : spot)) { if (holders.size >= (P.holders ?? 2)) break; holders.add(id); }
        return (W._pis = { key, shooters: null, holders, mark, prev });
      };
      return setDefence({
        style: 'dominant', lateReach: false, shoot: true,
        pre: (W, me, { bp, face, to }) => {
          if (!W.ruck || W.touches >= (P.flat_after_touch ?? 3)) return null;
          const pl = plan(W, bp), m = pl.mark, back = P.hold_back_m ?? 7.5;
          // The next second line keeps 7.5 m behind the ball as it is carried, so it is onside when the next touch lands.
          if (pl.holders.has(me.id)) { const i = [...pl.holders].indexOf(me.id), hx = clamp(bp[0] + (i ? 1 : -1) * (P.hold_x_m ?? 4), 2, 48), hy = Math.max(0, bp[1] - back); if (me.p[1] > hy - 0.3 || Math.abs(me.p[0] - hx) > 1) { const far = len(hx - me.p[0], hy - me.p[1]) > (P.turn_run_m ?? 2.5); return { ...to(hx, hy), face: far ? Math.atan2(hy - me.p[1], hx - me.p[0]) : face }; } return null; }
          // Shooters: chosen at the touch: the two who can be loaded beside the ruck soonest. While the
          // ball is on the ground they load: onside, square, either side of the ruck.
          if (!pl.shooters) {
            const ly = Math.max(0, W.onY - (P.load_back_m ?? 1)), cost = id => { const q = W.P[id]; return Math.abs(q.p[0] - m[0]) / 6 + Math.max(0, q.p[1] - ly) * (P.offside_cost ?? 0.25) + (q.onside ? 0 : (P.offside_flat ?? 0)); };
            pl.shooters = new Set(W.D.filter(id => !pl.holders.has(id) && (roles(W)[id] === 'M' || roles(W)[id] === 'L')).sort((a, b) => (P.prev_shoot ?? 1) * ((pl.prev.has(b) && W.P[b].p[1] <= W.onY + 0.5 ? 1 : 0) - (pl.prev.has(a) && W.P[a].p[1] <= W.onY + 0.5 ? 1 : 0)) || cost(a) - cost(b)).slice(0, P.shooters ?? 2));
          }
          if (!pl.shooters.has(me.id)) return null;
          const i = [...pl.shooters].indexOf(me.id) % 2, k = Math.floor([...pl.shooters].indexOf(me.id) / 2) + 1, sx = clamp(m[0] + (i ? 1 : -1) * k * (P.load_x_m ?? 2.5), 2, 48);
          if (W.ball.state === 'ground') {
            // They load a little deeper than the line and start on the half's hands, so they cross the
            // line at pace as he lifts it (a rolling start); they are watching for it, so no reaction delay.
            const ly = Math.max(0, W.onY - (P.load_back_m ?? 1)), h = W.ruck.half && W.P[W.ruck.half];
            const go = h && len(h.p[0] - W.ruck.mark[0], h.p[1] - W.ruck.mark[1]) <= (P.go_m ?? 1.5) && W.t >= W.ruck.rollAt - (P.go_early_s ?? 0.4);
            if (go) { const dx = sx - me.p[0], v = P.shoot_speed_ms ?? 8, left = Math.max(0.05, W.ruck.rollAt - W.t); return { vx: clamp(dx * 3, -v, v), vy: me.p[1] < W.onY - 0.3 ? Math.min(v, (W.onY - 0.2 - me.p[1]) / left) : 0, face: Math.PI / 2, noReact: true }; }
            return { ...to(sx, ly), face: Math.PI / 2, noReact: true };
          }
          if (!me.onside) return null;
          const half = W.half && W.P[W.half];
          // Shoot the moment the half lifts it: at where the pass will go (or is going).
          if (W.ball.state === 'air') { const f = W.ball.flight; return { ...to(f.p1[0] + (i ? 0.6 : -0.6), f.p1[1] - 1.0, P.shoot_speed_ms ?? 8), face, noReact: true }; }
          if (half && W.ball.who === half.id) return { ...to(sx, half.p[1] - 1.5, P.shoot_speed_ms ?? 8), face, noReact: true };
          // The runner has it: keep shooting, straight at where he will be, until the touch.
          const c = W.ball.who && W.P[W.ball.who];
          if (c && !W.D.includes(c.id)) { const lead = P.shoot_lead_s ?? 0.3; return { ...to(c.p[0] + c.v[0] * lead + (i ? 0.4 : -0.4), c.p[1] + c.v[1] * lead - 0.5, P.shoot_speed_ms ?? 8), face }; }
          return null;
        },
        slot: (W, me, { bp, marks }) => {
          if (W.touches >= (P.flat_after_touch ?? 3)) return null;
          const man = W.P[marks[me.id]]; if (!man) return null;
          return { x: man.p[0] + (bp[0] - man.p[0]) * (P.squeeze ?? 0.3), y: W.onY };
        },
      });
    },
  },
};

export const makeDefence = (id, extra) => (extra ? setDefence(extra) : SYSTEMS[id].make());
