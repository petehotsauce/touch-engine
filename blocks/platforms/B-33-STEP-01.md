---
id: B-33-STEP-01
tier: block
title: "33 Backdoor: bounce (step back)"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { look_wide_m: 6, drift_ms: 1.5, step_m: 3.5, arc_room_m: 5, back_m: 2, back_s: 0.6 }
exceptions: []
tests: []
source: "Pete, 16 Dec 2026"
since: 2026-12-16
status: in-new-engine
---
The same set-up as the 33 Backdoor Standard (B-33-01), played in anticipation of, or in response to, the defence overcommitting to the backdoor runner's outside. The runner sweeps round the back of the ruck as usual; once he is past the ball and a defender outside him drifts out with him (faster than `drift_ms`) or stands in his way (within `step_m`), he goes back to the other side of the ruck: with room (the nearest man `arc_room_m` or more away) he arcs back, with less he steps back hard. He aims `back_m` past the ruck on the far side, short of their other middle, for `back_s` at most, then attacks what is in front of him. The dumper and the half are his inside options. See engine/attack/plays33.js (backdoor).
