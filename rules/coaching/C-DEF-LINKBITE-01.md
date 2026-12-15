---
id: C-DEF-LINKBITE-01
tier: coaching
title: "The link bites in on the sweeper"
fit_ref: null
scope: { phases: [midfield, line], roles: [defence], defences: [all] }
settings: { sweep_vx_ms: 2.5, past_mark_m: 4, range_m: 10, depth_m: 12 }
exceptions: [a defender already between the carrier and the link takes him; the piston's shooters while shooting]
tests: []
source: "Pete, 15 Dec 2026 (sub box Standard: their link bites in to stop the sweeper breaking the line, forcing the pass into the 21)"
since: null
status: in-new-engine
---
A carrier who has swept round the back of the ruck and is running across into the gap inside a link (between the link and the man inside him) is the link's man. The link bites in on him to stop him breaking the line; the man inside him does not go first. That forces the pass to the attacker outside the link, into the 21.

**In the model:** when the ball reaches a carrier moving across at more than 2.5 m/s who is already 4 m or more past the ruck mark towards the link (a sweeper, not a runner off the half), the nearest onside link he is running towards (within 10 m across and 12 m in front, with nobody between them) is made the biter for that carrier.
