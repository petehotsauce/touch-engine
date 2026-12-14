// Level 3 platform plays. B-32-SHORT-01 (Pete, 14 Dec 2026): from a 32 (our middle dumps for our link),
// the link has one option: pass to the runner, the opposite middle, who attacks the space behind their
// touching middle, aiming for the heels of their link. Positions are by role, from the right-hand 32:
// RM fixes and dumps, RL is the dummy half, LM runs; the rest hold their width.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';
import { readAndPlay, support, passDepth } from './read.js';

const S = (R['B-32-SHORT-01'] && R['B-32-SHORT-01'].settings) || {};
const DUMP = (R['C-DUMP-02'] && R['C-DUMP-02'].settings) || {};

/** Seconds to cover d metres from speed v0 with the E-PHYS-01 acceleration curve. */
function runTime(d, v0 = 0) {
  let x = 0, v = v0, t = 0; const dt = 0.02;
  while (x < d && t < 3) { v += PHY.a0 * (1 - v / PHY.vmax) * dt; x += v * dt; t += dt; }
  return t;
}
const to = (me, x, y, cap = PHY.vmax, k = 2) => ({ vx: clamp((x - me.p[0]) * k, -cap, cap), vy: clamp((y - me.p[1]) * k, -cap, cap) });

/** How fast defender d is closing on attacker a (m/s). */
const closing = (d, a) => { const dx = a.p[0] - d.p[0], dy = a.p[1] - d.p[1], L = len(dx, dy) || 1; return (d.v[0] * dx + d.v[1] * dy) / L; };
/** A defender stepping in on the carrier: onside, close, and coming across at him (C-ATT-3V2-01 numbers). */
const R3 = R['C-ATT-3V2-01'].settings;
const stepsIn = (d, a) => d && d.onside && d.p[1] < a.p[1] + 1 && (len(d.p[0] - a.p[0], d.p[1] - a.p[1]) < R3.bite_m || (len(d.p[0] - a.p[0], d.p[1] - a.p[1]) < (S.step_in_m ?? 5) && Math.sign(a.p[0] - d.p[0]) * d.v[0] > (S.step_in_speed_ms ?? 1.5)));
/** A winger who has bitten in: well inside his man, or moving in. */
const bitIn = (W, d, man) => d && W.P[man] && (Math.abs(W.P[man].p[0] - d.p[0]) > (S.bit_in_m ?? 4) || Math.sign(W.P[man].p[0] - d.p[0]) * -d.v[0] > (S.step_in_speed_ms ?? 1.5));
/** A receiver who is behind the passer (a pass to him is not forward). */
const behind = (W, a, me) => a && a.p[1] >= me.p[1] + 0.3;
/** Room: distance to the nearest onside defender. */
const room = (W, a) => Math.min(99, ...W.D.filter(id => W.P[id].onside).map(id => len(W.P[id].p[0] - a.p[0], W.P[id].p[1] - a.p[1])));

