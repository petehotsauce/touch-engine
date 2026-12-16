---
id: B-32-SHORT-01
tier: block
title: "32 Short"
fit_ref: null
scope: { phases: [midfield], roles: [attack], defences: [all] }
settings: { wing_deeper_m: 4, dumper_depth_m: 3, fix_outside_m: 1.5, half_heels_m: 1.5, runner_side_m: 5, strike_depth_m: 4, catch_behind_m: -0.5, catch_inside_m: 0.5, flight_s: 0.25, heels_inside_m: 0.8, heels_behind_m: 2.5, wrap_side_m: 3, wrap_depth_m: 2.5, split_m: 6, split_outside_m: 4, split_mark_m: 6, hard_corner_ms: 3, hard_corner_m: 4, step_in_m: 5, step_in_speed_ms: 1.5, bit_in_m: 4, wrap_space_m: 3, hand_coded: false, dummy_m: 4, dummy_hesitate_s: 0.3, beat_mid_m: 1.8, away_ms: 3.5, outside_gap_m: 4, outside_depth_m: 1.5, far_link_depth_m: 4.5, far_wing_depth_m: 6, fix_gap_share: 0.5, drag_out_m: 3.5, fix_lateral_ms: 6 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026; Lions playbook 32 Short"
since: null
status: in-new-engine
---
From a 32 (our middle dumps for our link): the middle (RM) accelerates into the gap outside their middle and takes the touch on his outside (C-ATT-FIX-01), then dumps at the mark. The link (RL) is the dummy half and has one option: pass to the runner, the opposite middle (LM). LM holds depth inside the ruck, times his strike, and attacks the space behind their touching middle, aiming for the heels of their link. RL wraps round behind LM; RM splits right.

**Why:** Pete, 14 Dec 2026.

**The reads (Pete, 14 Dec 2026):** this play is all about reading defenders' actions.
1. The runner's first port of call: the space behind the touch, aiming for the heels of their link, diving in to score.
2. Their link steps in to shut it: pass to the dumper, who has split out to the outside of their link. If their winger then bites in, the former dumper passes to the wing.
3. Their link and winger both bite in: the runner throws long to the wing.
4. Their non-touching middle corners very hard to catch the runner: pass to the wrapper. With enough space the wrapper goes for the line; if the shut comes in from their link and/or winger, he passes to whichever of our link or winger is open.

**In the model:** a defender "steps in" when he is onside, within 1.8 m of the carrier, or within 5 m and coming across at him at more than 1.5 m/s; a winger has "bitten in" when he is more than 4 m inside his man or moving in at more than 1.5 m/s; "corners very hard" = closing on the runner at more than 3 m/s within 4 m. Every pass goes only to a man at least 0.3 m behind the passer. Each read is logged ("read" in the lab).

**Now on the core read (C-ATT-READ-01, Pete: the decision making should be core to the model):** the play gives each carrier his line and his order of options (LM: the dumper, the wing, the wrapper, our left link, our left wing; the dumper: the wing; the wrapper: our left link, our left wing); the core read decides when and to whom.

**The wrapper (Pete, 14 Dec 2026):** the dummy half fed the wrap carries on running away from the ruck, beats their other middle on his outside, and either forces their far link to shut (then the 3 v 2: to our link or wing) or, if the link stays out, scores. A dummy to our link when their link is holding makes him hesitate (0.3 s). A defender who has already committed on the passer (their middle who came hard at LM) is beaten: he no longer triggers a pass (C-ATT-READ-01).

**The wrapper runs hard (Pete, 14 Dec 2026):** while the pass is in the air to him he keeps running hard away from the ruck (3.5 m/s across, top speed up the pitch), and the pass leads him.

**The half's step and the dumper's split (Pete, 14 Dec 2026, man on):** the dumper splits on his forward diagonal, 1.5 m behind the runner (not deeper). The half takes one step forward (0.3 s at 4 m/s) before passing to the runner, so the runner takes it nearer the dumper's line; with quicker short passes (E-PASS-02) the runner's pass to the dumper reaches him at pace without going forward.

**A diagonal running line (Pete, 15 Dec 2026):** the runner waits 5 m inside the ball and 5 m deep, then runs flat out on a straight diagonal through a catch point 0.5 m inside the ball, holding that line through the half's pick and after the catch, on towards the heels of their link, until he is level with their link; then he scans (C-ATT-SCAN-01). (Was 2.5 m inside, 3 m deep, catching 1.5 m inside the ball and running nearly straight.)

## Dumper and wing depth (Pete, 15 Dec 2026)
After his split, the dumper sits deep enough for a legal pass from the runner at pace: at least 3 m (dumper_depth_m), or the legal-pass depth plus 1 m. He gets there by easing off as the runner comes past. The winger sets up 7.5 m outside the dumper and 4 m deeper (wing_deeper_m), so the dumper's pass to him at full pace isn't forward.

## The half after his pass (Pete, 15 Dec 2026)
The half takes his step and passes, then holds his ground if he needs to until the runner has gone past him (0.5 m in front, wrap_past_m), and only then wraps round behind him. He never cuts across the runner's line.

## The pop (Pete, 15 Dec 2026)
The half holds it on the move (0.5 m/s) until the runner is almost level with him (within 1.5 m in depth and 3.5 m across), then pops it up into his path and wraps at once. At most 1.2 s. The runner waits 4 m wide and 4 m deep (his 45 degree diagonal) and times his strike to arrive just after the pick-up.

## Dumper and wrapper (Pete, 15 Dec 2026)
The dumper splits out hard as soon as the half picks up: shuffling across, hips to the front, to at least 4 m outside their link and 6 m outside the ruck mark (split_outside_m, split_mark_m). The wrapper goes round behind the runner to his inside, quickly.
