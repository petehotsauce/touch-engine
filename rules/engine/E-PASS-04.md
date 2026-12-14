---
id: E-PASS-04
tier: engine
title: "Passes are placed into the receiver's running line"
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: {}
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: a simple rule, as we had for the 3 v 2"
since: null
status: in-new-engine
---
Every pass is placed into the receiver's running line, so he catches it without breaking stride. While the ball is in the air he keeps running that line flat out.

**In the model (engine/world.js):** the line is the receiver's direction of travel at the moment of the pass (straight up the pitch if he is standing). The passer aims where he will be after the flight, running that line from his current speed with the E-PHYS-01 acceleration; the receiver's brain is set aside while the ball is in the air and he runs the line at top speed. The forward-pass check (by the hands) still applies.
