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
