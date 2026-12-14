---
id: E-DIR-01
tier: engine
title: Running backwards or sideways is slower
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { backward_factor: 0.65, sideways_factor: 0.6, backward_max_ms: 5.2, sideways_max_ms: 4.8 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: v300
status: behind-switch
---
A player's top speed depends on the direction he runs relative to where his hips face: full speed forwards, about 65% backwards (5.2 m/s) and 60% shuffling sideways (4.8 m/s). To go faster he has to turn and run, which takes time (E-HIPS-01).

**Why:** This is the defenders' natural disadvantage: retreating and sliding are slower than an attacker running forward.

**In the model:** Research basis: maximal backward running is about 70% of forward (6.4 against 9.1 m/s in Weyand et al., via Uthoff et al. 2018). 65% allows for retreating while watching the ball.
