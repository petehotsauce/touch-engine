---
id: C-ATT-WING-01
tier: coaching
title: "The winger keeps the width (line attack)"
fit_ref: null
scope: { phases: [line, attacking third], roles: [attack] }
settings: { on: true, outside_m: 1, k: 3, max_ms: 6, band_m: 8, third_m: 23.3, except: [screen, cindy, cindy-boy] }
exceptions: [their winger too far infield (he holds his width within band_m of the touchline instead), the winger as half, a set play that uses him (the 32 short screen), the 23 Backdoor (LW drifts infield with the play)]
tests: []
source: "Pete, 15 Dec 2026 (32 short v corner-hold: the winger took a long ball meant for the middle); Jon MacDonald, Executing overlaps"
since: null
status: in-new-engine
---
In line attack, while a team-mate is between the ball and him, the winger stays outside his opposite defender's outside shoulder. The ball meant for the middle or link then goes to them, and the winger is wide enough to finish. He comes in only when the man inside him has the ball (or it is in the air to him or to the winger himself), or when he is the half. Jon: close enough to catch the pass, wide enough to score before the defending winger can recover. Applies to every line play (Pete: all).

**In the model:** no further infield than 1 m outside his opposite defender; if he is inside that, he moves out at up to 6 m/s while keeping his forward run.

**Attacking third, and their winger too far infield (Pete, 15 Dec 2026: the wings bunched in Taxi).** The rule holds anywhere in the attacking third (within `third_m` of the line), including tap-off moves once they get there. If their winger is too far infield, the winger doesn't follow him in: he holds his width, no further infield than `band_m` (8 m) from the touchline.
