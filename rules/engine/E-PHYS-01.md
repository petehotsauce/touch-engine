---
id: E-PHYS-01
tier: engine
title: One set of physics for every player
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { top_speed_ms: 8.0, max_accel_ms2: 7.0 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: v300
status: behind-switch
---
Every player, attacker or defender, has the same top speed and acceleration. Acceleration falls in a straight line as speed rises: a = A0 × (1 − v / Vmax). A player starting from still gets about 7 m/s² and can't add speed once at 8 m/s.

**Why:** Defenders are not slower people. They lose because of the direction they have to run (E-DIR-01) and the way they face (E-HIPS-01), and the attack should win from that, not from a faster setting.

**In the model:** Replaces E-SPEED-DEF-01 and E-SPEED-ATT-01. The back-door speed setting (6.5 m/s) goes: a sweeper simply runs at top speed. Research basis: GPS profiles of rugby union players give maximal acceleration about 7.6–8.4 m/s² and top speed about 7.7–9.7 m/s (Pradel-Morand et al. 2024). 8.0 m/s and 7.0 m/s² are set a little below that for club touch players; per-player values can come later.
