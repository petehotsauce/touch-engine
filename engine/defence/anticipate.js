// D-ANTICIPATE-01 (Pete, 15 Dec 2026): conditioned defences. A line that has been punished a few times starts to
// expect it. Selected as a setting on any line policy (system key "<policy>+punish"); it changes how they get back
// after a touch, on top of the policy.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';

const S = () => (R['D-ANTICIPATE-01'] && R['D-ANTICIPATE-01'].settings) || {};

/** Wraps a defender's brain with the anticipation: 'punish' (expecting short side) or 'open' (expecting open side). */
export function anticipate(kind, brain) {
  // 'punish' is expecting the short side (Pete, 16 Dec 2026: labelled "expecting short side"); 'open' is its mirror,
  // expecting the open side: the line slides towards the open side, and the toucher gets back normally.
  if (kind !== 'punish' && kind !== 'open') return brain;
  const open = kind === 'open';
  return (W, me) => {
    const base = brain(W, me);
    if (!W.ruck || W.touches !== W.ruck.n || !base) return base;
    const A = S(), m = W.ruck.mark, side = (Math.sign(m[0] - 25) || 1) * (open ? -1 : 1); // towards the side they expect
    const dumper = W.P[W.ruck.dumper];
    // The toucher pulls a hard, blind corner after the punisher: eyes on the line, not the ball; he chases the space the
    // dumper splits into and gets back fast.
    if (!open && me.id === W.ruck.toucher && !me.onside) {
      const tx = clamp((dumper ? dumper.p[0] : m[0]) + side * (A.corner_past_m ?? 1), 1, 49), ty = W.onY - 0.3;
      const dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1, sp = A.corner_ms ?? PHY.vmax;
      return { vx: dx / d * sp, vy: dy / d * sp, face: Math.atan2(dy, dx), style: base.style };
    }
    // Everyone else slides towards their link to protect his inside, while the ball is still at the ruck or with the half.
    const atRuck = W.ball.state === 'ground' || (W.ball.state === 'hold' && W.ball.who === W.half);
    if (atRuck || (W.t - (W.ruck.pickedAt ?? W.t)) < (A.slide_s ?? 0.6)) {
      const wing = side > 0 ? 'dRW' : 'dLW';
      const k = me.id === wing ? (A.wing_slide_ms ?? 1) : (A.slide_ms ?? 1.5);
      return { ...base, vx: clamp((base.vx || 0) + side * k, -PHY.vmax, PHY.vmax) };
    }
    return base;
  };
}
