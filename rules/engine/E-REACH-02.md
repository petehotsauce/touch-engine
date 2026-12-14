---
id: E-REACH-02
tier: engine
title: A touch can only be made in front or to the side
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { reach_m: 1.32, reach_arc_deg: 180 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026
since: v300
status: behind-switch
---
A defender can touch the carrier only if the carrier is within 1.32 m and in front of or level with his hips (a half-circle of 180°). A carrier who has stepped past him, behind his hips, can't be touched until the defender turns and chases.

**Why:** Being sidestepped should leave the defender beaten, not able to reach backwards.

**In the model:** Replaces the three reach values (1.32 m, 1.6 m in midfield, 1.9 m from behind) with one reach and a direction rule. Chasing from behind still works, but the chaser has to catch up and get the carrier in front of him.
