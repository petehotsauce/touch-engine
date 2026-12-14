---
id: D-PISTON-01
tier: defence
title: "4-2 piston (Lions)"
fit_ref: null
scope: { phases: [line, midfield], roles: [defence], defences: [D-PISTON-01] }
settings: { hold_back_m: 7.5, hold_x_m: 2, holder_pick: spot, shoot_speed_ms: 8, shooters: 2, load_x_m: 2.5, load_back_m: 0, go_m: 1.5, go_early_s: 0.4, shoot_lead_s: 0.3, offside_cost: 0.25, flat_after_touch: 3, squeeze: 0.3 }
exceptions: []
tests: []
source: "Lions playbook (Pete, 13-14 Dec 2026): 4-2 piston in the policy library"
since: null
status: in-new-engine
---
Four defenders shoot up hard on each touch (the ball, the first receivers and the space towards the box) while two hold a second line about 7.5 m behind the ball. On the next touch they swap: the two who held shoot with the two furthest forward, and the toucher and the deepest of the rest hold. After the third touch the shooters stop and the line goes flat for touches 4 and 5.

**Who works it (Pete, 14 Dec 2026; Lions sheet; Touch Screen midfield press):** only the middles and links shoot and hold; the links cover and the touches come from links and middles. The wingers stay on the line holding the width (in the Touch Screen press a winger blocks the last pass on touch 1, but doesn't touch).

**In the model (14 Dec 2026):** holders = the last toucher and the defender who can get to the holding spot soonest (2 m either side of the ball, 7.5 m behind it); they turn and run if they have more than 2.5 m to go. Shooters = the last holders if they are onside, else the two who can be beside the ruck soonest. While the ball is on the ground they stand on the onside line, 2.5 m either side of the mark, square and watching the half (no reaction delay, so they don't drift back through the pick). They go on the half's hands at 8 m/s to where the pass goes, and on at the runner until the touch. After the third touch the line goes flat (Lions sheet).

**Target (Pete, 14 Dec 2026):** a good piston allows about 3.5 m a touch. Drive from our 7 m line, 8 runs, metres per touch: 3.8, 2.8, 4.9 while the piston runs (3.8 average), then 6.3, 6.4, 5.8 once it goes flat; one try in 8. Touches: middles 28, links 19, wingers 0 (before the change: wingers made 8 of 46). Keeping the piston going all set gives 6.6, 7.4, 5.4 for touches 4-6 and no tries: the men who shot can't get 7.5 m back in time, so it wears out.
