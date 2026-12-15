---
id: C-DEF-WIDTH-01
tier: coaching
title: "Keep your width against subs: only mark men in play"
fit_ref: null
scope: { phases: [midfield, line], roles: [defence], defences: [all] }
settings: { fresh_s: 1.5, edge_m: 4, shape_edge_m: 18 }
exceptions: []
tests: []
source: "Pete, 15 Dec 2026 (the wave v the sub box Long: five defenders in one third of the pitch, following men who were subbing off)"
since: null
status: in-new-engine
---
An attacker running off to his box, one not yet on the field, or one who has only just come on and is still by the touchline is not in play: he is in nobody's channel. The defence marks and spaces itself on the attackers in play, so it keeps its width and doesn't get dragged towards the box by men leaving the field. One or two defenders cover the box side; the rest hold the width.

**In the model:** marking (C-DEF-MARK-01), the outside count (C-DEF-OUTSIDE-01), the max gap (C-DEF-ZONE-01) and the piston's exposure count leave out attackers subbing off, entering, or on for less than 1.5 s and within 4 m of a touchline.

**With the ball by a touchline:** the touchline is a defender. The man on the ball and the wing cover that corner; the rest of the line shapes on a ball no nearer the touchline than 18 m (in the wave, the middles and links set either side of that point), so the line keeps its width.
