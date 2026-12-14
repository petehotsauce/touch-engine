---
id: E-FIX-01
tier: engine
title: A defender is fixed when his hips are turned 90°
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { fix_hip_angle_deg: 90 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026
since: null
status: proposed
---
A defender is fixed when his hips have turned 90° or more away from facing up the pitch, for example because an attacker running an outside arc made him open up to chase out. If the attacker then steps back against the grain and accelerates inside, the defender must turn his hips back through 180°, taking about 0.5 s, and cannot reach behind him in the meantime (E-REACH-02).

**Why:** Fix on the outside, beat on the inside. This is how a step should beat a defender in the engine, rather than by speed.

**In the model:** The engine marks a defender as fixed whenever his hips pass 90°, so plays and tests can name it ("RL fixes their LM, then steps").
