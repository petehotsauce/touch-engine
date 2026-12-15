---
id: D-WAVE-01
tier: defence
title: "Wave (Lions)"
fit_ref: null
scope: { phases: [line, midfield], roles: [defence], defences: [D-WAVE-01] }
settings: { line_system: shut, line_m: 12, meet_m: 4.5, curve: 0.3, line_speed_ms: 3.5, retreat_ms: 5, line_back_m: 1.5, point: true, drop_when_m: 1.6, sweep_x_m: 0, sweep_back_m: 1.5, squeeze: 0.25, mid_x_m: 1.5, link_x_m: 6.5, winger_band_m: 10, mid_pref_m: 3, opp_meet_m: 1.0, opp_ahead_m: 3, opp_speed_ms: 5, tuck_back_m: 1.5, tuck_in: 0.15, tuck_engage_m: 1.2, overrun_min_m: 0, overrun_max_m: 0.5, snipe_after: null, snipe_speed_ms: 7 }
exceptions: []
tests: []
source: "Lions playbook (Pete, 13-14 Dec 2026): WAVE settings and the policy library"
since: null
status: in-new-engine
---
The whole line retires together and rolls back up together. The defender opposite the ball goes slightly ahead to make the touch; the rest follow in a shallow curve, marking their own man; nobody shoots past the line. Once onside they come forward to meet the carrier about 4.5 m in front of him, then soak. A soaking wave is slow getting back (3.4 m/s at most). In a drive one middle, the one who did not make the touch, sweeps: 3 m behind the line, 4.5 m off the ruck on the side away from the toucher.

**In the model:** curve 0.3 m back per metre across from the ball, and line speed 3.5 m/s, are Claude's settings to check.

**Principles (Pete, 14 Dec 2026):** the man opposite the ball is the furthest forward and makes the touch; the men either side tuck in behind him in the curve. A drive through the middle channel is the middles' job: the middle who made the touch recovers and makes another; the link must not shoot up and bite in. After two touches the link or the middle next to him may snipe in for relief, but that is risky as it opens space (not modelled yet).

**In the model:** the line is shaped on the ball, not on the attackers: middles 1.5 m either side of it, links 6.5 m out, wingers within 10 m of their touchline. The man opposite is the onside middle nearest the carrier (a link only if the carrier is more than 3 m nearer to him than to any middle); he goes up to 3 m ahead of the others into the carrier's path at up to 5 m/s. The others tuck in 1 m behind him plus the curve. The other middle sweeps 1.5 m behind the line straight behind the ruck (was 4.5 m off it, 3 m back), and the line gets back at up to 4.5 m/s (was 3.4). Drive from our 7 m, 16 runs: 3.7, 5.3, 6.8, 7.0, 7.2, 7.9 m a touch; 12 tries in 16 (was 16 in 16); every touch by a middle (was 18 of 52 by the link).

**Snipe (setting, off):** with snipe_after: 2, from the third touch the onside middle or link next to the man opposite comes in from the side at the carrier at 7 m/s. Drive from our 7 m, 16 runs: tries 9 to 6 in 16; no change before the fourth touch. The risk (the space he leaves) isn't punished yet because the stand-in attack only drives; test again once the attack can go wide.

**Tuck in, and 7 to 7.5 m back (Pete, 14 Dec 2026):** the men either side tuck in more behind the man opposite: 1.5 m behind him (was 1 m) plus the curve, and 15% of the way across towards him. Each man goes back between 7 and 7.5 m (some overrun the line), different for each man and each touch. Drive from our 7 m, 16 runs: 3.7, 5.1, 6.7, 7.3, 6.8, 7.4 m a touch; 3 tries in 16.

**Target (Pete, 14 Dec 2026):** a good drive beats the wave more than 75% of the time and gets within 12 m of the try line within 4 touches more than 90% of the time. Getting back at up to 3.7 m/s (was 4.5): drive from our 7 m, 16 runs: 16 tries in 16, all within 12 m by the fourth touch; 3.7, 5.7, 7.0 m on the first three touches, then the break. At 3.8 m/s: 14 tries, 13 within 12 m by touch 4 (below the 90%).

**Into the line defence (Pete, 15 Dec 2026).** Inside `line_m` (12 m) of their try line the wave hands over to the team's line defence policy (`line_system`, corner–shut by default, chosen in the lab) for the rest of the set.
