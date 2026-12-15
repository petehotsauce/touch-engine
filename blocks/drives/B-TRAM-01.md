---
id: B-TRAM-01
tier: block
title: "4-man tram lines (read the defence)"
fit_ref: null
scope: { phases: [midfield], roles: [attack], defences: [piston, wave] }
settings: { switch_arrows: true, mispass: true, shoot_vy_ms: 2, mis_window_m: 9, broken_window_m: 12, broken_pass_s: 0.4, broken_retreat_ms: 3.5, arrows_side_m: 1.5, arrows_depth_m: 3, tram_m: 8, link_depth_m: 2.5, through_side_m: 1, through_depth_m: 3.5, wrap_side_m: 3, wrap_depth_m: 1.5, wide_m: 15, short_m: 2.5, wing_depth_m: 6, inside_side_m: 6, inside_split_m: 0.5, inside_lead_s: 0.4, inside_is_half: true }
exceptions: []
tests: []
source: "Legacy playbook, 4-man tram lines (Lions); Jon's Classroom deck (Drive - tramlines); Pete, 15 Dec 2026"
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

**The inside middle holds his width (Pete, 15 Dec 2026; Jon's deck, slide 5).** The other middle (usually the dumper) stays a little wider on the inside of the link, `inside_side_m` across and `through_depth_m` behind where the link is going (`inside_lead_s` ahead), as a real inside option, instead of coming in early to be half: this overrides the general rule of anticipating the half (C-HALF-01). He keeps up with the link and never drops back to get there. Jon: if he hasn't had the ball within about a second he is probably the half, so when the link takes the touch the inside middle comes in to be half and the wrapper is the next runner (`inside_is_half`), overriding the closest-man rule (B-OPEN-01).

**Splitting infield (Pete, 15 Dec 2026).** The inside middle splits infield and holds his width there: no further out than `inside_side_m` inside the link, nor further out than the ruck he dumped at (`inside_split_m`); he was following the link out. The link's reads: their link bites on the wrapper, dummy and attack the space at their middle in the pocket; their shooting middle bites in, slip it to the inside middle; their link bites in on him, slip it on to the wrapper. Whoever takes the slip angles infield at their middle in the pocket (the retreating toucher). Piston compromised: arrows; if not, a 33 and tram lines again.

**The link stays square (Pete, 15 Dec 2026).** The link runs straight up his tram line, square, not out to in, and never turns to find a man. Their link bites in on him (within `bite_m`, or closing faster than `bite_ms` within `bite_far_m`): he pops into the space where the wrapper should be and the wrapper runs onto it (the wrapper is an option once he is on his way round, behind the link and within `wrap_pop_m`; the pass leads him out). Their shooting middle bites in: he slips it inside to the middle holding his width. Their link goes with the wrapper: the dummy, and he attacks the space himself at their middle in the pocket. Whoever takes the pop or the slip runs flat out into the pocket. Piston compromised: arrows, wherever the touch was; touched outside `wide_m`: a 33 and tram lines again.

**Roles by position (Pete, 15 Dec 2026).** If our link (or the wrapper who took his pop) is touched in the middle (within half a tram width of the centre of the tram lines), everyone takes the role of the position he is now in: the inside middle, now in the other middle's position, is half and feeds the link on the side of the touching (most compromised) middle; the wrapper, now out wide, is that side's link; the dumper is a middle.
