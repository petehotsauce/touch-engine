---
id: C-ATT-CORNER-01
title: The runner against a cornering toucher
level: coaching
source: Pete, 15 Dec 2026
settings: { look_s: 1.0, step_ok_s: 0.7, step_land_m: 2, step_room_m: 4, look_m: 8, beat_margin_m: 1.0, past_m: 1.0, free_m: 3, pass_max_m: 12, infield_m: 1.5, second_fwd_m: 2, second_ms: 5 }
---

A decision, made once, when the toucher is cornering back across the runner's line and will be onside within `look_s`:

1. **Can I beat him outright?** Project both men to the moment he gets onside. If the runner is then more than reach + `beat_margin_m` from where the toucher gets onside, or already `past_m` beyond him, he keeps running (stepping in behind him if he needs to, C-ATT-READ-01). He can also beat him with the step behind him if he sees him at least `step_ok_s` before he is onside and nobody live is within `step_room_m` of where the step lands, inside.
2. **If not, pass out** to the short side he is attacking, to the nearest man outside him who is behind him, within `pass_max_m` and free (no live defender within `free_m`).
3. **If nobody is free, set up the second phase:** step in early, towards a touch `infield_m` infield of the first ruck, so he doesn't run away from the half, who is half again.
