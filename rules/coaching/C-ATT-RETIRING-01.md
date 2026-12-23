---
id: C-ATT-RETIRING-01
tier: coaching
title: "The short runner takes on the retiring toucher"
fit_ref: null
scope: { phases: [line, midfield], roles: [attack], defences: [all] }
settings: { on: true, outside_m: 0.8, look_s: 0.4, link_m: 5, link_ms: 2, link_s: 0.5, cover_m: 5, cover_ms: 2, mid_s: 0.8, engaged_m: 4, step_m: 4, commit_ms: 1, commit_m: -0.8, lane_m: 1.2, catch_room_m: 0.5 }
exceptions: []
tests: []
source: "Pete, 23 Dec 2026"
since: null
status: in-new-engine
---
The short runner holds the ball and first tries to beat the retiring toucher on the outside, to see what options arise.

He reads, in this order:

1. **Both middles on him** (the toucher within 4 m, their other middle covering hard): pass inside to the wrapper.
2. **Their link bites in:** pass outside, to the dumper, then the winger.
3. **The toucher commits too hard to the corner:** step inside him. Then score, or if their other middle covers hard, pass to the wrapper.
4. **Nobody gets to him:** he beats the toucher on the outside and scores himself.

**Why:** the early pass outside moves the ball before any defender has committed, so it should be covered.

**In the model (engine/attack/read.js, beatRetiring):** replaces the corner call (C-ATT-CORNER-01) for the 32 Short runner. A toucher who isn't onside can't touch him, so he never triggers a pass. Once the runner is past the toucher, the core read (C-ATT-READ-01) takes over.
