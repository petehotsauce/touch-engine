---
id: C-DUMP-01
tier: coaching
title: The dumper wins the ruck
fit_ref: null
scope: { phases: [all], roles: [], defences: [all] }
settings: { square_m: 0.4, won_forward_m: 0.8, won_side_m: 0.5, lost_delay_s: 0.6, roll_s: 0.35, toucher_beaten: 0.9, hard_close_ms: 4.0, hard_angle_deg: 30, adjust_s: 0.8, shoot_ms: 3.0, flat_ms: 1.5, wrap_threat_m: 3.0 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026
since: null
status: behind-switch
---
The dumper always tries to win the ruck. A defender who gets square on can use his body to slow the roll ball. With footwork the dumper gets to the side of the toucher, which already hurts that defender's chance of getting onside and puts their onside line further back.

**Getting square is a contest against time (Pete, 14 Dec 2026):** a defender who shoots up and reaches the carrier early is square: the runner can't adjust and loses the ruck. If the runner has more time, and above all if the defender is flat-footed, subtle footwork gets him to the side. A credible wrapping threat makes the defender hesitate and go flat-footed.

In the new engine: closing at 3 m/s or more within 0.8 s of the runner getting the ball → square (ruck lost); closing under 1.5 m/s, or the runner has had the ball 0.8 s or more → stepped (ruck won); otherwise the 0.4 m sideways test. A team-mate within 3 m of the carrier moving across (a wrap) makes the biter hesitate once.

**Why:** A won ruck means a fast ball and a defence still getting back.

**In the model (v301, physics switch):** At each touch, if the toucher is square in front of the carrier (within 0.4 m sideways), the ruck is lost and the roll ball takes 0.3 s longer. Otherwise the ruck is won: the mark moves 0.8 m forward and 0.5 m to the side away from the toucher, so their onside line is 0.8 m further back.

**Square by running through (Pete, 14 Dec 2026: a piston should see a majority of square touches):** a toucher closing at 4 m/s or more from straight in front (within 30 degrees) makes the touch square even if the runner has had the ball longer than 0.8 s. Square: ruck lost, no forward or side gain for the mark, and the roll is 0.3 s slower; the toucher is close to the mark, so he has less to go back.

**Square touch, slower ruck (Pete, 14 Dec 2026):** a square touch now delays the roll by 0.6 s (was 0.3 s, which was mostly hidden by the half still arriving). Touch to pick-up: about 1.0 s after a square touch, against about 0.7-0.8 s after a read touch. Piston: 3.3 m a touch over the first three (was 3.7); wave, line hold unchanged (they make no square touches).

**The toucher is beaten (Pete, 14 Dec 2026):** in 90% of rucks (a seeded roll per ruck) the touching middle is out of the next phase: he cannot be the one to make the next touch. His neighbours always assume he is beaten (the policy's cover, set in each line policy: corner–shut link, corner–hold middle, man on middle, squeeze both, Claude's first guess, to confirm).