export function play32Short(W, me) {
  const id = me.id, P = W.P, c = W.carrier(), dRM = P.dRM, dRL = P.dRL, dLM = P.dLM;
  const phase = W.touches; // 0: the fix; 1: the 32 short; 2+: play on
  // Phase 0: RM accelerates into the gap outside their middle and takes the touch on his outside (C-ATT-FIX-01).
  if (phase === 0) {
    const rm = P.RM;
    // Into the 32 channel (between their middle and link), arcing out so their middle is on his inside when he takes the touch.
    if (id === 'RM') { const gx = dRM.p[0] + ((dRL.p[0] - dRM.p[0]) * (S.fix_gap_share ?? 0.5)), tx = Math.max(gx, dRM.p[0] + (S.fix_outside_m ?? 1.5)); return { vx: clamp((tx - me.p[0]) * 2, -(S.fix_lateral_ms ?? 6), S.fix_lateral_ms ?? 6), vy: -PHY.vmax }; }
    if (id === 'RL') return { ...to(me, rm.p[0] + 1, rm.p[1] + (S.half_heels_m ?? 1.5), PHY.vmax, 3), vy: clamp((rm.p[1] + 1.5 - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + rm.v[1] * 0.9 };
    if (id === 'LM') return to(me, rm.p[0] - (S.runner_side_m ?? 2.5), rm.p[1] + (S.strike_depth_m ?? 3), PHY.vmax, 1.5);
    return to(me, me.lane ?? me.p[0], rm.p[1] + 2, 6, 1);
  }
  if (phase === 1 && W.ruck) {
    const m = W.ruck.mark;
    if (W.ball.state === 'ground') {
      if (!W.ruck.half) W.ruck.half = 'RL';
      if (id === 'RL') return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
      // Dumps at the mark; once the ball is played he splits at once, out beyond their link and back, deep enough
      // for a legal pass from the runner at full pace (Pete, 14 Dec 2026: the fix for man on).
      if (id === 'RM') {
        if (W.t < W.ruck.rollAt) return to(me, m[0], m[1] + (DUMP.behind_m ?? 0.3), DUMP.speed_ms ?? 3, 4);
        const sx = Math.max(dRL.p[0] + (S.split_outside_m ?? 2.5), m[0] + 3), catchX = W.ball.pos[0] - (S.catch_inside_m ?? 1.5);
        return to(me, sx, W.ball.pos[1] + Math.max(1.5, passDepth({ v: [0, -PHY.vmax] }, sx - catchX)), PHY.vmax, 3);
      }
      if (id === 'LM') {
        // Timed strike: take the pass at pace just inside the ball, then go.
        const h = P.RL, catchY = W.ball.pos[1] + (S.catch_behind_m ?? -0.5), holdY = W.ball.pos[1] + (S.strike_depth_m ?? 3);
        const tPick = Math.max(W.ruck.rollAt, W.t + len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6);
        const go = tPick + (S.flight_s ?? 0.25) - W.t <= runTime(Math.max(0, me.p[1] - catchY), len(me.v[0], me.v[1]));
        const bx = W.ball.pos[0] - (S.catch_inside_m ?? 1.5);
        return { vx: clamp((bx - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy: go ? -PHY.vmax : clamp((holdY - me.p[1]) * 2, -PHY.vmax, PHY.vmax) };
      }
      // Everyone else sets up before the play, as deep as a pass to him from the runner at full pace needs
      // (C-ATT-SUPPORT-01, L-FORWARD-01; Pete, 14 Dec 2026: the winger should be deeper, he's a great option).
      const lx = me.lane ?? me.p[0];
      return to(me, lx, m[1] + Math.max(2, passDepth({ v: [0, -PHY.vmax] }, lx - m[0])), 6, 1);
    }
    // The link's one option: pass to LM.
    if (W.half === id && W.ball.who === id) return { vx: 0, vy: 0, pass: 'LM' };
    const lm = P.LM, carrier = c && !W.D.includes(c.id) ? c : null;
    // Whoever has the ball reads the defenders' actions (C-ATT-READ-01); the play gives each his line and options.
    if (carrier && carrier.id === id) {
      if (S.hand_coded) return handReads(W, me, P, dRL, dLM);
      const straight = () => ({ vx: 0, vy: -PHY.vmax });
      if (id === 'LM') return readAndPlay(W, me, { options: ['RM', 'RW', 'RL', 'LL', 'LW'], prefer: () => [dRL.p[0] - (S.heels_inside_m ?? 0.8), dRL.p[1] - (S.heels_behind_m ?? 2.5)], line: () => {
        // First port of call: the space behind the toucher, aiming for the heels of their link, diving in to score.
        if (me.p[1] <= dRL.p[1] - 0.5) return straight();
        const ax = dRL.p[0] - (S.heels_inside_m ?? 0.8), ay = dRL.p[1] - (S.heels_behind_m ?? 2.5), dx = ax - me.p[0], dy = ay - me.p[1], d = len(dx, dy) || 1;
        return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
      } });
      if (id === 'RM') return readAndPlay(W, me, { options: ['RW'], line: straight });
      if (id === 'RL') {
        // The dummy half fed the wrap (Pete, 14 Dec 2026): carries on away from the ruck, beats their other middle
        // on his outside, and either forces their far link to shut (then the 3 v 2: to our link or wing) or, if
        // the link stays out, scores. A dummy to our link can fix their link when he is holding.
        const away = Math.sign(me.p[0] - W.ruck.mark[0]) || -1, far = P['d' + (away < 0 ? 'LL' : 'RL')];
        if (far && far.onside && !me.mem.dummy && len(far.p[0] - me.p[0], far.p[1] - me.p[1]) < (S.dummy_m ?? 4) && !far.mem.bit && Math.abs(far.v[0]) < 1) {
          me.mem.dummy = true; far.mem.hes = W.t + (S.dummy_hesitate_s ?? 0.3); W.log('dummy', { who: id, on: far.id });
        }
        // His preference as he comes round: the gap behind their far link (Pete, 14 Dec 2026).
        return readAndPlay(W, me, { options: away < 0 ? ['LL', 'LW'] : ['RL', 'RW'], prefer: () => far ? [far.p[0] - away * (S.far_heels_inside_m ?? 0.8), far.p[1] - (S.heels_behind_m ?? 2.5)] : null, line: () => {
          if (me.p[1] > dLM.p[1] - 0.5 && Math.abs(me.p[0] - dLM.p[0]) < 3) { const tx = dLM.p[0] + away * (S.beat_mid_m ?? 1.8), ty = dLM.p[1] - 1.5, dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; }
          // Scanning as he comes round (Pete, 14 Dec 2026): he sees the gap behind their far link and aims for it,
          // at the heels of the far link, as the runner aimed at the heels of the near one.
          if (far && me.p[1] > far.p[1] - 0.5) { const tx = far.p[0] - away * (S.far_heels_inside_m ?? 0.8), ty = far.p[1] - (S.heels_behind_m ?? 2.5), dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; }
          return { vx: away * (S.away_ms ?? 3.5), vy: -PHY.vmax };
        } });
      }
      return readAndPlay(W, me, { line: straight });
    }
    const ref = carrier || lm;
    // Support (C-ATT-SUPPORT-01): everyone matches the carrier's running angle, keeping his place across and
    // behind; when the wrapper is fed, everyone takes the wrapper's angle and the men outside him angle out
    // to stay good outside options (the overlap).
    // The pass to the wrapper lets him keep running hard away from the ruck (Pete): while it is in the air to him he runs his line.

    if (ref.id === 'LM') {
      if (id === 'RL') { const into = Math.abs(me.p[0] - (lm.p[0] - (S.wrap_side_m ?? 2))) < 1.5 && me.p[1] > lm.p[1]; if (into) me.mem.wrapped = true; if (me.mem.wrapped) return support(W, me, ref, [-(S.wrap_side_m ?? 2), S.wrap_depth_m ?? 1.5]); return to(me, lm.p[0] - (S.wrap_side_m ?? 2), Math.max(lm.p[1] + (S.wrap_depth_m ?? 1.5), ref.p[1] + 1), PHY.vmax, 3); } // wraps round behind LM to his inside, then runs with him at pace, ready
      if (id === 'RM') { const tx = Math.max(dRL.p[0] + (S.split_outside_m ?? 2.5), m[0] + 3); if (!me.mem.split && Math.abs(me.p[0] - tx) > 1.5) return to(me, tx, ref.p[1] + Math.max(1.5, passDepth({ v: [0, -PHY.vmax] }, tx - ref.p[0])), PHY.vmax, 3); /* deep enough from the start for a legal pass from the runner at full pace (Pete, 14 Dec 2026) */ me.mem.split = true; } // splits to the outside of their link, then runs LM's angle
      // The far link and wing sit deep enough to be credible options off the wrapper (Pete, 14 Dec 2026).
      if (id === 'LL' || id === 'LW') { const dx = (me.mem.sup && me.mem.sup.c === 'LM') ? me.mem.sup.off[0] : (me.lane ?? me.p[0]) - ref.p[0]; return support(W, me, ref, [dx, id === 'LL' ? (S.far_link_depth_m ?? 4.5) : (S.far_wing_depth_m ?? 6)]); }
      return support(W, me, ref);
    }
    if (ref.id === 'RL') {
      const away = Math.sign(ref.p[0] - W.ruck.mark[0]) || -1, mine = Math.sign(me.p[0] - ref.p[0]);
      if (mine === away) { const k = Math.max(1, Math.round(Math.abs(me.p[0] - ref.p[0]) / (S.outside_gap_m ?? 4))); return support(W, me, ref, [away * Math.max(Math.abs(me.mem.sup && me.mem.sup.c === 'RL' ? me.mem.sup.off[0] : me.p[0] - ref.p[0]), k * (S.outside_gap_m ?? 4)), (S.outside_depth_m ?? 1.5) * k]); }
      return support(W, me, ref);
    }
    return support(W, me, ref);
  }
  // After LM's touch: hold (the scenario ends at the second touch).
  return { vx: 0, vy: 0 };
}

/** The first, hand-coded version of Pete's 32 Short reads, kept to compare against the core read (setting hand_coded). */
function handReads(W, me, P, dRL, dLM) {
  const id = me.id;

      if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
      const read = (k, to2) => { if (!me.mem['read' + k]) { me.mem['read' + k] = true; W.log('read', { who: id, why: k, to: to2 }); } return { vx: 0, vy: -PHY.vmax, pass: to2 }; };
      if (id === 'LM') {
        // Their other middle corners very hard to catch him: the wrapper is on.
        if (closing(dLM, me) > (S.hard_corner_ms ?? 3) && len(dLM.p[0] - me.p[0], dLM.p[1] - me.p[1]) < (S.hard_corner_m ?? 4) && behind(W, P.RL, me)) return read('their middle corners hard: to the wrapper', 'RL');
        // Their link steps in: to the dumper, split outside him; if their winger has bitten in too, long to the winger.
        if (stepsIn(dRL, me)) {
          if (bitIn(W, P.dRW, 'RW') && behind(W, P.RW, me)) return read('link and winger step in: long to the wing', 'RW');
          if (behind(W, P.RM, me)) return read('their link steps in: to the dumper outside him', 'RM');
        }
        // First port of call: the space behind the toucher, aiming for the heels of their link, diving in to score.
        if (me.p[1] > dRL.p[1] - 0.5) {
          const ax = dRL.p[0] - (S.heels_inside_m ?? 0.8), ay = dRL.p[1] - (S.heels_behind_m ?? 2.5), dx = ax - me.p[0], dy = ay - me.p[1], d = len(dx, dy) || 1;
          return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
        }
        return { vx: 0, vy: -PHY.vmax };
      }
      if (id === 'RM') {
        // The former dumper: if their winger bites in, to the wing; else for the line.
        if (stepsIn(P.dRW, me) || bitIn(W, P.dRW, 'RW')) { if (behind(W, P.RW, me)) return read('their winger bites in: to the wing', 'RW'); }
        return { vx: 0, vy: -PHY.vmax };
      }
      if (id === 'RL') {
        // The wrapper: go for the line if there is space; if the shut is coming from their link or winger, to the open man.
        const shut = ['dLL', 'dLW'].filter(d => stepsIn(P[d], me) || len(P[d].p[0] - me.p[0], P[d].p[1] - me.p[1]) < (S.wrap_space_m ?? 3));
        if (shut.length) { const open = ['LL', 'LW'].filter(a => behind(W, P[a], me)).sort((a, b) => room(W, P[b]) - room(W, P[a]))[0]; if (open) return read('shut coming on the wrapper: to the open man', open); }
        return { vx: 0, vy: -PHY.vmax };
      }
      return { vx: 0, vy: -PHY.vmax }; // a winger with the ball: for the line
    
}
