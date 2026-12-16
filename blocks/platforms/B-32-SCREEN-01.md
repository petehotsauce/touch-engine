---
id: B-32-SCREEN-01
tier: block
title: "32 Short screen"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { wait_out_m: 2, wait_depth_m: 4, catch_inside_m: 2.5, catch_behind_m: 0.8, pick_s: 0.3, flight_s: 0.3, outside_m: 2.5, reach_m: 7, early_s: 0.4 }
exceptions: []
tests: []
source: "Pete's variation on the 32 Short (legacy playbook); built in the new engine 14 Dec 2026 at Pete's request"
since: null
status: in-new-engine
---
LM runs the same short line at the toucher's hole as in the 32 Short, a decoy. RW comes round at full pace on a deep arc behind him and takes the half's pass behind LM, attacking the gap their middle leaves when the middles shut on LM's line, with LL and LW outside him for a 3 on 2.

**In the model (engine/attack/plays.js, play32Screen):** RW starts his arc before the fix (40 m across, 5 m deep at the start: from the wing he can't get round in the 2.2 s the fix, dump and pick take). He aims to pass 2 m inside and 2 m behind the ball, flat out. After his one step the half passes to RW if he is behind him, inside him and within 9 m; otherwise to LM, and it is a 32 Short. RW reads (C-ATT-READ-01) with LL, LW and LM as options, preferring the heels of the gap between their middle and far link; LM keeps running his short line at the hole; the men outside RW sit wide and deep for the 3 on 2.

**Take-off (Pete, 14 Dec 2026: the winger isn't taking off):** RW waits about 5 m behind and 2 m outside the ruck, takes off when he needs to (C-ATT-SWEEP-01), passes 2.5 m inside the ball flat out and collects at about 7 m/s on a 45 degree line; the half passes to him only once he has taken off and is coming across behind him. After the catch he keeps his arc round their non-touching middle (aiming 4 m in front of him and outside), then plays the 3 on 2 with LL and LW.

**The 3 on 2 off the screen (14 Dec 2026):** the winger's passes are to our link (and back to LM); our link's to our winger. A pre-set depth for our link and wing off the winger's take-off (setting pre_depth) makes his pass legal, so he passes in 13 to 16 runs of 16, but our link does not yet finish the 3 on 2 after the catch and tries fall; it is off until that is built.
