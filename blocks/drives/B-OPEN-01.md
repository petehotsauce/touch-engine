---
id: B-OPEN-01
tier: block
title: "Opening mid-mid dump (4-man drives)"
fit_ref: null
scope: { phases: [midfield], roles: [attack], plays: [B-DRIVE4-01, B-TRAM-01] }
settings: { on: true, cover_m: 1.6, cover_speed_ms: 6, cover_extra_s: 0.9, slip_ttc_max_m: 3.5, step_m: 3.2, step_ttc_s: 0.55, fix_out_m: 0.8, slip_m: 2.6, slip_ttc_s: 0.45, behind_m: 0.4, inside_depth_m: 1.5, carry_ms: 6, up_side: true, toucher_first: true, up_window_m: 10 }
exceptions: []
tests: []
source: "Pete, 15 Dec 2026"
since: null
status: in-new-engine
---
**How it works (Pete, 15 Dec 2026):** both 4-man drives start with an attempt to get a strong mid-mid dump in the 33 channel. Against a piston or a wave the middle opposite the ball carrier steps up. The carrier fixes him on his outside, then passes inside to the other middle, who drives hard into the 33 channel.

**Who goes to half:** the closest player goes to half unless a call says otherwise (a good general rule for open play). In tram lines the call is that the middles take it, so the closer middle who did not dump.

**Which side the half passes to:** the side with the defender furthest up the pitch, typically the toucher, because after the pass the other middle turns and runs to get onside.

**In the model:** the carrier runs at 0.8 m outside the opposite middle and slips the ball inside when he is within 2.6 m or 0.45 s of the touch, provided the inside middle is at least 0.4 m behind him (no forward pass). The inside middle holds 1.5 m behind, between the carrier and the gap, and hits the gap between their middles. The half reads the defender furthest up within 10 m of the ruck (wingers left out).
