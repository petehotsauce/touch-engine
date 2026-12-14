---
id: C-DUMP-01
tier: coaching
title: The dumper wins the ruck
fit_ref: null
scope: { phases: [all], roles: [], defences: [all] }
settings: { square_m: 0.4, won_forward_m: 0.8, won_side_m: 0.5, lost_delay_s: 0.3 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026
since: null
status: behind-switch
---
The dumper always tries to win the ruck. A defender who gets square on can use his body to slow the roll ball. With footwork the dumper gets to the side of the toucher, which already hurts that defender's chance of getting onside and puts their onside line further back.

**Why:** A won ruck means a fast ball and a defence still getting back.

**In the model (v301, physics switch):** At each touch, if the toucher is square in front of the carrier (within 0.4 m sideways), the ruck is lost and the roll ball takes 0.3 s longer. Otherwise the ruck is won: the mark moves 0.8 m forward and 0.5 m to the side away from the toucher, so their onside line is 0.8 m further back.
