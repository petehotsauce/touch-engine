# Engine settings (level 0)

Player physics and ball settings, extracted from playbook v299. Values are what the engine uses now, not yet checked against real players.

| Rule | Setting | Values |
| --- | --- | --- |
| E-SPEED-DEF-01 | Defender running speeds | `{ forward_ms: 6.6, backpedal_ms: 4.8, lateral_ms: 4.6, diagonal_ms: 5.8, accel_ms2: 5 }` |
| E-SPEED-ATT-01 | Attacker running speeds | `{ auto_ms: 5.4, max_ms: 7.0, accel_ms2: 9, back_door_ms: 6.5 }` |
| E-RETREAT-01 | Retreating to the onside line | `{ retreat_ms: 3.3, turn_s: 0.3, zone_m: 13, midfield_retire_m: 7.2 }` |
| E-REACH-01 | Touch reach | `{ reach_m: 1.32, midfield_reach_m: 1.6, chase_from_behind_m: 1.9 }` |
| E-REACT-01 | Reaction time | `{ react_s: 0.3 }` |
| E-TURN-01 | Change of direction costs time | `{ trigger_ms: 4.0, window_s: 1.0, penalty_s: 0.9 }` |
| E-PASS-01 | Pass flight | `{ ball_ms: 14, release_s: 0.12 }` |

## Proposed (Pete, 14 Dec 2026)

One set of physics for everybody; defenders lose through direction and hips, not speed.

| Rule | What it says |
| --- | --- |
| E-PHYS-01 | Same top speed (8 m/s) and acceleration (7 m/s²) for all |
| E-DIR-01 | Backwards 65%, sideways 60% of top speed |
| E-HIPS-01 | Hips turn 360°/s; turning circle limited at speed; a cut keeps 70% of speed |
| E-FIX-01 | Fixed = hips turned 90°; stepping back inside costs him about 0.5 s |
| E-REACH-02 | Touch only in front or to the side, within 1.32 m |
| E-PASS-02 | Pop, flat, long and lob passes with their own speed, range and release time; 20 m maximum |
| E-PASS-03 | Passing limits: never forward, extra time against the hips or out the back, accuracy falls with distance and speed |
| E-CATCH-01 | Clean catch within 0.5 m; a stretch costs speed; behind costs more; further is a drop |
| E-INTERCEPT-01 | Defender within 1 m of the ball's path, below 2.4 m, facing it, after 0.3 s: 70% catch at 0.5 m, 30% at 1 m |
