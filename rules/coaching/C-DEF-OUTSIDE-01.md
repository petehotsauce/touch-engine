---
id: C-DEF-OUTSIDE-01
tier: coaching
title: "Don't open the outside: no step infield against an outside threat"
fit_ref: null
scope: { phases: [midfield, line], roles: [defence], defences: [all] }
settings: { range_m: 15, outside_m: 0.5, past_m: 2 }
exceptions: [the man on the ball (biter, the ball pair); the man stepping in for a beaten team-mate]
tests: []
source: "Pete, 15 Dec 2026 (sub box Long v piston: their link stepped infield while the attack threatened outside him, creating the hole the near link ran through)"
since: null
status: in-new-engine
---
A defender off the ball reads the threat before he moves. If there are more attackers outside him (towards his touchline) than team-mates outside him, he must not step infield: that opens the hole outside him. He holds his line or slides out with them, and leaves the inside to the men inside him.

**In the model:** applied to where a defender off the ball stands (with C-DEF-ZONE-01). Count the attackers outside him (more than 0.5 m towards his touchline, within 15 m across, not more than 2 m past him) and the onside team-mates outside him. If the attackers outnumber them, his target is never further infield than where he stands now.
