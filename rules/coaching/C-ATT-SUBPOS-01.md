---
id: C-ATT-SUBPOS-01
tier: coaching
title: "Subs going on and off are out of position"
fit_ref: null
scope: { phases: [midfield, line], roles: [attack], defences: [all] }
settings: { fresh_s: 2, reach_m: 10 }
exceptions: [the latch: the man coming on to take the ball from the half in the sub-on move]
tests: []
source: "Pete, 15 Dec 2026 (sub box: passes were going to players running into or coming out of the box)"
since: null
status: in-new-engine
---
A player running off to the box, or one who has just come on from it, is out of position: nobody passes to him. The one exception is the latch, the man coming on to take the ball from the half in the sub-on move. The pass goes to the nearest man in position instead, or isn't made.

**In the model:** a pass to a player going off, not yet on the pitch, or on for less than 2 s (except the latch while the sub-on move is setting up) is redirected to the nearest team-mate in position behind the carrier within 10 m, or not made. Defenders already leave these players out of their marking (C-DEF-WIDTH-01).
