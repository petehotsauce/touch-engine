---
id: E-PASS-02
tier: engine
title: "Pass types: speed, release time and range"
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { float_k: 0.6, pop: { range_m: [0, 5], ball_ms: 11, release_s: 0.1 }, flat: { range_m: [4, 12], ball_ms: [11, 14], release_s: 0.15 }, long: { range_m: [10, 20], ball_ms: 18, release_s: 0.3 }, lob: { range_m: [5, 15], ball_ms: 8, apex_m: 3.0, release_s: 0.3 }, max_range_m: 20 }
exceptions: []
tests: []
source: Pete asked 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: v300
status: behind-switch
---
Four kinds of pass, each with its own range, ball speed and time to get it away:

| Pass | Range | Ball speed | Release | Use |
| --- | --- | --- | --- | --- |
| Pop | up to 5 m | 7 m/s | 0.1 s | Half to a runner hitting a short line; can be given without turning the hips |
| Flat | 4–12 m | 9–13 m/s, faster for longer | 0.25 s | Most passes along the line |
| Long | 10–20 m | 15 m/s | 0.4 s | Skip and wide passes; needs the passer's hips and shoulders turned towards it |
| Lob | 5–15 m | 8 m/s, rising to 3 m | 0.3 s | Over a defender's reach; slow, so the receiver waits |

Nothing goes further than 20 m.

**Why:** Pass choice is a decision with costs: longer and faster takes longer to set up; a lob beats a defender's hands but gives the defence time.

**In the model:** Replaces E-PASS-01 (every pass 14 m/s + 0.12 s). Research basis: in rugby spin passes, ball speed rises in a straight line with pass distance and accuracy falls (passes of 4, 8 and 12 m, players running at 60–80% of top speed; Worsfold & Page); exact speeds are only given in graphs, so the values here are estimates to agree.

**Quicker short passes (Pete, 14 Dec 2026: tune the model so the pass to the splitter can be executed quicker, at pace):** pop 7 → 11 m/s; flat 9–13 → 11–14 m/s and release 0.25 → 0.15 s. A 5 m pass to the dumper now takes about 0.55 s instead of 0.8 s, so it reaches him at pace without him sitting deep.

**Faster long ball (14 Dec 2026, overnight):** long 15 → 18 m/s, release 0.4 → 0.3 s: a 15 m ball now takes about 1.1 s instead of 1.4 s (the 32 2nd phase's long ball to LL arrived after their link had recovered).

## Floated pop (Pete, 15 Dec 2026)
The half's pop to the runner off the ruck is floated: the ball travels at 60% of its normal speed (float_k), so the runner takes it later and the half, passing on the move, has time to get round behind him.
