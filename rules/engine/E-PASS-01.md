---
id: E-PASS-01
tier: engine
title: Pass flight
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { ball_ms: 14, release_s: 0.12 }
exceptions: []
tests: []
source: Extracted from playbook v299 (leadPass), 14 Dec 2026
since: v299
status: in-engine (to be replaced, see E-PASS-02)
---
A pass travels at 14 m/s, plus 0.12 s to release, and is thrown ahead to where the receiver will be.

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** Pass types (flat, lob, pop, long) are not separate yet; needed for level 4.
