---
id: C-ATT-ENGAGE-01
tier: coaching
title: Engage before you use the overlap
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: { free_m: 5, free_gap_k: 1.35, on: true, engage_m: 5, mark_m: 4.5, bounce_s: 0.6, bounce_inside_m: 0.5, space_m: 8, look_across_m: 12, proj_s: 0.8, touchline_gap_m: 0, loop_m: 4, push_x: 0.5, outside_m: 2, bounce_max_s: 1.5, own_gap_m: 3, at_receiver_m: 2.5 }
exceptions: ["A skip pass over an unengaged defender is allowed if it goes to an open man (no unengaged defender square on him)."]
tests: []
source: "Pete, 15 Dec 2026 (ML vs Corner–shut skipped to the wing with no overlap: bounce out to square up the link and make the 3 v 2)"
since: null
status: proposed
---
An overlap only works if the defenders are engaged first. Every defender the ball would pass across must already be engaged before the ball goes past him: committed to an attacker within 5 m, beaten, on the ground after a dive, or offside. Then each passer draws his man and passes to the next, one defender at a time.

**The exception:** a skip pass over an unengaged defender is fine if it goes to an open man, one with no unengaged defender square on him (within 4.5 m across, in front of him).

**If the numbers aren't there:** when a carrier wants to pass wide but the defender outside him isn't engaged, he doesn't pass. He bounces out and runs at that defender's inside shoulder to square him up. That fixes him and lets the support angle out with the carrier (C-ATT-SUPPORT-01) to make the extra man, for example the 3 v 2. Once the defender commits within 5 m, the read is on.

**Why:** a pass that skips an unfixed defender just moves the ball to a man who is still marked. The defender drifts across with the ball and makes the touch. Squaring him up first is what turns space out wide into a real overlap.

**In the model:** a check in the read (C-ATT-READ-01) on every pass, and a bounce-out run when a wide pass was held back for this reason.

**Keep attacking when nobody engages (Pete, 15 Dec 2026).** A runner on a punch line (Splitter, ML, 32 Short) whom no defender is engaging (no live defender within `free_m` coming at him) keeps carrying: their engagement is what opens the chances. Meanwhile the dumper and the men outside him bounce out wider (their spacing × `free_gap_k`), for a stronger overlap.

**Take your own gap first (Pete, 15 Dec 2026, the backdoor X).** Squaring up a defender is for when the carrier can't get through himself. If his scan shows a gap of his own with at least `own_gap_m` of room (their link chasing the decoy, say), he runs it on his arc to the line instead of bouncing across at the winger; a bounce already under way is dropped as soon as the gap opens.

**The receiver's own man isn't skipped (Pete, 15 Dec 2026, ML v corner–shut).** A defender square on the receiver (within `at_receiver_m` across of where the ball lands) is not one the ball passes across: he is the next man for the receiver to draw. The 3 v 2 is a draw and pass, one defender at a time.

