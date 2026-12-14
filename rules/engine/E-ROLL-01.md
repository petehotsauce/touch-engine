---
id: E-ROLL-01
tier: engine
title: Line attack starts rolling
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { roll_start_ms: 5 }
exceptions: []
tests: []
source: Claude, 14 Dec 2026, from the new physics tests
since: v302
status: behind-switch
---
In line attack our players are already moving into their lines when the move starts, so each starts at the speed of his first drawn segment, up to 5 m/s, instead of from standstill.

**Why:** With the new acceleration a standing start costs about half a second, which no real line attack gives away.
