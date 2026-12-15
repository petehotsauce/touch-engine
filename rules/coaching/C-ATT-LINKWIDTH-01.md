---
id: C-ATT-LINKWIDTH-01
tier: coaching
title: Links direct the 32 platform by holding width
fit_ref: null
scope: { phases: [midfield, line], roles: [attack], defences: [all] }
settings: { on: true, width_m: 10, drag_width_m: 8, depth_m: 1.5, short_m: 4, in_m: 4 }
exceptions: ["The touch is on (a defender within in_m of the carrier): the link comes in to be half for the 32."]
tests: []
source: "Pete, 15 Dec 2026 (Taxi: LL kept coming in too early)"
since: 2026-12-15
status: in-new-engine
---
When the next platform is a 32 on his side, the link holds his width rather than drifting in to the ball. His width does two jobs: it keeps their link out wide with him (so the 32 channel between their middle and link stays open), and it gives the carrying middle a target to drag towards (C-ATT-DRAG-01): the middle drags across until he is `short_m` from the link, taking their middle with him.

The link stays `width_m` (10 m) off the ball while the play builds, and `drag_width_m` (8 m) off the dragging middle. He comes in to be half only once the touch is on (a defender within `in_m` of the carrier); he knows the 32 is coming his way, so he is ready to go.

**In Taxi:** LL holds his width through the first two touches and during RM's drag, RM drags their left middle towards him, and LL comes in to half for the left 32 at the touch.
