---
id: L-FORWARD-01
tier: law
title: No forward pass, knock or kick
fit_ref: "FIT Playing Rules, 5th edition: 11.1, 9.6"
scope: { phases: [all], roles: [all], defences: [all] }
settings: { fwd_tol_m: 1.5 }
exceptions: []
tests: []
source: FIT 5th edition rulebook, read 14 Dec 2026 (wording paraphrased; check against the rulebook)
since: null
status: in-engine
---
A player may not pass, knock or kick the ball forward. Penalty to the defence at the mark.

**Why:** Law of the game. Judged by the direction of the hands, not the ground (Pete, 14 Dec 2026).

**In the model:** Every pass is checked by the forward-pass test (fp.js); the remaining flags are old known cases to review. Knock-ons are not modelled.

**In the new engine (Pete, 14 Dec 2026: there's a forward pass in corner–hold):** the ball may not land more than 1.5 m (was 0.5) nearer the try line than where it left the passer's hands, measured over the ground. Before this, only passes forward relative to the running passer were stopped, so long passes thrown at full pace travelled up to 10 m forward. The read passes only to a man the ball can reach without going forward; a scripted pass that would go forward lands level instead, and the receiver checks his run to take it.

**Drift (14 Dec 2026):** forward is judged by the hands (Pete, earlier on 14 Dec), so a pass from a man at pace may drift a little forward over the ground: up to 1.5 m. More than that looks and is forward (the 7 m drift to a flat winger); the receiver must be deeper. Support depth (C-ATT-SUPPORT-01) asks for 1.5 m less accordingly.
