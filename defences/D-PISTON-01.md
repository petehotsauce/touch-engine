---
id: D-PISTON-01
tier: defence
title: "4-2 piston (Lions)"
fit_ref: null
scope: { phases: [line, midfield], roles: [defence], defences: [D-PISTON-01] }
settings: { hold_back_m: 7.5, shoot_speed_ms: 8, shooters: 2, load_x_m: 2.5, load_back_m: 1, go_m: 1.5, go_early_s: 0.4, shoot_lead_s: 0.3, flat_after_touch: 3, squeeze: 0.3 }
exceptions: []
tests: []
source: "Lions playbook (Pete, 13-14 Dec 2026): 4-2 piston in the policy library"
since: null
status: in-new-engine
---
Four defenders shoot up hard on each touch (the ball, the first receivers and the space towards the box) while two hold a second line about 7.5 m behind the ball. On the next touch they swap: the two who held shoot with the two furthest forward, and the toucher and the deepest of the rest hold. After the third touch the shooters stop and the line goes flat for touches 4 and 5.

**In the model (14 Dec 2026, Pete: the second line shoots when the dummy half picks up the ball):** holders = the last toucher and the defender furthest from the ball; they keep 7.5 m behind the ball. Shooters = the two who can be beside the ruck soonest. While the ball is on the ground they load 1 m behind the onside line, 2.5 m either side of the mark, square; as the half reaches the ball they start their run so they cross the line as he lifts it, with no reaction delay (they are watching for it). Then full speed (8 m/s) at where the pass goes, and on at the runner until the touch.

**Target (Pete):** on average the drive gets to halfway, about 20 m from y 55, without a wrap. **Not met yet:** about 46 m (8 seeds). The shooters can't reach the runner in time: the half lifts the ball about 0.9 s after the touch, the shooters have only just got back onside, and from a standstill they cover about 2.7 m in a second, so the runner is met about 5-6 m past the mark. The same geometry gives every line system about 6-7 m a touch.
