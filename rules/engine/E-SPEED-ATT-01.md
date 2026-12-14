---
id: E-SPEED-ATT-01
tier: engine
title: Attacker running speeds
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { auto_ms: 5.4, max_ms: 7.0, accel_ms2: 9, back_door_ms: 6.5 }
exceptions: []
tests: []
source: Extracted from playbook v299 (SPEED, BDOOR), 14 Dec 2026
since: v299
status: in-engine (to be replaced, see E-PHYS-01, E-DIR-01, E-HIPS-01, E-REACH-02)
---
Attackers cruise at 5.4 m/s on lines the engine fills in, reach up to 7 m/s on drawn runs, and accelerate at 9 m/s². A back-door sweep runs at 6.5 m/s.

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** **Question:** attackers accelerate almost twice as fast as defenders (9 against 5 m/s²) and can reach a higher top speed. Level 0 is meant to be one set of physics for everybody, with differences coming from the situation (running forward against backpedalling, reacting against acting). To agree whether to keep this or unify it.
