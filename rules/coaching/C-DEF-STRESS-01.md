---
id: C-DEF-STRESS-01
tier: coaching
title: Defending an overlap under stress
fit_ref: null
scope: { phases: [all], roles: [defence, attack], defences: [all] }
settings: { on: true, outward_ms: 3.5, lag_s: 0.3, late_m: 2, step_in_range_m: 7, step_in_p: 0.5, read_p: 0.75, bite_s: 0.5, bite_m: 10, bite_p: 0.7, dummy_p: 0.5, dummy_m: 6 }
exceptions: []
tests: []
source: "Pete, 15 Dec 2026 (in a 3 v 2 from a sweeping run all defenders run full pace to cover outside, limited in covering in, and they know it)"
since: null
status: proposed
---
A defender is **stressed** when he is racing out (at least 3.5 m/s outward) to cover an overlap: on his outside, attackers match or outnumber defenders.

Three things follow:
- **He is committed out.** If he wants to come back inside, he keeps drifting out for 0.3 s first. Running full pace outward, he can't turn in at once, and he knows it.
- **He may step in.** If he thinks his inside man won't make it (the carrier is nearer to him than to his inside man, and the inside man is more than 2 m out of reach), half the time he leaves his outside and steps in on the carrier from within 7 m. That's a trigger for a pass, but our carrier only reads it 3 times in 4.
- **He bites on a dummy.** When the carrier dummies the pass, a stressed defender within 10 m bites 7 times in 10 and chases out harder for 0.5 s, exposing his inside.

**In attack:** a carrier facing a stressed defender drifting out, with his outside pass not on, dummies half the time and takes the inside gap the bite opens.

**Pistons in a 3 v 2 (Pete, 15 Dec 2026).** In tram lines a shooter coming up at the carrier (faster than `shoot_ms`, within `shoot_near_m`) with two attacking options beside the carrier (within `trio_m`) and only one other defender up with him is stressed in the same way: he can bite on a dummy or step in on the carrier.
