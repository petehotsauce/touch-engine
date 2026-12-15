---
id: C-DEF-PISTON-EXPOSED-01
tier: coaching
title: "Piston: break the pattern when too exposed"
fit_ref: null
scope: { phases: [midfield], roles: [defence], defences: [piston, piston2, piston1] }
settings: { up_m: 3, outside_m: 1, near_m: 9, atk_m: 8, cover_depth_m: 6, cover_out_m: 3, gap_m: 2.5, shade_m: 2, speed_ms: 4, take_m: 2, inside_m: 0.7, hold_s: 3 }
exceptions: [the carrier runs onto him: he makes the touch]
tests: []
source: "Pete, 15 Dec 2026 (sub box Long v piston: the shooter came up on the middle running the long though clearly compromised)"
since: null
status: in-new-engine
---
A piston shooter who has come well up and finds more attackers around the ball than defenders up with him stops shooting. He gets side on between the carrier and the outside option, a couple of metres off the carrier, so he still covers the carrier, and if the ball goes out he swims out with it onto the receiver's inside shoulder. The pattern is there to stress the attack, not to get beaten two on one.

**In the model:** the shooter nearest the carrier, at least 3 m in front of the onside line, counts the attackers within 8 m of the carrier (not well in front of him) and the defenders up within 9 m. If the attackers outnumber them and no other defender can take the outside option (the option outside the shooter, nobody between the carrier and him, or up to 3 m outside him, within 6 m of him in depth), he goes side on: 2.5 m off the carrier, up to 2 m towards the outside option, no further forward, at 4 m/s, facing between them. A pass out within 3 s: he goes to the receiver's inside shoulder flat out. A carrier within 2 m: he makes the touch.
