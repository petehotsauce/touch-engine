---
id: D-PISTON-01
tier: defence
title: "4-2 piston (Lions)"
fit_ref: null
scope: { phases: [line, midfield], roles: [defence], defences: [D-PISTON-01] }
settings: { shoot_speed_ms: 8, extra_link_touches: [1, 3], mid_x_m: 1, link_x_m: 3.5, link_aim_m: 1.5, winger_in: 0.2, winger_up_m: 2, winger_speed_ms: 4, load_back_m: 0, go_m: 1.5, go_early_s: 0.4, shoot_lead_s: 0.3, flat_after_touch: 3, squeeze: 0.3 }
exceptions: []
tests: []
source: "Lions playbook (Pete, 13-14 Dec 2026): 4-2 piston in the policy library"
since: null
status: in-new-engine
---
**How it works (Pete, 14 Dec 2026):** every other man in the line goes up, e.g. LW LM RL, then LL RM RW on the next touch (odds and evens). The middle opposite the ball carrier goes up with the link on the far side; the winger on the middle's side steps up and in slightly. The other three are the next line, set on the onside line, and step up on the next touch. On the first and third touches the near link goes up too (Pete thinks this covers the attack's box better; to confirm). After the third touch the line goes flat (Lions sheet).

**In the model:** the first touch goes to the group whose middle is nearer the ball, then they alternate. The shooters get set on the onside line (middle 1 m, link 3.5 m out from the ruck on his own side), square and watching the half, go on his hands at 8 m/s; the middle aims at the ball carrier, the links at the space just outside him on their side. The engaged winger moves 20% of the way in towards the ruck and 2 m up (at 4 m/s) once the ball is lifted.

**Results (drive from our 7 m line, 8 runs):** metres per touch 4.0, 4.5, 4.0 while the piston runs (4.2 average; Pete's target about 3.5), then 5.2, 6.6, 3.4 once it goes flat. 3 tries in 8, all after it went flat (touches 4-6): the change from piston to flat leaves gaps. Touches 1-3 are made by the middles in turn (LM, RM, LM).

**Earlier versions (replaced):** the middle and the link on the same side going up (Pete: no, every other man); before that, a second line of two holding 7.5 m behind the ball and shooting at the next pick. Pete: wrong; wingers were getting involved too much.
