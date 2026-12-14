// Small scenarios used by the tests and the lab page.
import { createWorld, run } from './world.js';
import { setDefence } from './defence/set.js';
import { basicAttack } from './attack/basic.js';

const A = (id, x, y, o = {}) => ({ id, team: 'A', p: [x, y], lane: x, brain: basicAttack, ...o });
const D = (id, x, y, o = {}) => ({ id, team: 'D', p: [x, y], brain: setDefence(o.cfg), ...o });

/** 3 on 2 (C-ATT-3V2-01): three attackers 7 m apart against two defenders. */
export const threeOnTwo = (seed = 1) => {
  const j = k => ((seed * 9301 + k * 49297) % 233280) / 233280 - 0.5; // small start differences
  return createWorld({ seed, onY: 12, ball: 'M', endOnTouch: true, players: [
    A('L', 18 + j(1), 22 + j(2)), A('M', 25 + j(3), 21 + j(4)), A('R', 32 + j(5), 22 + j(6)),
    D('dL', 21.5 + j(7), 12), D('dR', 28.5 + j(8), 12),
  ] });
};

/** Six a side, set defence, attack in a flat line 10 m out: who marks whom (C-DEF-MARK-01). */
export const setLine = (seed = 1) => createWorld({ seed, onY: 15, ball: 'LM', players: [
  A('LW', 4, 25), A('LL', 13, 25), A('LM', 21, 24), A('RM', 29, 24), A('RL', 37, 25), A('RW', 46, 25),
  D('dLW', 6, 15), D('dLL', 14.5, 15), D('dLM', 22, 15), D('dRM', 28, 15), D('dRL', 35, 15), D('dRW', 44, 15),
] });

export const runScenario = (make, seed, tMax = 12, frames = false) => run(make(seed), tMax, { frames });

/** The fix before a 32 (C-ATT-FIX-01): our right middle accelerates into the gap outside their right middle. */
export const fix32 = (seed = 1, { read = true } = {}) => createWorld({ seed, onY: 14, ball: 'RM', endOnTouch: true, players: [
  A('LM', 21, 22), A('RM', 27, 21, { lane: 31.5, ...(read ? {} : { brain: (W, me) => ({ vx: (31.5 - me.p[0]) * 1.5, vy: -8 }) }) }), A('RL', 36, 22),
  D('dLM', 22, 14), D('dRM', 28, 14), D('dRL', 35, 14),
] });
