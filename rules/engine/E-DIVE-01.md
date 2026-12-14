---
id: E-DIVE-01
tier: engine
title: Diving for the line
fit_ref: "FIT Playing Rules, 5th edition: 14.2-14.3 (try), 10.8 (touch in-goal before grounding)"
scope: { phases: [line], roles: [attack, defence], defences: [all] }
settings: { flight_s: 0.35, ball_ahead_m: 0.8, keep_speed: 0.9, low_reach_m: 0.8, get_low_s: 0.15, decide_m: 4 }
exceptions: []
tests: []
source: "Pete, 14 Dec 2026 (many tries are scored by diving: it cuts the toucher's reach); values proposed by Claude, agreed by Pete 14 Dec 2026"
since: null
status: in-new-engine
---
A carrier near the line can dive, ball first. Once he leaves his feet he can't change direction or pass. He travels for about 0.35 s at 90% of his speed, and the ball grounds about 0.8 m in front of his chest, so at 7 m/s a dive from about 3 m out grounds the ball on the line.

While he is diving he is low. A defender can only touch him with a low reach (0.8 m instead of 1.32 m), still in front of or beside his hips, and only once he has had time to react to the dive and get his hands down (reaction time plus 0.15 s). A defender already crouched on his line (defending the try line) has his hands down already but still needs the reaction time.

A try is scored if the ball is grounded on or over the line before the touch; a touch first is a roll ball 7 m out (FIT 10.8).

**Why:** Coaches (Touch Screen, Pre & Post Touch; Press Defence) say a defender standing on his line can only react after the dive, so the ball is down before his hand; a defender standing off the line meets the diver before the line, where he is still touchable. This rule makes both come out of the physics.

**In the model:** Not yet. The attack decides to dive when it is within about 4 m of the line and either a defender would otherwise reach it first or the dive grounds the ball before any defender's low reach can get there.
