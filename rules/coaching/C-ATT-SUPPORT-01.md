---
id: C-ATT-SUPPORT-01
tier: coaching
title: "Support players match the carrier's running angle"
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: { depth_m: 1.5, depth_min_m: 1, hold_k: 1.5, min_speed_ms: 4 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: a core tenet of the model"
since: null
status: in-new-engine
---
All support players generally match the running angle of the ball carrier, keeping their place across and behind him. When the ball changes hands, everyone shifts to the new carrier's angle. In 32 Short everyone (the dumper who split out included) first runs an angle like the short line; once the wrapper is fed, everyone takes the wrapper's angle and the link and wing outside him angle their runs out, so the overlap on the outside is kept.

**In the model (engine/attack/read.js, support):** each support player keeps the offset across and behind he had from the carrier when the ball reached him (at least 1.5 m behind, never less than 1 m), and runs at the carrier's velocity (at least 4 m/s) plus a correction back to that offset. A play can set a man's slot (32 Short: the men outside the wrapper hold 4 m apart and 1.5 m deeper each).
