---
id: C-ATT-3V2-01
tier: coaching
title: "3 on 2: engage, and pass when a defender bites"
fit_ref: null
scope: { phases: [line], roles: [], defences: [all] }
settings: { bite_m: 1.8, step_in_m: 2.2, step_in_speed_ms: 2, receiver_max_m: 12, open_m: 2.5 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026
since: null
status: behind-switch
---
Attackers engage their defenders. The moment one bites (moves to make the touch), that is the cue to pass to the open player.

**The receiver (Pete, 14 Dec 2026):** holds depth, then attacks the pass at full speed. In the engine the man the pass is going to sprints onto it while it is in the air (before, he slowed down during the flight: that, not the pass speed, was why the 3 on 2 failed). 10 out of 10 tries with the agreed pass speeds, at any depth from 2 to 6 m (more depth: about 0.15 s slower per metre).

**Width (Pete, 14 Dec 2026):** width helps beat the 3 on 2, because passes are faster than people. In the engine every extra metre between the attackers adds about a metre between the receiver and the nearest defender: about 4 m at 4 m apart, 7 m at 7 m, 10 m at 11 m (10 runs each). At 4 m apart the defenders get back into the play; at 11 m they never get near him.

**In the model (v302, physics switch):** Used in drawn moves where the coaching names it (draw and pass). With the new physics it also applies to every carrier once a line play's drawn move is over: a defender in front of him within 1.8 m, or stepping in on him from within 2.2 m at 2 m/s or more (close enough that he is committed), and a team-mate within 12 m with no other defender within 2.5 m of him and a clear lane → pass. Not yet during the drawn move itself.
