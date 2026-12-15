---
id: C-DEF-ZONE-01
tier: coaching
title: "Own your channel: zonal spacing"
fit_ref: null
scope: { phases: [midfield, line], roles: [defence], defences: [all] }
settings: { ball_pair: 2, ball_pair_radius_m: 3, min_gap_m: 3, channel_widths_m: [4, 6, 9], max_gap_m: 10, zone_reach_m: 5 }
exceptions: [the man going at the carrier (biter, second man stepping in, cover chase, alert middle); the piston's shooters while shooting; Jon's wing width limit (D-PISTON-01 wing_ball_m) still applies after it]
tests: []
source: "Pete, 15 Dec 2026 (the piston bunching: five defenders in less than half the pitch)"
since: null
status: in-new-engine
---
Each defender owns a channel: the width between the midpoints with his neighbours. The attackers standing in it are his. With one attacker he stands on his inside shoulder; with two he stands between them, on the inside shoulder of the outer one, shaded towards the ball, within reach (about 5 m) of both; with three or more, the neighbour on the ball side shifts over and takes one.

Only two defenders at the ball: within 3 m of it only the toucher (or biter) and one shooter. Everyone else holds his channel. Channels are tight next to the ball and widen going out: about 4 m for the first man beyond the ball pair, 6 m for the next, 9 m at the edge, scaled down when the touchline leaves less room, never below 3 m between neighbours. No gap wider than 10 m with an attacker standing in it: the nearest non-ball defender closes it.

**Why:** Jon's "get tight" is about the ball: tight where the ball is, so the runner has nowhere to go. Collapsing the whole line onto the ball leaves the edges two on one with nobody in reach.

**In the model:** applied to where each defender stands (the mark, a system's slot, the piston's next line and wingers, the flat line, and the line he retires to once offside). The two defenders nearest the ball are the ball pair and are left alone; the others are pushed outwards from the ball to their channel. It only pushes outwards, so a man between two attackers in his channel stays there. Settings: ball_pair 2, ball_pair_radius_m 3, min_gap_m 3, channel_widths_m [4, 6, 9], max_gap_m 10.
