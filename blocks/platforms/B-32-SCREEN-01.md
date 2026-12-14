---
id: B-32-SCREEN-01
tier: block
title: "32 Short screen"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { catch_inside_m: 2, catch_behind_m: 2, arc_depth_m: 4.5, reach_m: 9 }
exceptions: []
tests: []
source: "Pete's variation on the 32 Short (legacy playbook); built in the new engine 14 Dec 2026 at Pete's request"
since: null
status: in-new-engine
---
LM runs the same short line at the toucher's hole as in the 32 Short, a decoy. RW comes round at full pace on a deep arc behind him and takes the half's pass behind LM, attacking the gap their middle leaves when the middles shut on LM's line, with LL and LW outside him for a 3 on 2.

**In the model (engine/attack/plays.js, play32Screen):** RW starts his arc before the fix (40 m across, 5 m deep at the start: from the wing he can't get round in the 2.2 s the fix, dump and pick take). He aims to pass 2 m inside and 2 m behind the ball, flat out. After his one step the half passes to RW if he is behind him, inside him and within 9 m; otherwise to LM, and it is a 32 Short. RW reads (C-ATT-READ-01) with LL, LW and LM as options, preferring the heels of the gap between their middle and far link; LM keeps running his short line at the hole; the men outside RW sit wide and deep for the 3 on 2.
