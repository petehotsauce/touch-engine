---
id: C-GEN-RESET-01
tier: coaching
title: A failed attempt to score resets both sides
fit_ref: null
scope: { phases: [line], roles: [attack, defence], defences: [all] }
settings: { on: true, zone_m: 5.5, reset_s: 3, depth_m: 3, jog_ms: 4, ready_s: 0.6, out_m: 3, vuln_out: 1 }
exceptions: ["A pre-called phase: the 32's second phase, or a phase of a scripted move.", "An obvious vulnerability: a defender other than the toucher caught upfield of the ball (more than out_m), out of the line."]
tests: []
source: "Pete, 15 Dec 2026"
since: 2026-12-15
status: in-new-engine
---
A touch made when the attack is at full stretch, within `zone_m` (5.5 m) of the line, is a failed attempt to score. Bringing the ball back takes the attack a while, which gives the defence ample time to get set; and with the defence already set, the attack is in no rush. Both structures reset.

**In the model:** the ball is played `reset_s` (3 s) later than a normal ruck. Meanwhile every attacker except the dumper and the half jogs (at most `jog_ms`) back into his line shape, his own lane `depth_m` behind the mark; the defenders get back onside and set under their own policy. Play restarts from there.

**Exceptions:** the 32's second phase or any pre-called scripted phase (the quick ruck is the point of it), and an obvious vulnerability to exploit: a defender other than the toucher caught more than `out_m` upfield of the ball, out of the line.
