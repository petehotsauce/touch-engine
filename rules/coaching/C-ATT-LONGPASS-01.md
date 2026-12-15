---
id: C-ATT-LONGPASS-01
title: Long passes against a chasing line
level: coaching
source: Pete, 15 Dec 2026
settings: { long_m: 8, chase_ms: 2, hips_deg: 60, min_chasers: 1, marked_m: 2.5, marked_depth_m: 15, marked_up_ms: 0.5, inside_level_m: 4, fallback: true }
---

A long or skip pass gives the defence the flight time to catch up. If the line is already chasing out hard, a big (double) miss pass is often worse than hands: it lets them drift onto the receiver and the overlap dies.

So the carrier holds back a pass that travels `long_m` or more across, or skips a team-mate, when a defender between him and where it lands (or just beyond it) is chasing out the same way at `chase_ms` or more with his hips turned that way (within `hips_deg`). He looks first for the nearer option (hands), such as the dumper attacking hard. If there is none, the long ball is still allowed (`fallback`).

Against an aggressive shut that hasn't recovered, whose hips face away from where it must chase, the long pass is not held back: that is when the long ball is on.

The same holds when the receiver is already marked: a defender square in front of where the ball lands (within `marked_m` across) and coming up at `marked_up_ms` or more (man on; a winger just holding off, as in a shut, does not count). The long ball gains nothing there.

**No inside skip (Pete, 15 Dec 2026).** A ball back inside, against the way the carrier is running, never skips a team-mate who is between them and within `inside_level_m` of the carrier's depth: that man is the one chasing up the inside. In the ML against man on, RL no longer feeds RM over LM.
