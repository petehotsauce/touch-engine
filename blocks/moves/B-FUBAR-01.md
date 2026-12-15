---
id: B-FUBAR-01
tier: block
title: "FUBAR (32 Long into 33 Backdoor)"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { ll_round_m: 4, ll_deep_m: 4, dumper_in_m: 3, fake_chase_ms: 3, fake_chasers: 4, half_wait_s: 1.0 }
exceptions: []
tests: []
source: "Jon, Classroom ('Line attack - FUBAR'); Pete, 15 Dec 2026"
since: 2026-12-15
status: in-new-engine
---
A 32 Long followed by a 33 Backdoor off the second touch, so it must start on the fourth touch at the latest. Every option of both moves stays live: if they shut, LM plays the 3 v 2 outside (LM, LL, LW v their link and wing); if they chase him out, the inside ball to RL running between their middles, who scores if the hole is there or takes the touch on their middle. LL watches LM: while LM runs out he runs his normal line; as soon as LM gives the inside ball he turns for the backdoor. LM follows his pass to be half and feeds LL on the sweep round the toucher; RL dumps and steps infield. If the whole line sprints after the backdoor runner, the half fakes it and goes back inside.

In the model: phase 1 is the 32 Long as built (B-32-LONG-01); phase 2 the backdoor, with whoever took the second touch as dumper (LM if he took it himself, with RL as half).

**LM's read, scripted (Pete, 15 Dec 2026).** Once engaged, LM counts the outside: a real 3 v 2 (no more than two defenders out there, nobody chasing him from inside), he plays it; otherwise the inside ball to RL, who runs the inside line between their middles behind LM's hands. The general read only decides how he plays the 3 v 2 once he has chosen it.
