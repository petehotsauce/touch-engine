// Level 1 defensive systems, each a set of settings on the shared defence (set.js).
// Line systems from Touch Screen; the wave and the piston from the Lions playbook.
// The rule for each is in defences/<id>.md.
import R from '../rules.json' with { type: 'json' };
import { setDefence, ballPos } from './set.js';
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

  // D-PISTON-01 (Lions 4-2): four shoot hard (the ball, the first receivers, the space), two hold
  // a second line about 7.5 m behind the ball; they swap each touch; flat from touch 4.
  piston: {
    name: '4-2 piston', make: () => {
      const P = S('D-PISTON-01');
      return setDefence({
        style: 'dominant', lateReach: false, shoot: true,
        slot: (W, me, { bp, marks }) => {
          if (W.touches >= (P.flat_after_touch ?? 3)) return null;
          if (W.ball.state === 'ground') { const m = W.P[marks[me.id]]; return m ? { x: m.p[0] + (bp[0] - m.p[0]) * (P.squeeze ?? 0.3), y: W.onY } : null; } // set, squeezed towards the ruck
          // Holders, chosen once per ruck: the last toucher and the defender furthest from the ball (the next second line).
          const key = W.ruck ? W.ruck.n : 0;
          if (!W._pis || W._pis.key !== key) {
            const hs = new Set([W.ruck ? W.ruck.toucher : null].filter(Boolean));
            for (const id of W.D.filter(id => !hs.has(id)).sort((a, b) => Math.abs(W.P[b].p[0] - bp[0]) - Math.abs(W.P[a].p[0] - bp[0]))) { if (hs.size >= 2) break; hs.add(id); }
            W._pis = { key, holders: hs, x: bp[0], y: bp[1] };
          }
          const holders = W._pis.holders;
          if (holders.has(me.id)) { const i = [...holders].indexOf(me.id); return { x: clamp(bp[0] + (i ? 4 : -4), 2, 48), y: Math.max(W.onY - (P.hold_back_m ?? 7.5) + 1, bp[1] - (P.hold_back_m ?? 7.5)) }; }
          const man = W.P[marks[me.id]]; if (!man) return null;
          return { x: man.p[0] + (bp[0] - man.p[0]) * (P.squeeze ?? 0.3), y: Math.max(W.onY, man.p[1] - 1.0), cap: P.shoot_speed_ms ?? 6 };
        },
      });
    },
  },
};

export const makeDefence = (id, extra) => (extra ? setDefence(extra) : SYSTEMS[id].make());
