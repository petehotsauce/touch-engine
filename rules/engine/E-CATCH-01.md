---
id: E-CATCH-01
tier: engine
title: Catching
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { clean_window_m: 0.5, reach_window_m: 1.2, slowed_factor: 0.7, behind_catch_slowed_factor: 0.5 }
exceptions: []
tests: []
source: Pete asked 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: null
status: proposed
---
A ball within 0.5 m of the receiver's hands, in front of or beside him, is caught at full pace. Up to 1.2 m away he stretches and catches it but slows to 70% of his speed. A ball behind him (thrown where he was, not where he is going) is caught at 50% speed. Further away it is dropped: a dropped ball is a changeover.

**Why:** A lead pass that lets the runner hit the line at pace is the point of a lot of what you coach; a poor pass should cost speed, not be free.

**In the model:** The engine already throws to where the runner will be (leadPass); this adds the cost of getting it wrong.
