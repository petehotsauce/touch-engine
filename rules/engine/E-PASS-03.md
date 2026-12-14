---
id: E-PASS-03
tier: engine
title: "Passing limits: direction, body and accuracy"
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { max_back_deg: 115, pop_m: 3, pop_max_back_deg: 150, against_hips_extra_s: 0.15, out_the_back_extra_s: 0.2, accuracy_sd_m: { at_5m: 0.3, at_10m: 0.6, at_15m: 1.0 }, speed_accuracy_factor_at_top_speed: 1.5 }
exceptions: []
tests: []
source: Pete asked 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: null
status: partial (direction limit in the new engine)
---
- **Direction:** the ball must not travel forward (L-FORWARD-01). A passer at full pace carries the ball forward with him, so a pass to a man level with him has to be aimed slightly back.
- **Body:** passing to the side the hips face away from takes about 0.15 s more, and a pass out the back of a runner 0.2 s more.
- **Accuracy:** a pass lands within about 0.3 m of the target at 5 m, 0.6 m at 10 m and 1 m at 15 m. At full speed the error is about half as large again.
- **After a touch:** the ball must be gone before the touch; a touched player can't pass (he must rollball).

**Why:** These are the limits that make a pass a risk rather than free.

**In the model:** Accuracy is used for catching (E-CATCH-01) and for scoring risky options when the attack starts choosing (stage 4). Forward is judged by the direction of the hands (Pete, 14 Dec 2026): the ball must not travel forward relative to the passer, so at pace it may drift forward over the ground. In v300 (switch) every pass is aimed so it is not forward out of the hands; the forward-pass test checks this.

**Direction against the run (Pete, 14 Dec 2026: a pass straight back against the way he is running is not realistic):** in the new engine a pass longer than 3 m may leave at most 115 degrees from the passer's running direction (across the body and somewhat back); a pop of up to 3 m, to a wrapper coming round, up to 150 degrees. The read only passes to men inside those limits.
