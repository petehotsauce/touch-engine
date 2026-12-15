---
id: D-SQUEEZE-01
tier: defence
title: "Squeeze (core line policy)"
fit_ref: null
scope: { phases: [line], roles: [defence], defences: [D-SQUEEZE-01] }
settings: { intensity_ms: [2.5, 3.5, 6], gap: 0.2, cover: none }
exceptions: []
tests: []
source: "Lions policy library (playbook): zone defence, Touch Football Australia's foundation policy; the standard squeeze"
since: null
status: in-new-engine
---
Zone defence. Nobody pulls a corner: the toucher and the short side retire straight back, and the long side each take the man inside their own, so three defenders sit on the two middles and the line slides with the ball. The far winger is left free: beat it with the long ball to him before they slide back.

**Variants:** none yet.

**In the model:** the shared base with `shut` and corner 0: the toucher retires straight back; both sides take the man inside their own (gap 0.2).

**Cover (Pete, 14 Dec 2026; mapping Claude's first guess):** as the ball is lifted, the other middle chases and the touching-side link shuts in.

**Intensity (Pete, 15 Dec 2026):** at each ruck the defence picks how hard to come, one of 2.5, 3.5 or 6 m/s for the cover and the shut. Holding off opens the outside; coming hard triggers the quick release.

**No cover (Pete, 15 Dec 2026):** the cover is an open-field rule. In a line defence the policy overrides it: getting back onside, the defenders have no time to think or to pick up every cue, so they follow the policy, which resets the defence, and read from there. That is what makes it effective, and what gives each policy its own weaknesses to exploit. Man on is the exception: it treats a line defence after a touch like open play, so it keeps the cover.
