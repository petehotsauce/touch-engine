---
id: D-PISTON-01
tier: defence
title: "4-2 piston (Lions)"
fit_ref: null
scope: { phases: [line, midfield], roles: [defence], defences: [D-PISTON-01] }
settings: { hold_back_m: 7.5, shoot_speed_ms: 6, flat_after_touch: 3, squeeze: 0.3 }
exceptions: []
tests: []
source: "Lions playbook (Pete, 13-14 Dec 2026): 4-2 piston in the policy library"
since: null
status: in-new-engine
---
Four defenders shoot up hard on each touch (the ball, the first receivers and the space towards the box) while two hold a second line about 7.5 m behind the ball. On the next touch they swap: the two who held shoot with the two furthest forward, and the toucher and the deepest of the rest hold. After the third touch the shooters stop and the line goes flat for touches 4 and 5.

**In the model:** holders = the last toucher and the defender furthest from the ball; shooters come up at 6 m/s (Claude's setting) to about 1 m in front of their man.
