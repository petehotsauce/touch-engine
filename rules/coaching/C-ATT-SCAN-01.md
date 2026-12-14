---
id: C-ATT-SCAN-01
tier: coaching
title: "Scan for the gap (core running line)"
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: { on: true, ahead_m: 15, across_m: 15, touchline_m: 0.5, defender_ms: 5, heels_behind_m: 2.5, across_cost: 0.15, prefer_m: 1.5, prefer_radius_m: 4, keep_m: 0.75 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: against the corner hold the wrapper should be scanning, see the gap behind their far link and aim for it; make scanning core for every ball carrier, with the play's line as a preference"
since: null
status: in-new-engine
---
Every ball carrier, every moment he has no read on (C-ATT-READ-01), scans the defenders in front of him and runs at the best gap, aiming at the heels of the defenders either side of it. He keeps scanning as he runs, so his line bends as the defence moves. The play's line is a preference, not a fixed target: a gap near it is worth a little more, so the play's line wins unless another gap is clearly better.

**In the model (engine/attack/read.js, scan):** gaps are between neighbouring onside defenders in front of him (within 15 m ahead and across), and between the end defenders and the touchlines. He aims at the middle of the gap, 2.5 m behind the nearer of the two. A gap's score is the least room any defender in front leaves on his path when he gets there: the defender's distance from the path, less his reach, less 5 m/s times the time the carrier takes to get there; less 0.15 for every metre across (the long way round costs ground). A gap within 4 m of the play's preferred point gets up to 1.5 m more; the gap he is already running at gets 0.75 m more, so he doesn't flicker between two. With nobody in front he runs straight. Setting `on: false` brings back the plays' hand-written lines.

**32 Short preferences:** the runner, the heels of their near link (0.8 m inside, 2.5 m behind); the wrapper, the heels of their far link.
