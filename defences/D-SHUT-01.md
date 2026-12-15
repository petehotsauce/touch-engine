---
id: D-SHUT-01
tier: defence
title: "Corner–shut (core line policy)"
fit_ref: null
scope: { phases: [line], roles: [defence], defences: [D-SHUT-01] }
settings: { intensity_ms: [2.5, 3.5, 8], gap: 0.2, cover: none, shut_pace_ms: 3 }
exceptions: []
tests: []
source: "Lions policy library (playbook); Pete, 14 Dec 2026: four core line policies with variants"
since: null
status: in-new-engine
---
Toucher pulls a corner towards the short side. Short side hold their man. Open side get onside, then shut in: each takes the attacker inside their own, leaving the outside winger for a long pass.

**Variants:** Point side, Press, Muddle.

**In the model:** the shared base (C-DEF-*) with `shut`: once a ruck is formed, every open-side defender (the side away from the toucher's corner) marks the attacker inside his own man and stands 20% of the way from him towards the next attacker in (gap 0.2). Beaten by the long pass to the free outside man, or a quick second phase before the shutters are back onside.

**Cover (Pete, 14 Dec 2026; mapping Claude's first guess):** as the ball is lifted, the touching-side link shuts in on the space behind the (assumed beaten) toucher.

**How hard the shut comes (Pete, 15 Dec 2026):** the shutting middle steps up and in but doesn't shoot hard; his pace across is capped at 3 m/s (shut_pace_ms). That leaves a window for a quick release, or for the runner to get outside him. England Touch's Corner/Shut policy is harder: the long side "leave the attacker they were defending and blitz their inside defender's man" (englandtouch.org.uk, Corner and Shut defence policy). Set shut_pace_ms to null for that version.

**Varying the intensity (Pete, 15 Dec 2026):** the defence doesn't shut the same way every time. At each ruck it picks one of three, equally often: hold off (2.5 m/s across), step in (3.5 m/s) or blitz (flat out, England Touch's version). Each gives the attack a different chance: holding off opens the outside; blitzing hard triggers the quick release, a pop over the runner's outside shoulder to the wrapper. The lab shows which it picked.

**Intensity (Pete, 15 Dec 2026):** at each ruck the defence picks how hard to come, one of hold off 2.5 m/s, step in 3.5 m/s, or blitz (flat out). The hardest baseline of the corner policies. Holding off opens the outside; coming hard triggers the quick release.

**No cover (Pete, 15 Dec 2026):** the cover is an open-field rule. In a line defence the policy overrides it: getting back onside, the defenders have no time to think or to pick up every cue, so they follow the policy, which resets the defence, and read from there. That is what makes it effective, and what gives each policy its own weaknesses to exploit. Man on is the exception: it treats a line defence after a touch like open play, so it keeps the cover.
