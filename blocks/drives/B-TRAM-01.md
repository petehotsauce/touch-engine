---
id: B-TRAM-01
tier: block
title: "4-man tram lines (read the defence)"
fit_ref: null
scope: { phases: [midfield], roles: [attack], defences: [piston, wave] }
settings: { switch_arrows: true, mispass: true, shoot_vy_ms: 2, mis_window_m: 9, broken_window_m: 12, broken_pass_s: 0.4, broken_retreat_ms: 3.5, arrows_side_m: 1.5, arrows_depth_m: 3, tram_m: 8, link_depth_m: 2.5, through_side_m: 1, through_depth_m: 3.5, wrap_side_m: 3, wrap_depth_m: 1.5, wide_m: 12, short_m: 2.5, wing_depth_m: 6 }
exceptions: []
tests: []
source: "Legacy playbook, 4-man tram lines (Lions); Pete, 15 Dec 2026"
since: 2026-12-15
status: in-new-engine
---
The two links keep their width and run straight up their own lines, `tram_m` either side of the ruck, like tram rails. The middles take turns at dummy half. The half passes out to a link (alternating sides) and wraps round him (`wrap_side_m` outside, `wrap_depth_m` behind); the other middle runs the line through the middle.

The link reads it live:
- their link comes in on him: give it to the wrapper (2 v 1 on their winger);
- their link holds his width: attack the 32 himself, at the heels of the gap between their middle and link;
- their middle shuts the 32: back inside to the other middle.

If our link is touched out wide (the ruck more than `wide_m` from the centre), the half feeds the other middle short (`short_m`) and the middles run a 33 to bring it back to the middle; then the tram lines start again.

**Fixed lines (Pete, 15 Dec 2026).** The tram lines are set at the first ruck (and again at the middle after a 33), and the links keep to them rather than moving with each ruck. The far link runs up his own line, deep enough for a legal long ball, so he is out wide to finish when the other side breaks the line. The half's feed goes to the toucher's side, read against their other middle wherever he is (v the piston: touch on our LM, RM feeds LL and wraps).
