---
id: E-INTERCEPT-01
tier: engine
title: Interceptions and knock-downs
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { hand_reach_m: 1.0, jump_reach_height_m: 2.4, react_s: 0.3, catch_prob: { within_0_5m: 0.7, within_1m: 0.3 }, knock_down_prob_extra: 0.2 }
exceptions: []
tests: []
source: Pete asked 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: v300
status: behind-switch
---
A defender can play a ball in flight if its path passes within 1 m of him, below 2.4 m (what he can reach jumping), in front of or beside his hips, and he has had 0.3 s since the pass to react. If it passes within 0.5 m he catches it about 70% of the time; within 1 m about 30%. A further 20% of the time he gets a hand to it without catching it (knock-down). What happens next follows FIT rules 12.1–12.7 (L-INTERCEPT-01); a caught interception gives the defence the ball with the count at zero.

**Why:** Gives every pass a measurable risk: slow passes, lobs that come down near a defender, and passes across a defender who is facing the ball are the dangerous ones. A defender who has turned his hips to chase can't intercept behind him, the same rule as touching (E-REACH-02).

**In the model (v300, switch):** a defender facing the ball, onside, who gets within 0.5 m of it in flight at least 0.3 s after the pass takes it (the 70% case is treated as certain for now); within 1 m it is logged as a risk (icpRisk event). Knock-downs and the probabilities are not used yet.
