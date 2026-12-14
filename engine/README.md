# Engine

The new behaviour engine. Players move under one set of physics and the rules in `rules/`; nothing is drawn except where players start.

| File | What it does | Rules |
| --- | --- | --- |
| `build-rules.js` | Builds `rules.json` from the rule files, so settings live in `rules/`, not in code | all |
| `physics.js` | Speed, acceleration, direction, hips, reach, fixed | E-PHYS-01, E-DIR-01, E-HIPS-01, E-FIX-01, E-REACH-02, E-REACT-01 |
| `ball.js` | Pass types, lead passes never forward out of the hands, ball flight | E-PASS-02, E-PASS-03, L-FORWARD-01 |
| `world.js` | Touches, rucks (won or lost), onside line, half, tries, interceptions, reaction time | L-ONSIDE-01, L-TOUCH-01, L-HALF-01, L-TRY-01, L-SIX-01, C-DUMP-01, E-INTERCEPT-01 |
| `defence/set.js` | Level 1: mark your man, bite, step in, hesitate, retire when the touch is imminent | C-DEF-MARK-01, C-ATT-FIX-01, C-DEF-RETIRE-01 |
| `attack/basic.js` | Stand-in attack until the level 2-4 blocks exist: run, support, 3 on 2 read, play the ball | C-ATT-3V2-01, C-HALF-01 |
| `scenarios.js` | Drills for tests and the lab page | |

Run the tests with `npm test`. The lab page (`lab.html`) plays the drills.

Coordinates: x 0-50 m from the left touchline; y metres from the try line the attack is running at.
