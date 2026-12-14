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

  // D-PISTON-01 (Lions 4-2, as Pete describes it, 14 Dec 2026): every other man in the line goes up,
  // e.g. LW LM RL, then LL RM RW on the next touch. The middle opposite the ball carrier and the link on
  // the far side shoot as the dummy half lifts the ball; the winger on the middle's side steps up and in
  // a little. The other three are the next line, set on the onside line. On the first and third touches
  // the near link goes up too, to cover the attack's box. After the third touch the line goes flat.
  piston: {
    name: '4-2 piston', make: () => {
      const P = S('D-PISTON-01');
      const side = (W, id) => { W._pside ??= {}; return (W._pside[id] ??= Math.sign(W.P[id].p[0] - 25) || 1); };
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
        const shooters = [of('M', sd), of('L', -sd), extra ? of('L', sd) : null].filter(Boolean); // every other man: e.g. LW LM RL
        return (W._pis = { key, sd, mark, shooters: new Set(shooters), stepper: of('W', sd), phase });
      };
      return setDefence({
        style: 'dominant', lateReach: false, shoot: true,
        pre: (W, me, { bp, face, to }) => {
          if (W.touches >= (P.flat_after_touch ?? 3)) return null;
          const pl = plan(W, bp), m = pl.mark, v = P.shoot_speed_ms ?? 8, my = side(W, me.id);
          const ground = W.ball.state === 'ground';
          // The engaged side's winger: up and in a little, to take away the space his link leaves.
          if (me.id === pl.stepper) {
            if (!me.onside) return null;
            const x = me.p[0] + (m[0] - me.p[0]) * (P.winger_in ?? 0.2), y = ground ? W.onY : W.onY + (P.winger_up_m ?? 2);
            return { ...to(x, y, P.winger_speed_ms ?? 4), face, noReact: true };
          }
          if (!pl.shooters.has(me.id)) return null;
          const r = roles(W)[me.id], off = r === 'M' ? (P.mid_x_m ?? 1) * my : (P.link_x_m ?? 3.5) * my;
          const sx = clamp(m[0] + off, 2, 48);
          if (ground && W.ruck) {
            // Set on the onside line either side of the ruck, square, watching the half; go on his hands.
            const h = W.ruck.half && W.P[W.ruck.half];
            const go = me.onside && h && len(h.p[0] - m[0], h.p[1] - m[1]) <= (P.go_m ?? 1.5) && W.t >= W.ruck.rollAt - (P.go_early_s ?? 0.4);
            if (go) return { vx: clamp((sx - me.p[0]) * 3, -v, v), vy: me.p[1] < W.onY - 0.3 ? Math.min(v, (W.onY - 0.2 - me.p[1]) / Math.max(0.05, W.ruck.rollAt - W.t)) : 0, face: Math.PI / 2, noReact: true };
            return { ...to(sx, Math.max(0, W.onY - (P.load_back_m ?? 0))), face: Math.PI / 2, noReact: true };
          }
          if (!me.onside) return null;
          // Shoot: the middle at the ball, the links at the first receivers on their side.
          const half = W.half && W.P[W.half], aim = r === 'M' ? 0.4 * my : (P.link_aim_m ?? 1.5) * my;
          if (W.ball.state === 'air') { const f = W.ball.flight; return { ...to(f.p1[0] + aim, f.p1[1] - 1.0, v), face, noReact: true }; }
          if (half && W.ball.who === half.id) return { ...to(sx, half.p[1] - 1.5, v), face, noReact: true };
          const c = W.ball.who && W.P[W.ball.who];
          if (c && !W.D.includes(c.id)) { const lead = P.shoot_lead_s ?? 0.3; return { ...to(c.p[0] + c.v[0] * lead + aim, c.p[1] + c.v[1] * lead - 0.5, v), face }; }
          return null;
        },
        // Everyone else (the next line): set on the onside line, squeezed towards the ruck.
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
