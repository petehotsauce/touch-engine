// Level 3-4: the 23 platform (the link goes down) and the plays off it, on the core rules. RL runs in at their link in
// the 21 channel and takes the touch about 8 m out; RM comes across to dummy half. Their link is the toucher, so he has
// to retire, and the short side is narrow: their winger and the toucher.
import R from '../rules.json' with { type: 'json' };
import { PHY, len, clamp } from '../physics.js';
import { readAndPlay, support, passDepth, sweepArc, takeOff, kickOut, kickOutWide, jogLine, quickHalf, quickPick, quickPop } from './read.js';

const S = (R['B-23-01'] && R['B-23-01'].settings) || {};
const to = (me, x, y, cap = PHY.vmax, k = 2) => ({ vx: clamp((x - me.p[0]) * k, -cap, cap), vy: clamp((y - me.p[1]) * k, -cap, cap) });
const runAt = (me, x, y, sp = PHY.vmax) => { const dx = x - me.p[0], dy = y - me.p[1], d = len(dx, dy) || 1; return { vx: dx / d * sp, vy: dy / d * sp }; };
const gapHeels = (a, b, behind = 2.5) => [(a.p[0] + b.p[0]) / 2, Math.min(a.p[1], b.p[1]) - behind];
function outside(W, me, c, side) {
  if (Math.sign(me.p[0] - c.p[0]) !== side) return support(W, me, c);
  // The overlap men (as the Short screen's 3 on 2, overnight 14-15 Dec 2026): they hold their width, halfway between
  // their lane and 4 m apart outside the carrier, and run up at his forward pace, staying behind him for a legal ball.
  const k = Math.max(1, Math.round(Math.abs(me.p[0] - c.p[0]) / 5)), lx = clamp(((me.lane ?? me.p[0]) + c.p[0] + side * 4 * k) / 2, 2, 48);
  const fwd = Math.max(3, -c.v[1]), minY = c.p[1] + (S.overlap_behind_m ?? 1.5) * k;
  return { vx: clamp((lx - me.p[0]) * 1.5, -4, 4), vy: me.p[1] < minY ? Math.min(1.5, (minY - me.p[1]) * 2) : -fwd };
}

export const PLAYS23 = ['punish', 'ninja', 'cindy', 'cindy-boy', 'fake-punish'];
/**
 * C-ATT-PUNISH-01 (Pete, 15 Dec 2026): the punisher. With the ball back from the quick return he goes flat out
 * straight at the feet of the offside men on the short side (their retreating toucher and whoever is still offside
 * with him), at the gap between the toucher and their winger, before they are back: no bounce, no checking, no
 * corner call. The step and the dive come from the read, timed against when they get onside; he goes back inside to
 * RM only if their onside middle shuts on him.
 */
function punishRun(W, me, dRW) {
  const PU = (R['C-ATT-PUNISH-01'] && R['C-ATT-PUNISH-01'].settings) || {};
  const t = W.ruck && W.P[W.ruck.toucher];
  if (!t) return null;
  if (!me.mem.punish) { me.mem.punish = true; W.log('punish', { who: me.id, on: t.id }); }
  // Where the toucher will be as I get there: aim between him and their winger, at their heels.
  const gx = dRW ? (t.p[0] + dRW.p[0]) / 2 : t.p[0] + (PU.past_m ?? 2), gy = Math.min(t.p[1], dRW ? dRW.p[1] : t.p[1]) - (PU.heels_m ?? 2);
  const tx = me.p[0] + clamp(gx - me.p[0], -(PU.max_across_m ?? 3), PU.max_across_m ?? 3); // straight at them: not a bounce
  const dx = tx - me.p[0], dy = gy - me.p[1], d = len(dx, dy) || 1;
  return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax };
}

