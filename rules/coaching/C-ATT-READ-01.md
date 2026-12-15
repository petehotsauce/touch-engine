---
id: C-ATT-READ-01
tier: coaching
title: "Read the defenders' actions (core decision making)"
fit_ref: null
scope: { phases: [all], roles: [attack], defences: [all] }
settings: { check_ms: 4, check_ttc_s: 1.2, attack_first_m: 4, super_on_m: 8, bite_m: 1.8, step_in_m: 5, step_in_speed_ms: 1.5, hard_corner_m: 4, hard_corner_ms: 3, bite_in_speed_ms: 2, bite_in_m: 9, behind_m: 0.3, receiver_max_m: 20, lane_m: 1.5, lane_look_s: 0.5, open_m: 2.5, no_return_s: 1.5, go_line_m: 5, square_m: 1.0, used_s: 2.5, chase_m: 6, chase_ms: 2.5, look_deg: 45, look_m: 6, pass_window_s: 0.35, step_back_s: 0.5, step_face_s: 0.8, in_front_m: 0.3, decide_s: 1.0, better_m: 1, min_pace_ms: 5, max_extra_depth_m: 3, recover_ms: 4, catch_room_m: 0.5, decide_margin_m: 0.6, step_angle_deg: 60, step_min_odds: 0.5, step_max_odds: 0.95, step_wrongfoot_s: 0.3, dive_over_pass_m: 2, pass_decide_s: 0.6, pop_m: 3, pop_min_pace_ms: 3.5, shoot_m: 7, shoot_ms: 4 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026: the decision making in 32 Short should be core to the model"
since: null
status: in-new-engine
---
Every carrier runs his play's line, its first port of call (for 32 Short: the space behind the touch, at the heels of their link, diving in to score), until a defender commits. A defender commits when he steps in on the carrier, comes very hard at him (corners hard), or bites in on someone else. A defender who commits leaves a man: the carrier passes to the attacker that leaves free, preferring the side the committed defender came from, then the play's order. Each new carrier reads again, so the reads chain (link steps in: to the dumper; winger bites in: to the wing).

**Why:** Pete, 14 Dec 2026, from the 32 Short reads: "this is all about reading defender actions".

**In the model (engine/attack/read.js):** committed = onside and either within 1.8 m; within 5 m and coming across at more than 1.5 m/s (steps in); within 4 m and closing at more than 3 m/s (comes hard); or within 9 m and moving towards the ball at more than 2 m/s (bites in). Free = at least 0.3 m behind the passer, within 20 m, a lane clear by 1.5 m of every defender who has not committed, and 2.5 m of room from them. Replaces the 3 on 2 read (C-ATT-3V2-01) for plays; the 3 on 2 drill keeps its own for now.

**Also:** the trigger is a defender committing on the carrier himself (on him, steps in, comes hard); defenders biting in on others count as gone only when he looks for the free man. No pass straight back to the man who just passed to him (1.5 s). Within 5 m of the line with nobody square in front of him (within 1 m across, 2.5 m ahead), he goes for the line instead of passing.

**First results (32 Short, 12 m out, 16 runs each, tries):** corner–shut 2, corner–hold 0, man on 0, squeeze 7, press 5, channel 0. Common chains: their link steps in, to the dumper; their winger bites in, to the wing; their other middle comes hard, to the wrapper. The hand-coded version of Pete's 32 Short reads (setting hand_coded on B-32-SHORT-01) gave 4, 7, 10, 15, 16, 11: it passed long to the wing whenever their winger was more than 4 m inside his man.

**Beaten defenders (14 Dec 2026):** a defender who committed on the man who passed is beaten for 2.5 s (from the pass, so through the flight): he counts as gone, not as a trigger, so the receiver carries on (the wrapper beats their other middle instead of passing straight away).

**Chases too hard (Pete, 14 Dec 2026):** a defender within 6 m coming across at the carrier faster than 2.5 m/s (the non-touching middle cornering hard in a corner–shut) has committed: the cue to feed the wrapper on his side.

**The defender he is looking at (Pete, 14 Dec 2026):** a defender biting in right in front of the carrier (within 45 degrees of his run and 6 m) is a trigger, and the first read: the easiest, the carrier slips the pass to the man outside him (32 Short: their touching-side link bites in, slip it to the dumper). With several defenders committed, he reads the one most straight ahead first.

**Pass or step (Pete, 14 Dec 2026):** the window is the time before the committed defender reaches him. A slip pass needs at least 0.35 s; a step needs more: 0.5 s across the back of a man chasing across, 0.8 s across the face of a man coming square. With a free man and time to pass, he passes; with nobody free, he steps (a planted cut, E-HIPS-01) if the window allows; otherwise he takes the touch. Only defenders in front of him trigger a read: one chasing from behind is beaten while he keeps running.

**The decision point (Pete, 14 Dec 2026: against corner–hold the wrapper got too close; he should step harder or earlier, or pass):** a defender who will be within touching distance (reach plus 0.6 m) within 1.0 s on their present courses has committed on him ('closes on him'), even if he is only holding his ground or coming out to meet him. Both men's speeds count, here and in the pass and step windows: a link standing still closes as fast as the carrier runs at him. So the carrier makes his call a second out: pass if a man is free, otherwise step if the window allows. The step is a hard plant, 60 degrees off straight (was about 53), mostly across.

**Only to a man better off (14 Dec 2026):** he passes only to a free man with at least 1 m more room (from every defender who has not committed) than he has from the defender he is reading. Otherwise the pass just moves the problem: with the decision point, carriers passed it back and forth against press until it was intercepted.

**Momentum (Pete, 14 Dec 2026):** a read pass keeps the attack's momentum: the receiver must be at pace (5 m/s or more), not running backwards (a wrapper coming round across counts), and no more than 6 m deeper than the carrier. Passes that give up momentum are only for setting up a platform (a play marks those with `platform`); otherwise the carrier steps or takes the touch.

**Momentum and depth (Pete, 14 Dec 2026: the winger should be deeper, he's a great option):** the pace test is the receiver's speed when the ball reaches him, as he accelerates onto it. The depth limit is what that pass needs not to go forward (C-ATT-SUPPORT-01) plus 3 m, not a fixed 6 m.

**Room where the ball lands (14 Dec 2026):** a pass also needs room where and when it will be caught: every defender, after his reaction time, closes on the landing point at 5 m/s; the receiver must still be 0.5 m clear of his reach. A long pass to a deep man gives defenders time to recover.

**Step odds and pass first (Pete, 14 Dec 2026: the pass is likely the easier option):** a step only sometimes beats the defender: half the time at the minimum window, rising to 95% at twice it; beaten, the defender is wrong-footed for 0.3 s; not beaten, the carrier's plant has cost him speed for nothing. A legal pass to a man with clear room is taken before any step, unless the carrier is within 2 m of the line with nobody square in front of him.

**Draw, then pass (14 Dec 2026, overnight; Touch Screen: run into the line, an early pass gives the next defender a head start):** a defender who only closes on the carrier is drawn: the carrier keeps running at him and passes when he is 0.6 s from touching distance, so he is committed. The decision to step stays at 1.0 s. Before this the Screen's winger passed 0.2 s after catching and their far link simply turned back onto our link.

## Offside threat
An offside defender only counts as a threat (for reads, room and touches) once he is within `near_onside_m` (1.5 m) of being onside, as with the side-step rule. Attackers are not afraid of him before that.

## The quick release (Pete, 15 Dec 2026)
A defender shooting hard at the carrier (closing at 4 m/s or more from within 7 m, shoot_ms and shoot_m) is a trigger straight away. The carrier anticipates it, by a pre-call or by seeing him coming, so he needs less thinking time: no draw, no better-off margin, he pops at once to the man the play names (the wrapper first, then the dumper, in the 32 Short).

**Attack the line first (Pete, 15 Dec 2026).** A runner on a punch line (32 Short runner, ML runner, Splitter) or a sweeper (Backdoor) takes it into the line before passing: no pass while his man is more than `attack_first_m` away, unless the receiver is right on (room of `super_on_m` or more) or a man is rushing him (the quick release). Carrying it in squares up their next defender and makes the space outside.

**Checking the run (Pete, 15 Dec 2026).** A carrier (or a man running onto a pass) who sees a defender in front rushing in on him, with a team-mate the other side of that defender to pass to, eases off to `check_ms` instead of accelerating, buying time to get the pass away.
