---
id: E-TURN-01
tier: engine
title: Change of direction costs time
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { trigger_ms: 4.0, window_s: 1.0, penalty_s: 0.9 }
exceptions: []
tests: []
source: Extracted from playbook v299 (CHECKD), 14 Dec 2026
since: v299
status: in-engine (to be replaced, see E-PHYS-01, E-DIR-01, E-HIPS-01, E-REACH-02)
---
A defender running across at more than 4 m/s who has to reverse within a second loses 0.9 s.

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** This is the 'turning handicap' from your level 1 list; applies to defenders only.
