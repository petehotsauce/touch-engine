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
status: partial
---
If the half is touched while holding the ball, possession changes at that spot. The half cannot score a try.

**Why:** Law of the game.

**In the model:** A try is never given to the current half: the try check skips him (`c !== halfWho`), so a half who carries over the line scores nothing. A touch on the half with the ball is not turned into a changeover; the plays never have him carry into a defender, so it has not come up. Needed when the attack starts choosing its own options (level 4 on), so a dummy-half dart is scored as a risk.