export function make23(play) {
  return function play23(W, me) {
    const id = me.id, P = W.P, dRL = P.dRL, dRW = P.dRW, dRM = P.dRM, dLM = P.dLM;
    // Phase 0: RL walks up square at their link, then kicks out into the 21 channel and takes the touch there.
    if (W.touches === 0) {
      const rl = P.RL;
      // The 23 setup (Pete, 15 Dec 2026): RM starts with the ball, attacks outside and feeds RL, who steps onto the
      // inside shoulder of their link and takes the touch there. In the 23 Backdoor he steps further infield, so their
      // link chases him in and leaves space outside for the sweep.
      if (S.setup_feed ?? true) {
        if (id === 'RM' && W.ball.who === 'RM') {
          if (me.mem.attackT == null) me.mem.attackT = W.t;
          if ((W.t - me.mem.attackT >= (play === 'cindy' || play === 'cindy-boy' ? (S.rm_attack_s ?? 1.0) : (S.rm_attack_quick_s ?? 0.0)) || rl.p[0] - me.p[0] < (S.rm_feed_m ?? 4.5)) && rl.p[1] >= me.p[1] + 0.3) return { vx: me.v[0], vy: me.v[1], pass: 'RL' };
          return { vx: S.rm_out_ms ?? 3.5, vy: -(S.rm_up_ms ?? 4) };
        }
        if (id === 'RL') {
          const toRL = W.ball.who === 'RL' || (W.ball.state === 'air' && W.ball.flight.to === 'RL');
          if (!toRL) { const rm = P.RM, w = to(me, Math.max(rm.p[0] + 4.5, (me.lane ?? me.p[0]) - 1), rm.p[1] + (S.rl_depth_m ?? 1.2), PHY.vmax, 3); return { ...w, vy: clamp(rm.v[1] + (rm.p[1] + (S.rl_depth_m ?? 1.2) - me.p[1]) * 2, -PHY.vmax, 3) }; } // up with RM, at his pace, for a short flat ball
          const inS = Math.sign(25 - dRL.p[0]) || -1, k = (play === 'cindy' || play === 'cindy-boy') ? (S.cindy_rl_step_m ?? 1.2) : (S.rl_step_m ?? -0.5);
          const sweep = play === 'cindy' || play === 'cindy-boy', tx = dRL.p[0] + inS * k, ty = dRL.p[1] + (sweep ? (S.cindy_rl_drag_depth_m ?? 1.5) : 0), dx = tx - me.p[0], dy = ty - me.p[1], d = len(dx, dy) || 1; // the 23 Backdoor: across his face, infield, so he chases in
          if (!me.mem.stepIn && W.ball.who === 'RL') { me.mem.stepIn = true; W.log('read', { who: 'RL', why: 'steps onto the inside shoulder of their link' }); }
          const sp = sweep ? PHY.vmax : (S.rl_step_ms ?? 3); // the quick plays: under control into the touch, so he can split straight off it (as the 33 quickie)
          return { vx: dx / d * sp, vy: dy / d * sp };
        }
      }
      if (id === 'RL') {
        if (!me.mem.kicked && len(dRL.p[0] - me.p[0], dRL.p[1] - me.p[1]) > (S.kick_dist_m ?? 5)) return jogLine(me, dRL, Math.sign(dRW.p[0] - dRL.p[0]) || 1);
        return kickOutWide(W, me, dRL, Math.sign(dRW.p[0] - dRL.p[0]) || 1, [(dRL.p[0] + dRW.p[0]) / 2, Math.min(dRL.p[1], dRW.p[1]) - 1]);
      }
      if (id === 'RM' && (play === 'punish' || play === 'cindy' || play === 'cindy-boy')) return quickHalf(W, me, rl, -1); // C-ATT-QUICK-01: on his heels
      if (id === 'RM') return to(me, rl.p[0] - 1.5, rl.p[1] + 1.5, PHY.vmax, 3); // comes across to dummy half
      // Ninja: the left side sits a little closer to the ruck, so they can support RM if he has to take the line on himself.
      if (play === 'ninja' && (id === 'LM' || id === 'LL')) return to(me, rl.p[0] - (id === 'LM' ? (S.ninja_lm_side_m ?? 8) : (S.ninja_ll_side_m ?? 14)), rl.p[1] + rl.v[1] * 0.3 + (id === 'LM' ? 2.5 : 4), PHY.vmax, 2);
      if (play === 'cindy' || play === 'cindy-boy') {
        // Pete, 15 Dec 2026 (it played out as a cut): LL and LW drift infield with the play, and LM goes early, as the
        // touch becomes imminent, so he arrives at pace as the half picks up rather than from a standing start.
        if (id === 'LL' || id === 'LW') return to(me, (me.lane ?? me.p[0]) + (S.cindy_drift_m ?? 5), rl.p[1] + 2 + (id === 'LW' ? 1.5 : 0), 6, 1);
        if (id === 'LM' && len(dRL.p[0] - rl.p[0], dRL.p[1] - rl.p[1]) < (S.cindy_go_m ?? 5)) { if (!me.mem.early) { me.mem.early = true; W.log('takeoff', { who: me.id, early: true }); } return to(me, rl.p[0] - (S.cindy_early_side_m ?? 1.5), rl.p[1] + (S.cindy_early_depth_m ?? 3), S.cindy_early_ms ?? 7, 2); }
      }
      if (id === 'LM' && (play === 'cindy' || play === 'cindy-boy')) return to(me, rl.p[0] - (S.cindy_set_side_m ?? 5), rl.p[1] + rl.v[1] * 0.3 + (S.cindy_set_depth_m ?? 2.5), PHY.vmax, 3); // set for the sweep, behind the half
      if (id === 'LM') return play === 'fake-punish' ? to(me, rl.p[0] - (S.fp_lm_side_m ?? 9), rl.p[1] + (S.fp_lm_depth_m ?? 4), 6, 1.5) : to(me, me.lane ?? me.p[0], rl.p[1] + 2, 6, 1);
      return to(me, me.lane ?? me.p[0], rl.p[1] + 2, 6, 1);
    }
    if (W.touches !== 1 || !W.ruck) return { vx: 0, vy: 0 };
    const m = W.ruck.mark, c = W.carrier(), car = c && !W.D.includes(c.id) ? c : null, ground = W.ball.state === 'ground';
    if (!W.ruck.half) W.ruck.half = 'RM';
    const bx = W.ball.pos ? W.ball.pos[0] : m[0], by = W.ball.pos ? W.ball.pos[1] : m[1], rm = P.RM;
    if (ground && id === 'RM' && (play === 'punish' || play === 'cindy' || play === 'cindy-boy')) return quickPick(W, me); // C-ATT-QUICK-01
    if (ground && id === 'RM') return to(me, bx, by + 0.3, PHY.vmax, 4);
    // Before the play the rest set up 2 m plus 1.5 m per position out from the ruck behind the mark.
    const hold = () => { const k = Math.max(1, Math.round(Math.abs((me.lane ?? me.p[0]) - m[0]) / 8)); return to(me, me.lane ?? me.p[0], m[1] + 2 + (S.set_depth_step_m ?? 1.5) * k, 6, 1); };
    const half = id === 'RM' && W.half === 'RM' && W.ball.who === 'RM' && !(rm.mem.caughtAt > (W.ruck.pickedAt ?? 0)); // only RM himself // the half only until he passes: caught back, he is a carrier
    switch (play) {
      case 'punish': case 'ninja': {
        // RL dumps on their link and splits short; RM rolls him on, giving it back as soon as he steps in front.
        if (id === 'RL' && !(car && car.id === 'RL') && !(W.ball.state === 'air' && W.ball.flight.to === 'RL')) {
          if (ground && W.t < W.ruck.rollAt) return play === 'punish' ? to(me, m[0], m[1] + (S.punish_roll_back_m ?? 1.2), PHY.vmax, 8) : to(me, m[0], m[1] + 0.3, 3, 4); // the punish: as the 33 quickie, he rolls it and is behind the ball for the pop
          if (play === 'ninja' && (W.ball.who === 'RM' || ground) && me.p[0] > m[0] + (S.ninja_out_m ?? 2.5)) { me.mem.back = true; }
          // Ninja: changes angle back inside, coming across just behind the half's line for his inside ball.
          if (me.mem.back) return runAt(me, rm.p[0] + (S.ninja_cross_m ?? 1), rm.p[1] + (S.ninja_behind_m ?? 0.8), PHY.vmax);
          if (play === 'punish' && !(W.ball.state === 'air' && W.ball.flight.to === 'RL')) { const QS = (R['C-ATT-QUICK-01'] && R['C-ATT-QUICK-01'].settings) || {}, hp = W.P[W.ruck.half], lim = Math.max(by, hp ? hp.p[1] + hp.v[1] * 0.15 : by) + (QS.dumper_level_m ?? 0.3); return { vx: QS.split_side_ms ?? 4.5, vy: clamp((lim - me.p[1]) * 5, -2, PHY.vmax) }; } // level with the half's hands, not just the ball, so the pop is on at once // C-ATT-QUICK-01: sideways, level with the ball
          return play === 'ninja' ? runAt(me, m[0] + (S.punish_out_m ?? 3), m[1] + 0.8, 5) : runAt(me, m[0] + (S.punish_out_m ?? 3), m[1] - 1, 6); // splits short
        }
        if (play === 'ninja' && car && car.id === 'RM' && rm.mem.slideRead && id !== 'RM' && id !== 'RL') return support(W, me, car); // with RM taking it on, the rest support him (the overlap)
        if (half) {
          if (play === 'punish') return quickPop(W, me, 'RL'); // C-ATT-QUICK-01: pick-up and pop in one action
          // Ninja: RM takes off infield to drag their onside middle, then the inside ball to RL coming back.
          if (me.mem.stepT == null) me.mem.stepT = W.t;
          const rl = P.RL; if (W.t - me.mem.stepT > (S.ninja_drag_s ?? 0.5) && rl.mem.back && len(rl.p[0] - me.p[0], rl.p[1] - me.p[1]) < 3 && rl.p[1] >= me.p[1] - 0.3 && !me.mem.attackLine) return { ...runAt(me, me.p[0] - 3, me.p[1] - 1, 5), pass: 'RL' };
          // Against a line that has slid to protect their link (expecting the punish), the drag becomes a real attack: RM
          // takes the line on himself, at the gap inside their middle, to score or to use the overlap (Pete, 15 Dec 2026).
          const slid = W.D.map(id => W.P[id]).filter(d => d.onside && d.id !== W.ruck.toucher), sd = Math.sign(m[0] - 25) || 1;
          const slide = slid.length ? slid.reduce((a, d) => a + sd * d.v[0], 0) / slid.length : 0;
          if (me.mem.slideRead == null) me.mem.slideRead = slide > (S.ninja_slide_ms ?? 2.2); // read once, as he picks up
          if (me.mem.slideRead) {
            if (!me.mem.attackLine) { me.mem.attackLine = true; W.log('read', { who: 'RM', why: 'they have slid to protect their link: attacks the line himself', to: 'RM' }); }
            return readAndPlay(W, me, { options: ['RL', 'LM', 'LL'], feed: ['RL'], attackFirst: true, platform: true, prefer: () => gapHeels(dRM, dLM), arc: (W2, m2) => { const g = gapHeels(dRM, dLM), dx = g[0] - m2.p[0], dy = g[1] - m2.p[1], d = len(dx, dy) || 1; return m2.p[1] < Math.min(dRM.p[1], dLM.p[1]) ? null : { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; } });
          }
          return runAt(me, me.p[0] - 4, me.p[1] - 1, 5);
        }
        if (car && car.id === 'RL') { if (id === 'RL') return readAndPlay(W, me, play === 'punish' ? { options: ['RM'], punish: true, arc: (W2, m2) => punishRun(W2, m2, dRW) } : { options: ['RM', 'LM'], prefer: () => gapHeels(dRM, dRL) }); return outside(W, me, car, play === 'punish' ? 1 : -1); }
        if (car && car.id !== 'RM') { if (id === car.id) return readAndPlay(W, me, {}); return support(W, me, car); }
        if (id === 'RW') return to(me, me.lane ?? me.p[0], m[1] + 2, 6, 1);
        return hold();
      }
      case 'cindy': case 'cindy-boy': { // shown as the 23 Backdoor (Pete, 15 Dec 2026; was Cindy): girl (bounce out) and boy (curl inside)
        // LM sweeps round behind RM and attacks the toucher on the outside; RL splits infield; RM takes off infield.
        if (id === 'RL' && !(car && car.id === 'RL')) { if (ground && W.t < W.ruck.rollAt) return to(me, m[0], m[1] + 0.3, 3, 4); return to(me, m[0] - (S.cindy_rl_in_m ?? 8), m[1] + 1, 6, 2); }
        // Pete, 15 Dec 2026 (it played out as a cut): LL and LW drift further infield, following the sweep, so the inside
        // stays filled and the sweeper has room round the outside.
        if ((id === 'LL' || id === 'LW') && !car) { const k = Math.max(1, Math.round(Math.abs((me.lane ?? me.p[0]) - m[0]) / 8)); return to(me, (me.lane ?? me.p[0]) + (S.cindy_drift_m ?? 5), m[1] + 2 + (S.set_depth_step_m ?? 1.5) * k, 6, 1); }
        if (id === 'LM' && W.ball.who !== 'LM' && !(W.ball.state === 'air' && W.ball.flight.to === 'LM') && !(car && car.id !== 'RM')) {
          if (ground) me.mem.tPick = Math.max(W.ruck.rollAt, W.t) + 0.1;
          const tch = P[W.ruck.toucher] || dRL;
          return takeOff(W, me, [m[0] - (S.cindy_wait_side_m ?? 4), m[1] + (S.cindy_wait_depth_m ?? 4)], [bx + 1, by + 1.5], (me.mem.tPick ?? W.t) + (S.cindy_catch_after_pick_s ?? -0.1), [tch.p[0] + 3, tch.p[1]]); // collects as the quick half pops it
        }
        if (half) { const lm = P.LM, on = lm.mem.tookOff && lm.p[1] >= me.p[1] + 0.3 && len(lm.p[0] - me.p[0], lm.p[1] - me.p[1]) < 5 && lm.v[0] > 2; if (me.mem.stepT == null) me.mem.stepT = W.t; if (on && W.t - me.mem.stepT > 0.1) return { vx: 0, vy: -0.5, pass: 'LM' }; if (W.t - me.mem.stepT < (S.cindy_half_wait_s ?? 1.0)) return { vx: 0, vy: -0.5, face: -Math.PI / 2 }; return { vx: -2, vy: -3, pass: lm.p[1] >= me.p[1] + 0.3 ? 'LM' : 'RL' }; } // waits for the sweeper
        if (car && car.id === 'LM') {
          const tch = P[W.ruck.toucher] || dRL;
          // Boy: curls back inside, at the heels of the gap between their toucher and their middle. Girl: bounces out round the toucher for pace.
          if (id === 'LM' && play === 'cindy-boy') return readAndPlay(W, me, { options: ['RM', 'RL'], attackFirst: true, platform: true, feed: ['RM'], arc: (W2, m2) => { const tx = (tch.p[0] + dRM.p[0]) / 2, ty = Math.min(tch.p[1], dRM.p[1]) - (S.heels_behind_m ?? 2.5), dx = tx - m2.p[0], dy = ty - m2.p[1], d = len(dx, dy) || 1; if (!m2.mem.boy) { m2.mem.boy = true; W2.log('read', { who: m2.id, why: 'boy: curls back inside', to: m2.id }); } return { vx: dx / d * PHY.vmax, vy: dy / d * PHY.vmax }; } });
          if (id === 'LM') return readAndPlay(W, me, { options: ['RW', 'RL'], attackFirst: true, arc: sweepArc(tch, 1) });
          // Boy: RM, having fed him, runs the inside line with him (2.5 m inside, just deep enough), the man to feed infield.
          if (id === 'RM' && play === 'cindy-boy') { const tx = car.p[0] - (S.boy_inside_m ?? 2.5), ty = car.p[1] + Math.max(1.2, passDepth(car, S.boy_inside_m ?? 2.5, me) + 0.3); return { vx: clamp(car.v[0] + (tx - me.p[0]) * 4, -PHY.vmax, PHY.vmax), vy: clamp(Math.min(car.v[1], -4) + (ty - me.p[1]) * 4, -PHY.vmax, PHY.vmax) }; } // at pace, on his inside
          if (id === 'RM') return runAt(me, m[0] - 5, m[1] - 2, 5); return outside(W, me, car, 1); }
        if (car) { if (id === car.id) return readAndPlay(W, me, { options: ['RL', 'LM', 'RM', 'LL'].filter(x => x !== id) }); return support(W, me, car); }
        return hold();
      }
      case 'fake-punish': {
        // Set up for the punish: RL splits short and everyone slides to protect their link; RM shapes towards RL, then
        // twists and throws the out ball to LM, who started behind the 7 and is already running out at pace.
        if (id === 'RL' && !(car && car.id === 'RL')) { if (ground && W.t < W.ruck.rollAt) return to(me, m[0], m[1] + 0.3, 3, 4); return runAt(me, m[0] + 3, m[1] - 1, 6); }
        if (id === 'LM' && !(car && car.id === 'LM') && !(W.ball.state === 'air' && W.ball.flight.to === 'LM')) {
          if (ground && W.t < W.ruck.rollAt + (S.fp_go_s ?? 0)) return to(me, m[0] - (S.fp_lm_side_m ?? 9), m[1] + (S.fp_lm_depth_m ?? 4), 6, 1.5);
          return runAt(me, me.p[0] - (S.fp_out_x ?? 4), me.p[1] - (S.fp_out_y ?? 4), PHY.vmax); // running out at pace, 45 degrees
        }
        if (half) { if (me.mem.stepT == null) me.mem.stepT = W.t; return W.t - me.mem.stepT > (S.fp_shape_s ?? 0.35) ? { vx: 0, vy: -2, pass: 'LM' } : { vx: 3, vy: -2 }; }
        // LL and LW wide and a few metres deep, outside LM's run.
        if ((id === 'LL' || id === 'LW') && !(car && car.id === id)) { const lm = P.LM; if (car && car.id === 'LM') return outside(W, me, car, -1); return to(me, me.lane ?? me.p[0], Math.max(lm.p[1] + (id === 'LL' ? 2 : 4), m[1] + 1), PHY.vmax, 1.5); }
        if (car && car.id === 'LM') { if (id === 'LM') return readAndPlay(W, me, { options: ['LL', 'LW'] }); return outside(W, me, car, -1); }
        if (car && car.id !== 'RM') { if (id === car.id) return readAndPlay(W, me, { options: ['LL', 'LW', 'LM'].filter(x => x !== id) }); return outside(W, me, car, -1); }
        return hold();
      }
    }
    return hold();
  };
}
