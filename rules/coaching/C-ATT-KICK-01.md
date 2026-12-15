---
id: C-ATT-KICK-01
tier: coaching
title: "The kick out: burst outward to take a defender on the outside"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { jog_out_m: 1.5, outside_m: 1.5, shoulder_m: 1.0, burst_s: 0.4, kick_s: 0.7, kick_dist_m: 5, approach_ms: 3, swerve_deg_s: 220 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: the long isn't a true long because the runner doesn't kick out; the same for the 32 set-up, where the middle goes from relatively static with square hips to attacking hard on the outside of his opposite man"
since: null
status: in-new-engine
---
A runner kicks out: he goes from relatively static, hips square, to bursting hard outward, to catch the defence out and take his man on the outside. In the 32 Long he also swerves: his line bends outward while he accelerates, rather than turning in one go.

**In the model (engine/attack/read.js, kickOut):** the burst is the E-PHYS-01 acceleration, highest from a standstill, so the slow, square approach is what makes it work; the defender's reaction time (E-REACT-01) does the rest. In the 32 set-up our middle walks up at their middle at 3 m/s, hips square; within 5 m he kicks out flat out to the 32 channel on his outside and takes the touch there (C-ATT-FIX-01). In the 32 Long the runner, from his hard short line, kicks out as the half picks up, his heading bending towards the gap between their middle and far link at up to 220 degrees a second.

**The kick is his move (14 Dec 2026):** for 0.7 s after a kick out the read (C-ATT-READ-01) makes no side step on top of it; he can still pass if a defender commits.

**The 32 Long kick out (Pete, 14 Dec 2026: he should be aiming for the 32 channel the other side of the pitch from the ruck):** as the half picks up, the runner plants off his hard short line (a cut, E-HIPS-01) and swerves away at up to 360 degrees a second for the far 32 channel, between their middle and far link, level with their line. He keeps that line onto the pass and after the catch until he is into the channel; then he reads and plays. His intended heading turns at the swerve rate and the physics turns his body as fast as his grip allows.

## The fix kick-out (Pete, 15 Dec 2026)
On the 32, 33 and 23 set-ups the carrier walks up square, then bursts sharply out: a planted burst mostly sideways (to 3.5 m outside the defender he faces, 1 m forward), for at most 0.4 s (burst_s), to turn the defender's hips outward. Then he goes forward onto that defender's outside shoulder (shoulder_m 1.0) to take the touch and win the ruck. It is a fix, not a break.

## Rolling start (Pete, 15 Dec 2026)
The line plays start rolling: the attackers are already jogging forward at 3 m/s. The carrier jogs on a line already aimed 1.5 m outside the shoulder of the defender he faces (jog_out_m), then accelerates hard along that same line, with no plant, for up to 0.4 s, turning the defender's hips outward. Then he goes onto the defender's outside shoulder to take the touch.
