---
id: C-ATT-SWEEP-01
tier: coaching
title: "The sweeper takes off: collects at full speed and keeps his arc"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { outside_m: 1.5, level_m: 4 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: the short screen isn't working because the winger isn't taking off; applies to every sweeper play (e.g. 33 Backdoor)"
since: null
status: in-new-engine
---
A sweeper, a runner arcing round to collect the ball, takes off: he waits deep, times his run so he collects at full speed, and keeps his outward arc after the catch until he is outside the defender he is beating. Then he straightens and plays: in the 32 Short screen the winger gets outside their non-touching middle, making a 3 on 2 with our far link and wing.

**In the model (engine/attack/read.js: takeOff, sweepArc):** takeOff holds him at his waiting spot until the time he needs to reach the catch point flat out equals the time left to the catch, then he goes, through the catch point and on along his arc. sweepArc keeps him bending outward, aiming 2.25 m outside his defender and 4 m in front of him (round him, not past him: a flatter arc), until he is 1.5 m outside him (or past him); the core read can still make him pass if a defender commits on him; then the scan takes over. Used by B-32-SCREEN-01; the 33 Backdoor's sweeper will use it when that play is built.
