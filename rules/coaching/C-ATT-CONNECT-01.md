---
id: C-ATT-CONNECT-01
tier: coaching
title: Don't get away from your support (multiphase)
fit_ref: null
scope: { phases: [midfield, line], roles: [attack], defences: [all] }
settings: { on: true, half_m: 1.5, runner_m: 3.5, slow_per_m: 2, min_ms: 2, draw_min_ms: 6.5 }
exceptions: ["A clean line break: then he goes.", "Drawing two defenders: he eases for his support but keeps attacking the gap (never below draw_min_ms, 6.5 m/s)."]
tests: []
source: "Pete, 15 Dec 2026 (Taxi: LM carried too hard at the second ruck)"
since: 2026-12-15
status: in-new-engine
---
When playing several phases, the ground one carrier makes matters less than the shape of the attack. A carrier who runs away from his support leaves the next half late and the next runner out of position, and the next phase stutters. So the carrier keeps his support connected: if his next half is more than `half_m` from him, or his next runner more than `runner_m`, he slows (by `slow_per_m` for every metre they are adrift, down to `min_ms`) and takes the touch where the move wants it.

**In Taxi:** LM, carrying into the second touch, slows and takes the touch on their left middle; RM is right there as half and RL has wrapped, so the quick release can stretch their middle for a strong 32 platform on the left.

**Drawing two is prized (Pete, 15 Dec 2026).** The slowing never turns into a stop: a carrier attacking the gap between two defenders, drawing both in, disrupts the defence more than anything, so he eases (not below `draw_min_ms`) and keeps attacking it. In Taxi LM attacks the gap between their left middle and their RL.
