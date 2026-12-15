---
id: C-DEF-RETIRE-01
tier: coaching
title: Retiring starts when the touch is imminent
fit_ref: null
scope: { phases: [line], roles: [], defences: [all] }
settings: { slip_cover_m: 8, slip_depth_m: 1.5 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026
since: null
status: in-new-engine
---
Once a touch is imminent the defence may start to retire (as the FIT rules allow), and at the same moment the half moves into position (C-HALF-01).

**In the model:** Defenders start retiring when the touch is made. To change: start when the touch is about to be made.

**Not the man covering the slip (Pete, 15 Dec 2026).** A defender whose own attacker is in slip range of the carrier (within `slip_cover_m`, no more than `slip_depth_m` deeper) does not retire early: he stays to take that man if the ball is slipped before the touch. Nor does the man whose own attacker has the ball.
