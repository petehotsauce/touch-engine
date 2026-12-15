---
id: L-HALF-01
tier: law
title: The half may not be touched with the ball, and cannot score
fit_ref: "FIT Playing Rules, 5th edition: 10.7, 14.2"
scope: { phases: [all], roles: [all], defences: [all] }
settings: {}
exceptions: []
tests: []
source: FIT 5th edition rulebook, read 14 Dec 2026; confirmed by Pete, 14 Dec 2026
since: null
status: in-engine
---
If the half is touched while holding the ball, possession changes at that spot. The half cannot score a try.

**Why:** Law of the game.

**In the model:** Both parts are in the engine. A try is never given to the current half (the try check skips him), and a defender reaching the half while he still has the ball is a turnover at that spot (found 14 Dec 2026 while building the physics switch).

**Picking up at the line (15 Dec 2026).** The half lifts the ball and plays it in one action: he can't be touched in the instant he lifts it. With a defender within 1.8 m of him (at the try line the defence stands on the ball) he gives it straight out, to the runner if that is legal, else to anyone behind.
