---
id: C-ATT-CATCHPASS-01
tier: coaching
title: Catch-pass (fast transfer) when the outside defender rushes
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { window_s: 0.6, rush_ms: 3, rush_m: 12, check_behind_m: 0.5, short_m: 5, medium_m: 12, extra_s: [0, 0.05, 0.25], long_speed_factor: 0.85 }
exceptions: []
tests: []
source: Pete asked 15 Dec 2026 (32 Short vs Corner–shut, the dumper had time for a catch-pass to the winger); values proposed by Claude
since: null
status: proposed
---
A player catching the ball looks at his outside defender (on the side away from the pass). If that defender is rushing him, closing at 3 m/s or more from within 12 m, he does not draw or wait for a bigger gap. He moves the ball on as he catches it to the man outside, if that man has room.

The transfer is quick over short and medium distances and slower over long ones:
- up to 5 m: no extra time;
- up to 12 m (the flat-pass range in E-PASS-02): +0.05 s;
- longer: +0.25 s, with the ball at 85% of its normal speed.

A receiver who is still at least 0.5 m behind the passer checks his run so the catch-pass isn't forward; he arrives where it lands, at less pace.

**Why:** a rushing outside defender has left the man outside him. The quickest way to punish that is to get the ball there before he can turn back. A long one off the catch is harder, so it gives him more time.

**In the model:** this applies within 0.6 s of the catch, as part of the read (C-ATT-READ-01). The extra release time and slower ball apply to the pass itself (E-PASS-02).
