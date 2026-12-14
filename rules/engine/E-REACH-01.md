---
id: E-REACH-01
tier: engine
title: Touch reach
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { reach_m: 1.32, midfield_reach_m: 1.6, chase_from_behind_m: 1.9 }
exceptions: []
tests: []
source: Extracted from playbook v299 (REACH, MREACH, dRead), 14 Dec 2026
since: v299
status: in-engine (to be replaced, see E-PHYS-01, E-DIR-01, E-HIPS-01, E-REACH-02)
---
A defender makes the touch when within 1.32 m of the carrier (1.6 m in midfield drives; 1.9 m for a named chaser coming from behind in a scripted read).

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** The three values grew from separate fixes. One reach with a from-behind allowance would be cleaner.
