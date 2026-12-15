---
id: B-TAXI-01
tier: block
title: "Taxi (tap-off move)"
fit_ref: null
scope: { phases: [midfield], roles: [attack], defences: [all] }
settings: { r1_carry_ms: 7.5, carry_ms: 6, wait_side_m: 3, wait_depth_m: 4, wait2_side_m: 1.5, wait2_depth_m: 3, pop_depth_m: 2.5, offload_after_s: 0.4, wrap_side_m: 3, wrap2_side_m: 2.5, wrap2_depth_m: 1.5, next_half_depth_m: 2 }
exceptions: []
tests: []
source: "Jon, Classroom ('Tap off move - Taxi'); Pete, 15 Dec 2026"
since: 2026-12-15
status: in-new-engine
---
Two 32 Shorts in the same direction to get to the line, then the runner offloads to the half, who runs back the other way. On the right, players start LW, LL, RL, LM, RM, RW. LM taps and takes the touch in the gap between their right middle and right link; RM is half, pops to RL on the 32 Short line into the same gap and wraps; RL takes the touch; LM is half, pops to RM on the same line and wraps; RM always gives it to LM (part of the move, not a read), who runs back into the other 32 channel (between their left middle and link). From there the attack goes into the move decided beforehand; in the model, the read.

How to defend it (Jon): the middle and link not involved in the first touches drop hard to be onside, then push up hard after the second touch to shut down the wrapper.

**As Pete runs it (15 Dec 2026), on our engine's 32 Short.** RM taps, fixes their middle and dumps in the 32 channel; RL is half and pops to LM on the short line, then wraps round behind him to his inside; LM runs it hard and takes the touch himself (no pass: part of the move); RM, having dumped, moves forward behind him to be the next half. The second ruck is a 3-man drive: RM half, RL off his wrap arcs in to be the runner, LM dumps and splits out. RL then sets up the 32 on the left: their link shoots at him, RM wraps round on a wide, even slightly backward arc; their link holds, the long ball looped over the top to LL, who draws him out and feeds it back infield to the middle. The set-up exceptions apply to these passes (back, long, over an unengaged man).

**Revised (Pete, 15 Dec 2026).** LM carries into the second touch attacking the gap between their left middle and their RL, drawing two; he eases for his support (C-ATT-CONNECT-01) but never stops attacking it. After the quick release RL feeds the wrap and RM drags their left middle across his face toward LL (C-ATT-DRAG-01), taking the touch wide for the left 32. No long ball out to LL from RL or RM: it pulls the attack out of shape. At the second ruck RL reads the shooters (C-ATT-SHOOTER-01): their left middle and RL are going back, their LL is set, so RL holds it and draws their LL in before feeding the wrap.

**Third ruck, the left 32 Short (Pete, 15 Dec 2026).** Taxi is a set play: the team knows the drag ends in a touch and a 32 Short on the left. LL reads the trigger and gets to half on RM's heels; RL sits infield and deep instead of running on as the drive runner, then strikes on the short line into the left 32 channel; RM dumps and splits out; LL wraps inside. The left side drifts in with the ball rather than holding its zone.
