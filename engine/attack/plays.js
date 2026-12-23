// Level 3 platform plays. B-32-SHORT-01 (Pete, 14 Dec 2026): from a 32 (our middle dumps for our link),
// the link has one option: pass to the runner, the opposite middle, who attacks the space behind their
// touching middle, aiming for the heels of their link. Positions are by role, from the right-hand 32:
// RM fixes and dumps, RL is the dummy half, LM runs; the rest hold their width.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { shouldDive } from './basic.js';
import { readAndPlay, support, passDepth, sweepArc, takeOff, kickOut, kickOutWide, jogLine, preDepth, threat, dumperClear, unpressured, beatRetiring, contact } from './read.js';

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
  // Set-up (Pete, 15 Dec 2026): the winger gets to his spot, about 7.5 m outside the dumper and 2 m deeper, before the
  // runner goes, at a jog with his hips to the front, so he never has to run infield against the runner's angle later.
  if (id === 'RW' && (phase === 0 || (phase === 1 && W.ball.state === 'ground'))) {
    const rm = P.RM, tx = Math.min(48.5, rm.p[0] + (S.wing_out_m ?? 7.5)), ty = Math.max(me.p[1] - 0.5, rm.p[1] + (S.wing_deeper_m ?? 4) + (phase === 0 ? 2 : 0));
    const w = to(me, tx, ty, S.setup_ms ?? 3.5, 2);
    return { vx: w.vx, vy: Math.min(w.vy, 0.5), face: -Math.PI / 2 };
  }
  // Phase 0: RM accelerates into the gap outside their middle and takes the touch on his outside (C-ATT-FIX-01).
  if (phase === 0) {
    const rm = P.RM;
    // Into the 32 channel (between their middle and link), arcing out so their middle is on his inside when he takes the touch.
    // The kick out (C-ATT-KICK-01, Pete, 14 Dec 2026): RM walks up at their middle square, hips forward, then
    // within kick distance bursts hard to his outside, into the 32 channel, and takes the touch on his outside.
    if (id === 'RM') {
      const KK = (R['C-ATT-KICK-01'] && R['C-ATT-KICK-01'].settings) || {};
      if (!me.mem.kicked && len(dRM.p[0] - me.p[0], dRM.p[1] - me.p[1]) > (KK.kick_dist_m ?? 5)) return jogLine(me, dRM, Math.sign(dRL.p[0] - dRM.p[0]) || 1, S.drag_out_m); // Pete, 16 Dec 2026: he drags wider, pulling their middle out with him
      const gx = dRM.p[0] + ((dRL.p[0] - dRM.p[0]) * (S.fix_gap_share ?? 0.5)), tx = Math.max(gx, dRM.p[0] + (S.fix_outside_m ?? 1.5));
      return kickOutWide(W, me, dRM, Math.sign(dRL.p[0] - dRM.p[0]) || 1, [tx, dRM.p[1] - 1]);
    }
    if (id === 'RL') return { ...to(me, rm.p[0] + 1, rm.p[1] + (S.half_heels_m ?? 1.5), PHY.vmax, 3), vy: clamp((rm.p[1] + 1.5 - me.p[1]) * 2, -PHY.vmax, PHY.vmax) + rm.v[1] * 0.9 };
    // The runner tracks his waiting spot off the carrier closely (and a touch ahead of where the carrier is going), so
    // he is in place when the touch comes and arrives in time for the pop (Pete, 15 Dec 2026).
    if (id === 'LM') return to(me, rm.p[0] - (S.runner_side_m ?? 4), rm.p[1] + rm.v[1] * 0.3 + (S.strike_depth_m ?? 4), PHY.vmax, 3);
    return to(me, me.lane ?? me.p[0], rm.p[1] + 2, 6, 1);
  }
  if (phase === 1 && W.ruck) {
    const m = W.ruck.mark;
    if (W.ball.state === 'ground') {
      if (!W.ruck.half) W.ruck.half = 'RL';
      if (id === 'RL') return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
      if (id === 'RM') return dumperClear(W, me, [Math.max(dRL.p[0] + (S.split_outside_m ?? 4), m[0] + (S.split_mark_m ?? 6)), m[1] + (S.split_depth_m ?? 1.5)]); // dumps, then straight into his split (C-DUMP-03)
      if (id === 'LM') {
        // Timed strike: take the pass at pace just inside the ball, then go.
        // A diagonal line (Pete, 15 Dec 2026): he waits wide and deep, then runs flat out on a straight diagonal
        // through the catch point just inside the ball, on towards the heels of their link.
        const h = P.RL, catchY = W.ball.pos[1] + (S.catch_behind_m ?? -0.5), bx = W.ball.pos[0] - (S.catch_inside_m ?? 1);
        const wx = W.ball.pos[0] - (S.runner_side_m ?? 7), wy = W.ball.pos[1] + (S.strike_depth_m ?? 5);
        const tPick = Math.max(W.ruck.rollAt, W.t + len(h.p[0] - W.ball.pos[0], h.p[1] - W.ball.pos[1]) / 6) + (S.half_step_s ?? 0.3);
        // He times it to arrive almost level with the half just after the pick-up (pop_lead_s), for the pop (Pete, 15 Dec 2026).
        const go = me.mem.struck || tPick - (S.half_step_s ?? 0.3) + (S.pop_lead_s ?? 0.25) - W.t <= runTime(len(bx - me.p[0], catchY - me.p[1]), len(me.v[0], me.v[1]));
        if (!go) return to(me, wx, wy, PHY.vmax, 2);
        me.mem.struck = true; me.mem.strikeAt = [bx, catchY];
        const dx = bx - me.p[0], dy = catchY - me.p[1], d = len(dx, dy) || 1;
        return d > 1 ? { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax } : { vx: me.v[0], vy: me.v[1] };
      }
      // Everyone else sets up before the play, as deep as a pass to him from the runner at full pace needs
      // (C-ATT-SUPPORT-01, L-FORWARD-01; Pete, 14 Dec 2026: the winger should be deeper, he's a great option).
      const lx = me.lane ?? me.p[0];
      return to(me, lx, m[1] + Math.max(2, passDepth({ v: [0, -PHY.vmax] }, lx - m[0])), 6, 1);
    }
    // He holds his diagonal strike line until he has the ball (it doesn't bend towards the half once he picks up).
    if (id === 'LM' && me.mem.strikeAt && W.ball.who !== 'LM' && !(W.ball.state === 'air' && W.ball.flight.to === 'LM') && W.touches === 1 && (W.ball.who === 'RL' || W.ball.state === 'ground')) {
      const [tx, ty] = me.mem.strikeAt, dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1;
      return d > 1 ? { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax } : { vx: me.v[0], vy: me.v[1] };
    }
    // The link's one option: pass to LM.
    // The half takes one step forward, then passes to the runner (Pete, 14 Dec 2026; Touch Screen: steps before
    // passing so the pass is not forward), so the runner takes it nearer the line his dumper is on.
    if (W.half === id && W.ball.who === id) {
      // He holds it, on the move, until the runner is almost level with him, then pops it up into his path (Pete, 15
      // Dec 2026): a short, efficient pass, and he can wrap at once. Not a pass to a runner still deep.
      if (me.mem.stepT == null) me.mem.stepT = W.t;
      const lmR = P.LM, near = lmR.p[1] - me.p[1] <= (S.pop_level_m ?? 1.5) && Math.abs(lmR.p[0] - me.p[0]) <= (S.pop_wide_m ?? 3.5);
      if (!near && W.t - me.mem.stepT < (S.half_wait_max_s ?? 1.2)) return { vx: 0, vy: -(S.half_pop_ms ?? 0.5), face: -Math.PI / 2 };
      // Popping as the runner arrives level puts him right behind the runner as he catches: he wraps at once, and wider.
      me.mem.wrapGo = true; me.mem.wrapSide = -(Math.sign(P.LM.v[0]) || 1); // round behind him to his inside (Pete, 15 Dec 2026), quickly
      return { vx: 0, vy: -(S.half_pop_ms ?? 0.5), pass: 'LM', float: S.half_float === true }; // the pop, on the move
    }
    // The dumper splits out hard as soon as the half has the ball (Pete, 15 Dec 2026), shuffling across with his hips
    // to the front (never running back), to be well outside their link when the runner needs him.
    if (id === 'RM' && W.touches === 1 && !me.mem.split && (W.ball.who === 'RL' || (W.ball.state === 'air' && W.ball.flight.to === 'LM'))) {
      const tx = Math.max(dRL.p[0] + (S.split_outside_m ?? 4), W.ruck.mark[0] + (S.split_mark_m ?? 6));
      if (Math.abs(me.p[0] - tx) > 1.5) { const w = to(me, tx, W.ruck.mark[1] + (S.split_depth_m ?? 1.5), PHY.vmax, S.split_k ?? 4); return { vx: w.vx, vy: Math.min(w.vy, 0), face: -Math.PI / 2 }; }
      me.mem.split = true;
    }
    const lm = P.LM, carrier = c && !W.D.includes(c.id) ? c : null;
    // Whoever has the ball reads the defenders' actions (C-ATT-READ-01); the play gives each his line and options.
    if (carrier && carrier.id === id) {
      if (S.hand_coded) return handReads(W, me, P, dRL, dLM);
      if (id === 'LM') { const br = beatRetiring(W, me, { link: 'dRL', mid: 'dLM', out: ['RM', 'RW'], wrapper: 'RL' }); if (br) return br; } // C-ATT-RETIRING-01
      const straight = () => ({ vx: 0, vy: -PHY.vmax });
      // He keeps his diagonal at the heels of their link (Pete, 15 Dec 2026) until he is level with him; then he scans.
      // Default target all the way up to their link is his heels, never out towards the winger (Pete, 15 Dec 2026).
      // He holds that line (no early cut or step) unless his scan shows their other middle is not shutting on him
      // (Pete, 15 Dec 2026): shutting = coming across at him faster than shut_ms, or closing on him.
      const shutting = (() => { const sx = Math.sign(me.p[0] - dLM.p[0]) || 1; return threat(W, dLM) && (sx * dLM.v[0] > (S.shut_ms ?? 1) || closing(dLM, me) > (S.shut_close_ms ?? 2)); })();
      const holdLine = me.p[1] >= dRL.p[1] + 0.5 && (shutting || me.mem.holdLine);
      if (holdLine && shutting) me.mem.holdLine = true;
      if (id === 'LM') return readAndPlay(W, me, { attackFirst: true, options: ['RM', 'RW', 'RL'], optionsBy: { dLM: ['RL', 'RM'], dRL: ['RM', 'RW', 'RL'], dRW: ['RW', 'RM', 'RL'] }, noStep: holdLine, prefer: () => [dRL.p[0] - (S.heels_inside_m ?? 0.8), dRL.p[1] - (S.heels_behind_m ?? 2.5)], arc: (W2, m2) => !(holdLine || m2.p[1] >= dRL.p[1] + 0.5) ? null : (({ x, y }) => { const dx = x - m2.p[0], dy = y - m2.p[1], d = len(dx, dy) || 1; return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; })({ x: dRL.p[0] - (S.heels_inside_m ?? 0.8), y: dRL.p[1] - (S.heels_behind_m ?? 2.5) }), line: () => {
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
      // The half passes, then, if he needs to, holds his ground until the runner has gone past him, and only then
      // wraps round behind him (Pete, 15 Dec 2026: not a cut across the runner's line).
      if (id === 'RL' && !me.mem.wrapped && !me.mem.wrapGo) { if (lm.p[1] < me.p[1] - (S.wrap_past_m ?? 0.5) || (Math.sign(lm.v[0]) || 1) * (lm.p[0] - me.p[0]) > (S.wrap_cross_m ?? 0.5)) me.mem.wrapGo = true; else return { vx: 0, vy: -(S.half_on_ms ?? 1.5), face: -Math.PI / 2 }; } // on the move: he keeps walking on after his pass while the runner comes past
      // A true wrap (Pete, 15 Dec 2026): round behind the runner to his outside (the way he is running), for the quick
      // release, a pop over his outside shoulder.
      if (id === 'RL') { const ws = me.mem.wrapSide ?? (me.mem.wrapSide = Math.sign(lm.v[0]) || 1), wx = lm.p[0] + ws * (S.wrap_side_m ?? 3); const into = Math.abs(me.p[0] - wx) < 1.5 && me.p[1] > lm.p[1]; if (into) me.mem.wrapped = true; if (me.mem.wrapped) return support(W, me, ref, [ws * (S.wrap_side_m ?? 3), S.wrap_depth_m ?? 1.5]); return to(me, wx, Math.max(lm.p[1] + (S.wrap_depth_m ?? 1.5), ref.p[1] + 1), PHY.vmax, S.wrap_k ?? 5); } // wraps round behind LM to his inside, then runs with him at pace, ready
      if (id === 'RM') { const tx = Math.max(dRL.p[0] + (S.split_outside_m ?? 4), m[0] + (S.split_mark_m ?? 6)); if (!me.mem.split && Math.abs(me.p[0] - tx) > 1.5) { const w = to(me, tx, ref.p[1] + (S.split_depth_m ?? 1.5), PHY.vmax, S.split_k ?? 4); return { vx: w.vx, vy: Math.min(w.vy, 0), face: -Math.PI / 2 }; } // splits out hard (Pete, 15 Dec 2026) me.mem.split = true;
        // Split: he sits deep enough for a legal pass from the runner at pace (Pete, 15 Dec 2026), getting there by
        // easing off while the runner comes past him, never by running back (C-ATT-SUPPORT-01).
        const dx = Math.max(S.split_width_m ?? 3.5, me.p[0] - ref.p[0]); return support(W, me, ref, [dx, Math.max(S.dumper_depth_m ?? 3, passDepth(ref, dx) + (S.dumper_extra_m ?? 1))]); } // splits to the outside of their link, shuffling across with his hips to the front (never running back: depth comes from LM coming past him), then runs LM's angle
      // The winger sits about 7.5 m outside the dumper and deeper than him (Pete, 15 Dec 2026), so a catch-pass to him
      // is a fast medium one, not a slow long one.
      if (id === 'RW') { const rm = P.RM, gx = Math.min(48.5, rm.p[0] + (S.wing_out_m ?? 7.5)); return support(W, me, ref, [gx - ref.p[0], Math.max(rm.p[1] - ref.p[1] + (S.wing_deeper_m ?? 4), passDepth(ref, gx - ref.p[0]))]); }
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

/** Men on the far side of a carrier who is attacking away from the ruck: wide and deep outside him, 4 m apart and
 *  deeper each man out, so the overlap holds (as for the wrapper in 32 Short). Others match his angle. */
function outsideSupport(W, me, ref, away, rank = null, gap = null) {
  if (Math.sign(me.p[0] - ref.p[0]) !== away) return support(W, me, ref);
  const g = (gap ?? (S.outside_gap_m ?? 4)) * (unpressured(W, ref) ? ((R['C-ATT-ENGAGE-01'] || {}).settings || {}).free_gap_k ?? 1.35 : 1); // bounce out when nobody engages him
  // With a rank (1 = the first man out), he closes to that spot (Pete, 15 Dec 2026: the link should be in
  // slip-pass distance of the runner, not left wide); without one he keeps at least his present width.
  const k = rank ?? Math.max(1, Math.round(Math.abs(me.p[0] - ref.p[0]) / g));
  const off = rank ? rank * g : Math.max(Math.abs(me.mem.sup && me.mem.sup.c === ref.id ? me.mem.sup.off[0] : me.p[0] - ref.p[0]), k * g);
  return support(W, me, ref, [away * off, Math.max((S.outside_depth_m ?? 1.5) * k, passDepth(ref, off))]);
}
/** Aim point: the heels of the gap between two defenders (behind them, where a touch can't be made). */
const gapHeels = (a, b) => [(a.p[0] + b.p[0]) / 2, Math.min(a.p[1], b.p[1]) - (S.heels_behind_m ?? 2.5)];
/** The half's pass after his one step forward (Pete, 14 Dec 2026). */
function halfPass(W, me, to2) {
  if (me.mem.stepT == null) me.mem.stepT = W.t;
  if (W.t - me.mem.stepT < (S.half_step_s ?? 0.3)) return { vx: 0, vy: -(S.half_step_ms ?? 4) };
  return { vx: 0, vy: -(S.half_step_ms ?? 4), pass: to2 };
}

/**
 * B-32-SCREEN-01 (Pete's variation on the 32 Short): LM runs the same short line at the toucher's hole, a decoy;
 * RW comes round at full pace on a deep, wide arc behind him and takes the half's pass behind LM, attacking the
 * gap their middle leaves when the middles shut on LM's line, with LL and LW outside him for a 3 on 2.
 */
export function play32Screen(W, me) {
  const SS = (R['B-32-SCREEN-01'] && R['B-32-SCREEN-01'].settings) || {};
  const id = me.id, P = W.P, dLM = P.dLM, dLL = P.dLL, dRL = P.dRL, away = -1;
  // He leaves at the start for his waiting spot, deep behind where the ruck will be.
  if (W.touches === 0 && id === 'RW') { const rm = P.RM; return to(me, rm.p[0] + (SS.wait_out_m ?? 2), rm.p[1] + (SS.wait_depth_m ?? 5), PHY.vmax, 1.5); }
  if (W.touches === 1 && W.ruck) {
    const m = W.ruck.mark, rw = P.RW;
    // Take-off (C-ATT-SWEEP-01): from deep behind the ruck he times his run to pass behind LM flat out as the half
    // passes, then carries on along his arc towards the outside of their non-touching middle.
    const toRW = W.ball.state === 'air' && W.ball.flight.to === 'RW';
    if (id === 'RW' && W.ball.who !== 'RW' && !toRW && (W.ball.state === 'ground' || W.ball.who === 'RL')) {
      const bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
      if (W.ball.state === 'ground') me.mem.tPick = Math.max(W.ruck.rollAt, W.t) + (SS.pick_s ?? 0.3);
      const tCatch = (me.mem.tPick ?? W.t) + (S.half_step_s ?? 0.3) + (SS.flight_s ?? 0.3);
      return takeOff(W, me, [m[0] + (SS.wait_out_m ?? 2), m[1] + (SS.wait_depth_m ?? 5)], [bx - (SS.catch_inside_m ?? 2.5), by + (SS.catch_behind_m ?? 1.5)], tCatch, [dLM.p[0] + away * (SS.outside_m ?? 2.5), dLM.p[1]], SS.early_s ?? 0); // Pete, 16 Dec 2026: the winger comes a bit earlier and faster
    }
    // The 3 on 2 men (Pete, 14 Dec 2026): set deep before the play, they hold their width and run up the field at the
    // sweeper's forward pace, so he comes across to them and they take the ball moving, behind him (a legal pass).
    if ((SS.pre_depth ?? true) && (id === 'LL' || id === 'LW') && W.ball.who !== 'LL' && W.ball.who !== 'LW' && !(W.ball.state === 'air' && W.ball.flight.to === id)) {
      const k = id === 'LL' ? 1 : 2, bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1];
      const lx = Math.max(((me.lane ?? me.p[0]) + (bx - (SS.catch_inside_m ?? 2.5) - (SS.three_two_gap_m ?? 5) * k)) / 2, 2);
      if (!rw.mem.tookOff) return to(me, lx, by + (SS.three_two_depth_m ?? 4) * k, PHY.vmax, 2);
      const fwd = Math.max(SS.three_two_min_ms ?? 3, -rw.v[1]), minY = rw.p[1] + (SS.three_two_behind_m ?? 2) * k;
      return { vx: clamp((lx - me.p[0]) * 1.5, -3, 3), vy: me.p[1] < minY ? Math.min(1.5, (minY - me.p[1]) * 2) : -fwd };
    }
    // The half passes to RW when he has taken off and is coming across behind him at pace; otherwise to LM.
    if (W.half === id && W.ball.who === id) {
      const on = rw.mem.tookOff && rw.p[1] >= me.p[1] + 0.3 && len(rw.p[0] - me.p[0], rw.p[1] - me.p[1]) < (SS.reach_m ?? 7) && rw.v[0] < -2;
      return halfPass(W, me, on ? 'RW' : 'LM');
    }
    const c = W.carrier(), carrier = c && !W.D.includes(c.id) ? c : null;
    // The 3 on 2 off the screen: our link attacks the gap inside their winger, our winger his pass.
    if (carrier && carrier.id === 'LL') {
      // He runs straight up the gap inside their winger (no drift to the touchline): he scores, or their winger
      // comes in and he gives it to our winger outside him (the 2 on 1).
      if (id === 'LL') { const gx = (P.dLL.p[0] + P.dLW.p[0]) / 2; return readAndPlay(W, me, { options: ['LW', 'RW'], prefer: () => [gx, -1], arc: (W2, m2) => (m2.p[1] < Math.min(P.dLL.p[1], P.dLW.p[1]) - 0.5 ? null : { vx: clamp((gx - m2.p[0]) * 1.5, -3, 3), vy: -PHY.vmax }) }); }
      return outsideSupport(W, me, carrier, away);
    }
    if (carrier && carrier.id === 'RW') {
      // He keeps his arc to the outside of their non-touching middle, then the 3 on 2 with LL and LW.
      // He runs on into the 32 channel and engages it (Pete, 23 Dec 2026): he holds the ball until their link commits to
      // him, then our link and wing have the overlap; their middle alone on him is not a reason to pass.
      if (id === 'RW') return readAndPlay(W, me, { attackFirst: true, options: ['LL', 'LW', 'LM'], optionsBy: { dLM: [], dLL: ['LL', 'LW'], dLW: ['LW', 'LL'] }, prefer: () => gapHeels(dLM, dLL), arc: sweepArc(dLM, away) });
      // LM keeps running his short line at the hole: the screen that holds their middles.
      if (id === 'LM') { const [ax, ay] = [dRL.p[0] - (S.heels_inside_m ?? 0.8), dRL.p[1] - (S.heels_behind_m ?? 2.5)], dx = ax - me.p[0], dy = ay - me.p[1], d = len(dx, dy) || 1; return me.p[1] <= dRL.p[1] - 0.5 ? { vx: 0, vy: -PHY.vmax } : { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; }
      return outsideSupport(W, me, carrier, away);
    }
  }
  return play32Short(W, me);
}

/**
 * B-32-LONG-01 (Lions line attack sheet; Touch Screen's 32 long): LM runs a hard short line to engage their middle,
 * then bounces back out, away from the ruck, and the half throws the long ball as he turns. LM attacks the gap
 * between their middle and link with LL and LW wide outside him for a 3 on 2. RM, the dumper, bounces out to take
 * the link position on his side; the half attacks the gap beside the ruck after passing.
 */
export function play32Long(W, me) {
  const SL = (R['B-32-LONG-01'] && R['B-32-LONG-01'].settings) || {};
  const id = me.id, P = W.P, dLM = P.dLM, dLL = P.dLL, dRL = P.dRL;
  // Set-up (Pete, 15 Dec 2026): the link and wing get to their spots before the runner goes, at a jog with their
  // hips to the front, so they don't have to run infield later: the link link_gap_m outside the far 32 channel the
  // runner will attack, the wing link_gap_m outside him, both deeper than the runner.
  if ((id === 'LL' || id === 'LW') && (W.touches === 0 || (W.touches === 1 && W.ball.state === 'ground'))) {
    const cx = (dLM.p[0] + dLL.p[0]) / 2, k = id === 'LL' ? 1 : 2, tx = Math.max(2, cx - k * (SL.link_gap_m ?? 4.5));
    const w = to(me, tx, me.p[1], SL.setup_ms ?? 3.5, 2);
    return { vx: w.vx, vy: 0, face: -Math.PI / 2 };
  }
  if (W.touches === 1 && W.ruck) {
    const m = W.ruck.mark, half = P.RL;
    // The kick out with a swerve (C-ATT-KICK-01): from the hard short line he bends outward while accelerating, to take their middle on the outside.
    // The kick out (Pete, 14 Dec 2026): for the 32 channel on the far side of the pitch from the ruck, between their
    // middle and far link, level with their line; he swerves hard towards it as the half picks up.
    const channel = () => [(dLM.p[0] + dLL.p[0]) / 2, Math.max(dLM.p[1], dLL.p[1]) + (SL.channel_front_m ?? 1)];
    const bounce = () => kickOut(W, me, channel(), { swerve: true, rate: SL.swerve_deg_s ?? 360, plant: true });
    // Holds that line onto the ball and after the catch until he is into the channel (then he plays).
    const toChannel = () => { const [cx] = channel(); if (Math.abs(me.p[0] - cx) < 1.5 || me.p[1] < Math.max(dLM.p[1], dLL.p[1]) + 0.5) return null; return kickOut(W, me, channel(), { swerve: true, rate: SL.swerve_deg_s ?? 360 }); };
    // LM: the hard short line until the half has the ball, then the bounce out.
    if (id === 'LM' && ((W.ball.state === 'hold' && W.ball.who === 'RL') || (W.ball.state === 'air' && W.ball.flight.to === 'LM'))) return bounce();
    if (SL.pre_depth && (id === 'LL' || id === 'LW') && (W.ball.who === 'RL' || (W.ball.state === 'air' && W.ball.flight.to === 'LM'))) {
      const lm = P.LM, k = id === 'LL' ? 1 : 2, lx = Math.max(((me.lane ?? me.p[0]) + (lm.p[0] - (SL.three_two_gap_m ?? 4) * k)) / 2, 2);
      return to(me, lx, preDepth(me, lm.p, SL.collect_fwd_ms ?? 6, lx - lm.p[0]), PHY.vmax, 2);
    }
    if (W.half === id && W.ball.who === id) return halfPass(W, me, 'LM');
    // Once the runner goes, the link and wing take his angle (C-ATT-SUPPORT-01): his bounce out is their trigger to
    // angle out too. They keep their width; they never run infield against his line (Pete, 15 Dec 2026).
    if ((id === 'LL' || id === 'LW') && !SL.pre_depth && ((W.ball.state === 'hold' && W.ball.who === 'RL') || (W.ball.state === 'air' && W.ball.flight.to === 'LM'))) return outsideSupport(W, me, P.LM, -1);
    const c = W.carrier(), carrier = c && !W.D.includes(c.id) ? c : null;
    if (carrier && carrier.id === 'LM') {
      if (id === 'LM') return readAndPlay(W, me, { options: ['LL', 'LW', 'RL'], prefer: () => gapHeels(dLM, dLL), arc: toChannel });
      // The half attacks the gap beside the ruck after passing: a decoy that holds their middle.
      if (id === 'RL') return { vx: clamp((m[0] - (SL.half_gap_m ?? 1.5) - me.p[0]) * 2, -PHY.vmax, PHY.vmax), vy: -PHY.vmax };
      // The dumper bounces out to take the link position on his side.
      if (id === 'RM') return to(me, Math.max(dRL.p[0] + 1, m[0] + (SL.dumper_out_m ?? 5)), carrier.p[1] + 2, PHY.vmax, 2);
      return outsideSupport(W, me, carrier, -1);
    }
  }
  return play32Short(W, me);
}

/** Phase 1 ruck basics shared by the 32 variants: the half goes to the ball, the dumper dumps at the mark. */
function ruck1(W, me, half = 'RL') {
  const m = W.ruck.mark;
  if (!W.ruck.half) W.ruck.half = half;
  if (me.id === W.ruck.half) return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
  if (me.id === W.ruck.dumper) return dumperClear(W, me); // dumps, then clears the ruck at once (C-DUMP-03)
  return null;
}
/** Run at a point flat out. */
const runAt = (me, x, y, sp = PHY.vmax) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * sp, vy: dy / d * sp }; };

/**
 * B-32-2ND-01 (Pete, 23 Dec 2026, from a squad member's feedback; was the Lions sheet version, a touch on the short line
 * and a long ball). The runner (LM) attacks the 33 channel to engage their shutting middle, then feeds the wrapper (RL).
 * RL goes forward at their shutting link and dumps on him. LM follows as dummy half and passes at once to our far link
 * (LL), who has a 2 on 1 with our far wing (LW) against their winger.
 */
export function play32Second(W, me) {
  const S2 = (R['B-32-2ND-01'] && R['B-32-2ND-01'].settings) || {};
  const id = me.id, P = W.P, dLM = P.dLM, dLL = P.dLL, dLW = P.dLW;
  const deep = (ref, y) => to(me, me.lane ?? me.p[0], y + (id === 'LL' ? (S2.link_depth_m ?? 3.5) : (S2.wing_depth_m ?? 5.5)), PHY.vmax, 1.5);
  if (W.touches === 1 && W.ruck) {
    const c = W.carrier(), m = W.ruck.mark, air = W.ball.state === 'air' ? W.ball.flight.to : null;
    if (c && c.id === 'LM') {
      if (id === 'LM') {
        if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
        // At the 33 channel: the ruck side of their other middle, who has to shut on him.
        const rl = P.RL, d = len(dLM.p[0] - me.p[0], dLM.p[1] - me.p[1]);
        const engaged = d < (S2.engage_m ?? 4) || contact(dLM, me) < (S2.engage_s ?? 0.7);
        const f = engaged && rl.p[1] >= me.p[1] + 0.3 && rl.p[0] < me.p[0] - 1 && W.planPass ? W.planPass('LM', 'RL', {}) : null;
        if (f && f.p1[1] >= f.p0[1] - 0.5) { if (!me.mem.fed) { me.mem.fed = true; W.log('read', { who: 'LM', why: 'their other middle shuts on him: to RL', to: 'RL' }); } rl.mem.from = 'LM'; rl.mem.fromT = W.t; return { vx: me.v[0], vy: me.v[1], pass: 'RL' }; }
        return runAt(me, dLM.p[0] + (S2.mid_outside_m ?? 1.5), Math.min(me.p[1] - 1, dLM.p[1]));
      }
      if (id === 'LL' || id === 'LW') return deep(c, c.p[1]);
    }
    if (P.LM.mem.fed && ((c && c.id === 'RL') || air === 'RL')) {
      const rl = P.RL;
      if (id === 'RL') {
        if (air === 'RL') return { vx: -(S.away_ms ?? 3.5), vy: -PHY.vmax };
        if (shouldDive(W, me)) return { vx: 0, vy: -PHY.vmax, dive: true };
        // Forward at their shutting link's inside shoulder, to take the touch on him.
        return runAt(me, dLL.p[0] + (S2.link_inside_m ?? 1.5), Math.min(me.p[1] - 1, dLL.p[1] - 0.5));
      }
      // The runner follows on the wrapper's heels, to be dummy half at once.
      if (id === 'LM') return to(me, rl.p[0] + (S2.half_side_m ?? 0.8), rl.p[1] + (S2.half_behind_m ?? 1.2), PHY.vmax, 4);
      if (id === 'LL' || id === 'LW') return deep(rl, rl.p[1]);
      return support(W, me, rl);
    }
  }
  if (W.touches === 2 && W.ruck) {
    const m = W.ruck.mark, half = W.ruck.dumper === 'LM' ? 'RL' : 'LM';
    // The 2 on 1 is against their winger when their link made the touch.
    const gx = W.ruck.toucher === 'dLL' ? dLW.p[0] + (S2.wing_inside_m ?? 3) : (dLL.p[0] + dLW.p[0]) / 2;
    if (W.ball.state === 'ground') {
      if (!W.ruck.half) W.ruck.half = half;
      if (id === half) return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
      // The dumper goes forward in the dump and clears on, out of the half's passing lane.
      if (id === W.ruck.dumper) return dumperClear(W, me, [m[0] + (S2.clear_side_m ?? 1.5), Math.max(0.5, m[1] - (S2.clear_fwd_m ?? 2))]);
      if (id === 'LL' || id === 'LW') return deep(null, m[1]);
      return to(me, me.p[0], m[1] + 2, 4, 1);
    }
    // The half passes straight away to our far link (no step: their link is still offside).
    if (W.half === id && W.ball.who === id) return { vx: 0, vy: -3, pass: 'LL' };
    if (id === 'LL' && W.ball.who !== 'LL') return runAt(me, gx, Math.min(me.p[1] - 2, m[1]));
    const c = W.carrier();
    if (c && c.id === 'LL') { if (id === 'LL') return readAndPlay(W, me, { options: ['LW'], prefer: () => [gx, -1] }); return outsideSupport(W, me, c, -1); }
    if (c && c.id === 'LW' && id === 'LW') return readAndPlay(W, me, { options: ['LL'] });
    if (c) return support(W, me, c);
    return { vx: 0, vy: -3 };
  }
  return play32Short(W, me);
}

/**
 * B-32-SWITCH-01 (Fade and late switch; Touch Screen, 7th Touch): off the long ball LM runs a fade line, sprinting
 * across at 45 degrees at the inside shoulder of their link, so he has to chase laterally. LL holds about 5 m
 * behind and switches under at the last moment into the hole their link has left; the pass is almost a touch pass.
 */
export function play32Switch(W, me) {
  const SW2 = (R['B-32-SWITCH-01'] && R['B-32-SWITCH-01'].settings) || {};
  const id = me.id, P = W.P, dLL = P.dLL;
  const c = W.carrier();
  // Before LM has the ball, LL sets up inside, about 5 m behind where LM will kick out to.
  if (W.touches === 1 && W.ruck && id === 'LL' && !(c && (c.id === 'LM' || c.id === 'LL'))) {
    const m = W.ruck.mark, lm = P.LM;
    // From the pick he goes with LM, 3 m behind and 1 m inside him, at pace.
    // He waits outside and behind LM's fade line, jogging up, ready to cut back across LM's back.
    if (W.ball.who === 'RL' || W.ball.state === 'air') return { vx: clamp((m[0] - (SW2.ll_set_side_m ?? 6) - me.p[0]) * 2, -3, 3), vy: -(SW2.jog_ms ?? 2.5) };
    return to(me, m[0] - (SW2.ll_set_side_m ?? 6), m[1] + (SW2.trail_m ?? 4), PHY.vmax, 2);
  }
  if (W.touches === 0 && id === 'LL') { const rm = P.RM; return to(me, rm.p[0] - (SW2.ll_set_side_m ?? 6) - 2, rm.p[1] + (SW2.trail_m ?? 5), PHY.vmax, 1.5); }
  if (W.touches === 1 && W.ruck && c && c.id === 'LM') {
    const lm = P.LM;
    if (id === 'LM') {
      const d = len(dLL.p[0] - me.p[0], dLL.p[1] - me.p[1]);
      // The switch: late, when their link is on him (almost a touch pass).
      const ll = P.LL, dll = len(ll.p[0] - me.p[0], ll.p[1] - me.p[1]);
      if (!me.mem.switched && d < (SW2.draw_m ?? 3) && dll < (SW2.switch_m ?? 4.5) && ll.p[1] >= me.p[1] - 0.5) { me.mem.switched = true; W.log('read', { who: 'LM', why: 'their LL chases: late switch to LL', to: 'LL' }); return { vx: me.v[0], vy: me.v[1], pass: 'LL' }; }
      if (me.mem.switched) return support(W, me, P.LL);
      // The fade: 45 degrees across at their link's inside shoulder.
      return runAt(me, dLL.p[0] + (SW2.inside_shoulder_m ?? 0.7), dLL.p[1] + 1);
    }
    if (id === 'LL') {
      // As LM draws their link, he cuts under: back across LM's back, the opposite way, into the hole their link left.
      if (len(dLL.p[0] - lm.p[0], dLL.p[1] - lm.p[1]) < (SW2.cut_m ?? 7) || me.mem.cut) { me.mem.cut = true; return runAt(me, Math.max(lm.p[0] + (SW2.hole_inside_m ?? 2.5), dLL.p[0] + (SW2.hole_inside_m ?? 2.5)), Math.min(lm.p[1] + 0.5, me.p[1] - 2)); }
      return { vx: clamp((lm.p[0] - (SW2.wait_outside_m ?? 3) - me.p[0]) * 1.5, -5, 5), vy: clamp((lm.p[1] + (SW2.trail_follow_m ?? 2) - me.p[1]) * 2 + lm.v[1], -PHY.vmax, 2) };
    }
  }
  if (W.touches === 1 && W.ruck && c && c.id === 'LL' && id === 'LL') return readAndPlay(W, me, { options: ['LM', 'LW'], prefer: () => [me.p[0] + 1, -1] });
  return play32Long(W, me);
}

/**
 * B-32-COUNTIES-01 (Touch Screen; NZ Nationals): RM goes down on their middle in the 32 channel with RL close,
 * splits open (infield) and gets it straight back from RL inside a second; he attacks their offside toucher, who has
 * pulled his corner short, so it is 4 on 3 to the open side without anyone changing position.
 */
export function play32Counties(W, me) {
  const SC = (R['B-32-COUNTIES-01'] && R['B-32-COUNTIES-01'].settings) || {};
  const id = me.id, P = W.P, dLM = P.dLM, dRM = P.dRM;
  if (W.touches === 1 && W.ruck) {
    const m = W.ruck.mark;
    if (W.ball.state === 'ground') {
      if (!W.ruck.half) W.ruck.half = 'RL';
      if (id === 'RL') return to(me, W.ball.pos[0], W.ball.pos[1] + 0.3, PHY.vmax, 4);
      // The dumper splits open as soon as the ball is played, ready to take it straight back.
      if (id === 'RM') return W.t < W.ruck.rollAt ? to(me, m[0], m[1] + 0.3, 3, 4) : runAt(me, m[0] - (SC.split_open_m ?? 2.5), m[1] + (SC.split_depth_m ?? 1.5), SC.split_ms ?? 5);
      return to(me, me.lane ?? me.p[0], m[1] + Math.max(2, passDepth({ v: [0, -PHY.vmax] }, (me.lane ?? me.p[0]) - m[0])), 6, 1);
    }
    if (W.half === id && W.ball.who === id) return { vx: 0, vy: -2, pass: 'RM' }; // straight back, inside a second
    const c = W.carrier();
    // The half doesn't wrap the middle (Pete, 23 Dec 2026): he stays in the 32 channel on the short side, just behind the ball.
    if (id === 'RL' && c && !W.D.includes(c.id)) return to(me, m[0] + (SC.half_stay_m ?? 3.5), c.p[1] + (SC.half_behind_m ?? 1.5), PHY.vmax, 2);
    if (id === 'RL' && W.ball.state === 'air') return { vx: 0, vy: -3 };
    if (c && c.id === 'RM') {
      // He attacks their offside toucher's space: the gap between their middles, towards the open side.
      if (id === 'RM') return readAndPlay(W, me, { options: ['LM', 'LL', 'LW'], prefer: () => gapHeels(dLM, dRM) });
      return outsideSupport(W, me, c, -1);
    }
    if (c && c.id !== 'RM' && !W.D.includes(c.id)) { if (id === c.id) return readAndPlay(W, me, { options: ['LL', 'LW', 'LM', 'RM'].filter(x => x !== id) }); return outsideSupport(W, me, c, -1); }
  }
  return play32Short(W, me);
}

/**
 * B-32-RIP-01 (Counties: step in and rip; Touch Screen 'surprise out'): RM, with RL close, dumps on their middle and
 * their toucher pulls his corner short. RL picks up and steps in two strides at the gap between their middles,
 * threatening the dive, so their back middle has to come in; RL then rips it straight to LM running an out line:
 * their back middle is caught flat against the grain, a 3 on 2 foot race with LL and LW outside.
 */
export function play32Rip(W, me) {
  const SR = (R['B-32-RIP-01'] && R['B-32-RIP-01'].settings) || {};
  const id = me.id, P = W.P, dLM = P.dLM, dRM = P.dRM, dLL = P.dLL;
  if (W.touches === 1 && W.ruck) {
    const m = W.ruck.mark;
    if (W.ball.state === 'ground') {
      const r = ruck1(W, me, 'RL'); if (r) return r;
      // LM sits deep for his out line; LL and LW wide and deep.
      if (id === 'LM') return to(me, m[0] - (SR.lm_side_m ?? 5), m[1] + (SR.lm_depth_m ?? 4), PHY.vmax, 2);
      return to(me, me.lane ?? me.p[0], m[1] + Math.max(2, passDepth({ v: [0, -PHY.vmax] }, (me.lane ?? me.p[0]) - m[0])), 6, 1);
    }
    if (W.half === id && W.ball.who === id) {
      // Two strides in at the gap between their middles, threatening the dive, then the rip to LM.
      if (me.mem.stepT == null) me.mem.stepT = W.t;
      const g = [(dLM.p[0] + dRM.p[0]) / 2, Math.min(dLM.p[1], dRM.p[1])];
      if (W.t - me.mem.stepT < (SR.strides_s ?? 0.5)) return runAt(me, g[0], g[1], SR.step_in_ms ?? 5);
      return { ...runAt(me, g[0], g[1], 4), pass: 'LM' };
    }
    const c = W.carrier();
    // LM's out line: from deep, angling out, at pace, timed for the rip.
    if (id === 'LM' && (!c || c.id !== 'LM')) { if (W.ball.who === 'RL' && W.t - (P.RL.mem.stepT ?? W.t) > (SR.lm_go_s ?? 0.1) || (W.ball.state === 'air')) return runAt(me, (dLM.p[0] + dLL.p[0]) / 2, dLM.p[1] - 1); return to(me, m[0] - (SR.lm_side_m ?? 5), m[1] + (SR.lm_depth_m ?? 4), PHY.vmax, 2); }
    if (c && c.id === 'LM') { if (id === 'LM') return readAndPlay(W, me, { options: ['LL', 'LW'], prefer: () => gapHeels(dLM, dLL) }); return outsideSupport(W, me, c, -1); }
    if (c && c.id !== 'RL' && !W.D.includes(c.id)) { if (id === c.id) return readAndPlay(W, me, { options: ['LL', 'LW', 'LM'].filter(x => x !== id) }); return outsideSupport(W, me, c, -1); }
  }
  return play32Short(W, me);
}
