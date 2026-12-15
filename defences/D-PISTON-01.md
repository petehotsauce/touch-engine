---
id: D-PISTON-01
tier: defence
title: "4-2 piston (Lions)"
fit_ref: null
scope: { phases: [line, midfield], roles: [defence], defences: [D-PISTON-01] }
settings: { players: 3, shoot_speed_ms: 8, extra_link_touches: [], first_set: true, first_cover: true, first_mid_cover: 0.1, first_link_lane: 0.85, first_link_ms: 7, winger_shoot: true, winger_shoot_ms: 6, winger_gap_m: 2, mid_x_m: 1, link_x_m: 3.5, link_aim_m: 1.5, winger_band_m: 15, winger_in_m: 1.5, winger_up_m: 2, winger_speed_ms: 4, winger_engage_m: 7, winger_off_m: 2, load_back_m: 0, go_m: 1.5, go_early_s: 0.4, shoot_lead_s: 0.3, flat_after_touch: 3, line_system: shut, line_m: 12, broken_flat: true, broken_from_touch: 2, broken_offside_m: 3, onside_m: 5, flat_depth_m: 0, flat_drop_m: 6, flat_engage_m: 2.5, squeeze: 0.3 }
exceptions: []
tests: []
source: "Lions playbook (Pete, 13-14 Dec 2026): 4-2 piston in the policy library"
since: null
status: in-new-engine (closed off 14 Dec 2026)
---
**How it works (Pete, 14 Dec 2026):** every other man in the line goes up, e.g. LW LM RL, then LL RM RW on the next touch (odds and evens). The middle opposite the ball carrier goes up with the link on the far side; the winger on the middle's side steps up and in slightly. The other three are the next line, set on the onside line, and step up on the next touch. On the first and third touches the near link goes up too (Pete thinks this covers the attack's box better; to confirm). After the third touch the line goes flat (Lions sheet).

**In the model:** the first touch goes to the group whose middle is nearer the ball, then they alternate. The shooters get set on the onside line (middle 1 m, link 3.5 m out from the ruck on his own side), square and watching the half, go on his hands at 8 m/s; the middle aims at the ball carrier, the links at the space just outside him on their side. The engaged winger moves 20% of the way in towards the ruck and 2 m up (at 4 m/s) once the ball is lifted.

**Results (drive from our 7 m line, 16 runs, runner attacking the toucher's hole):** 3.9, 3.2, 5.2 m a touch while the piston runs (4.1 average; Pete's target about 3.5), then 6.8, 7.0, 6.8 once it goes flat; no tries. Flat phase (Pete: conservative, no line breaks): nobody shoots; only the man on the ball goes forward, the rest hold the onside line, and drop early once a touch is near. Wingers stay within 10 m of their touchline (the engaged winger steps 1.5 m in from that and 2 m up), unless the carrier comes within 7 m of them.

**Earlier versions (replaced):** the middle and the link on the same side going up (Pete: no, every other man); before that, a second line of two holding 7.5 m behind the ball and shooting at the next pick. Pete: wrong; wingers were getting involved too much.

**Why the third touch is weaker (14 Dec 2026):** the group that shot on touch 1 is still about 1 m offside at the third pick. The second ruck is very quick (touch to pick as little as 0.36 s: the half is on the carrier's heels and the ball can be played 0.35 s after the touch). Tried: replacing an offside shooter with an onside middle or link at the pick (kept; nobody else is onside either), turning and running back to the line (kept), the next line setting deeper (worse). A longer roll moves the third touch to about 4 m (0.7 s) but also changes the agreed wave result, so it is left for Pete to decide.

**Square touches (Pete, 14 Dec 2026):** a piston should see mostly square touches: shorter way back for the toucher and a slower ruck. With the C-DUMP-01 hard-close rule, the second touch is square in 13 of 16 runs; the third touch is still read (the shooter is still getting back and arrives at about 2 m/s). Metres per touch while the piston runs: 3.9, 2.7, 4.6 (3.7 average; target about 3.5), 0 tries in 16. Defenders a long way offside already turn and run: the physics turns the hips whenever backing off is too slow (E-HIPS-01).

**Closed off (14 Dec 2026).** Final state, drive from our 7 m line, 16 runs: 3.9, 2.7, 4.6 m on the three piston touches (3.7 average; target about 3.5), then 6.8, 7.2, 7.5 m once the line goes flat; no tries; never within 12 m by the fourth touch. Second touch square in 13 of 16 runs. The third touch stays a read touch: the shooter is back onside at the pick but starts from a standstill on the line, so he only covers about 2.5 m before the runner reaches him. Tried and left out (made it worse or changed nothing): loading 1-2 m deeper for a run-up, setting the shooters closer to the ruck, aiming the middle at the hole, shooting through without easing off, a slower ruck (changes the agreed wave result). Tests: about 3.5 m a touch while it runs, more than the line hold, square touches on the second touch, middles and links only.

**After the slower square ruck (C-DUMP-01, 0.6 s):** 3.3 m a touch over the three piston touches, no tries in 16.

**Pistons broken (Jon; Pete, 15 Dec 2026).** Once the attack takes a touch on the second line (the toucher was not one of that phase's shooters), or the touch comes so far on that the next shooting middle is still more than `broken_offside_m` offside (more than he can make up before the ball is played), no defender is onside and set to shoot at the next runner, so the line goes flat straight away rather than waiting for the third touch: the links hold back, the middles recover. In Taxi the second touch breaks the pistons, which leaves room for the 32 set-up on the left.

**Into the line defence (Pete, 15 Dec 2026).** The piston is a midfield defence. Once the ball is within `line_m` (12 m) of their try line the team moves into its line defence policy (`line_system`, corner–shut by default, chosen in the lab) for the rest of the set. Between the pistons breaking and 12 m the line is flat.
