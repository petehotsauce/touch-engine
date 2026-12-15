---
id: C-ATT-SHOOTER-01
tier: coaching
title: Read the shooters, not the retreaters
fit_ref: null
scope: { phases: [midfield, line], roles: [attack], defences: [all] }
settings: { retreat_ms: 1, draw_m: 4, shoot_ms: 2, shoot_seen_m: 6, threat_m: 2.5, hold_s: 2 }
exceptions: ["Someone else set (not going back) is on him within threat_m: he gives it now.", "Held hold_s without the shooter coming: he gives it anyway."]
tests: []
source: "Pete, 15 Dec 2026 (Taxi: the quick release gave the wrap too early); Jon, Classroom (Pistons, Drives: shooters are the defenders onside at the touch)"
since: 2026-12-15
status: in-new-engine
---
After a ruck the defenders who were up for the touch are going back to get onside: they are no threat to the next carrier. The threat is the shooter, the man who is already onside and set, ready to shoot up (Jon: in pistons, the onside defenders shoot while the touchers fall back).

So the carrier reads the shooters, not the retreaters. He holds the ball and runs at the shooter's inside shoulder to draw him in, and gives it only once the shooter has committed: shot at him (closing faster than `shoot_ms` from within `shoot_seen_m`) or come within `draw_m`. Then the man he gives it to is free, and the shooter has to chase out. Giving it before the shooter commits lets him slide onto the receiver.

**In Taxi (second ruck):** their left middle and RL are going back after the ruck; their LL is set to shoot. RL holds it and draws their LL in, then feeds the wrap; RM, wrapping wide round, takes it free and drags their left middle (C-ATT-DRAG-01).

**In the 3-man drive:** the same read applies to every runner: the half wraps, the runner carries at the shooter, and the pass goes once the shooter has come.
