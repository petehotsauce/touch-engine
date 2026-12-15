---
id: E-RETREAT-01
tier: engine
title: Retreating to the onside line
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { retreat_ms: 3.3, turn_s: 0.3, zone_m: 13, midfield_retire_m: 7.2 }
exceptions: []
tests: []
source: Extracted from playbook v299 (RETREAT, RETIRE), 14 Dec 2026
since: v299
status: in-engine
---
After a touch, defenders jog back at 3.3 m/s, taking 0.3 s to turn. In midfield drives they retire to 7.2 m.

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** 7.2 m in midfield drives is your setting from 13 Dec (the line ends slightly deeper than 7 m). Tap-off and the first rucks use 7 m exactly.

**The toucher's plant (Pete, 15 Dec 2026):** the toucher retreats on his corner angle with his hips turned. When he reaches onside he has to plant for 0.3 s (turn_s) before he can push off in a new direction. The rest of the line backs off facing the ball; braking out of that backpedal (E-PHYS-01) is their limit. Applying the plant to the whole line broke the wave defence: every defender paused at once and the drive walked through.
