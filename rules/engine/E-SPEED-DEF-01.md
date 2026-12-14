---
id: E-SPEED-DEF-01
tier: engine
title: Defender running speeds
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { forward_ms: 6.6, backpedal_ms: 4.8, lateral_ms: 4.6, diagonal_ms: 5.8, accel_ms2: 5 }
exceptions: []
tests: []
source: Extracted from playbook v299 (SPEED), 14 Dec 2026
since: v299
status: in-engine (to be replaced, see E-PHYS-01, E-DIR-01, E-HIPS-01, E-REACH-02)
---
Defenders run forward at up to 6.6 m/s, backpedal at 4.8, shuffle sideways at 4.6 and run diagonally at 5.8, accelerating at 5 m/s².

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** Each defence also scales these: aggression (AGG_DEF, 0.25 wave to 0.9 press) sets how hard they push up; wave backpedals at 3.4 m/s (WAVE.sback).
