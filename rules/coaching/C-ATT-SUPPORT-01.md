---
id: C-ATT-SUPPORT-01
tier: coaching
title: "Support players match the carrier's running angle"
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: { touch_m: 1.5, depth_m: 1.5, depth_min_m: 1, hold_k: 1.5, min_speed_ms: 4 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: a core tenet of the model"
since: null
status: in-new-engine
---
All support players generally match the running angle of the ball carrier, keeping their place across and behind him. When the ball changes hands, everyone shifts to the new carrier's angle. In 32 Short everyone (the dumper who split out included) first runs an angle like the short line; once the wrapper is fed, everyone takes the wrapper's angle and the link and wing outside him angle their runs out, so the overlap on the outside is kept.

**In the model (engine/attack/read.js, support):** each support player keeps the offset across and behind he had from the carrier when the ball reached him (at least 1.5 m behind, never less than 1 m), and runs at the carrier's velocity (at least 4 m/s) plus a correction back to that offset. A play can set a man's slot (32 Short: the men outside the wrapper hold 4 m apart and 1.5 m deeper each).

**Depth for a legal pass (Pete, 14 Dec 2026):** a support runner sits at least as deep as the carrier runs while a pass to him is in the air: carrier speed times the flight time for his distance across, so the wider he is, the deeper he sits. Outside men take this depth before the play, while the ball is on the ground: a winger 15 m across sets up about 8 m deeper than the mark, so a long ball to him from a runner at full pace is not forward.

**Touchline (Pete, 14 Dec 2026: the wing runs off the pitch):** matching the carrier's angle never takes a support runner past 1.5 m from the touchline: there he runs up the line.
