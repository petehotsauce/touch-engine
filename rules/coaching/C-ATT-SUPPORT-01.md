---
id: C-ATT-SUPPORT-01
tier: coaching
title: "Support players match the carrier's running angle"
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: { chase_k: 3, track_m: 4, track_depth_m: 0.5, follow: true, follow_s: 2.5, follow_side_m: 2.5, follow_depth_m: 2, touch_m: 1.5, depth_m: 1.5, depth_min_m: 1, hold_k: 1.5, min_speed_ms: 4, temper: true, ahead_m: 0.3, ahead_back_ms: 2, angle_fwd_ms: 3, angle_min_ms: 1, angle_share_min: 0.5, support_ms: 6, keep_up_ms: 0.5, target_close_m: 3, target_m: 8 }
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

**Pass and follow (overnight 14-15 Dec 2026):** after a read pass, the passer loops round behind the receiver on the side he passed from, about 2.5 m across and deep enough to take it back legally, for 2.5 s, instead of running on level with him.

## Depth by tempering (Pete, 15 Dec 2026)
Support runners get deeper than the man ahead of them by easing their forward run, never by turning and running back. Only a runner ahead of the ball (or one whose ball carrier is himself going back) may drift back, at a jog (2 m/s).

## Running lines: the carrier's angle is the trigger (Pete, 15 Dec 2026)
When the ball carrier is attacking the line (running forward at over 3 m/s, and not the half at the ruck) and angles across at over 1 m/s, every support runner angles the same way, at no less than half his sideways speed. A support runner opens or closes his width only by drifting across faster or slower than the carrier, never by running against his angle. Positions that need a big move (a link closer to the runner, a winger further in) are taken up in the set-up, before the runner goes, at a jog with the hips to the front.

**Track at once (Pete, 15 Dec 2026).** The moment a pass is thrown (not when it is caught), the other men take up support on the receiver: their width closes to `track_m` per man between them and him, and their depth to what a legal ball needs (plus `track_depth_m` per man), never wider or deeper than they already are. The man skipped by a long ball tracks inside the receiver immediately.

**Support lines under control (Pete, 15 Dec 2026).** Support lines are not run flat out, so a support runner can change direction when the ball comes or the play changes (a wrap that bounces out, a pop the other way). He runs no faster than `support_ms` (6 m/s), unless he has to go faster to keep up with the carrier (then carrier speed plus `keep_up_ms`). The limit comes off once he is the target: the ball is in the air to him, or a defender is within `target_close_m` of the carrier and he is one of the two nearest support men (within `target_m`), so the pass is coming his way and he comes onto it at full pace. Runners on a timed strike are not support runners and always strike at full pace.
