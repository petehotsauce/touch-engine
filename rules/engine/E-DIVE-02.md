---
id: E-DIVE-02
tier: engine
title: Defenders diving for a touch
fit_ref: "FIT Playing Rules, 5th edition: 10 (the touch)"
scope: { phases: [all], roles: [defence], defences: [all] }
settings: { min_speed_ms: 4.5, max_angle_deg: 30, dive_reach_m: 2.6, flight_s: 0.4, keep_speed: 0.85, miss_down_s: 1.8, touch_down_s: 1.0, chance: 0.5, look_s: 0.5, gain_s: 0.1, fixed_m: 3, fixed_s: 0.6, min_close_ms: 1.5, engaged_m: 1.5 }
exceptions: []
tests: []
source: "Pete, 15 Dec 2026 (defenders dive only with momentum, within about 30 degrees, and pay heavily for a miss); values proposed by Claude"
since: null
status: proposed
---
A defender can dive at the ball carrier to make a touch he can't make on his feet. All of these must hold:
- **He is running fast:** at least 4.5 m/s.
- **The carrier is straight ahead:** within 30° of the way he is already running. A dive carries momentum; he can't dive sideways or back. To dive at a man off his line he must first bend his run.
- **The carrier is just out of reach:** beyond his standing reach (1.32 m) but within his full stretch (2.6 m), aiming at where the carrier will be halfway through the dive.
- **The dive gains him something:** either he would miss on his feet (on present courses the carrier never comes within standing reach in the next 0.5 s: he is being beaten, or the carrier is getting to the corner), or the dive gets the touch at least 0.1 s sooner than his feet would (he is rushing a runner who is about to pass).
- **He chooses to:** even then he goes only half the time (one decision per chance). Diving is a last resort, not a habit.

A dive takes 0.4 s, at 85% of his speed, in a straight line. His reach grows from standing to full stretch over the dive, straight ahead within 30°. He touches the carrier only if the carrier is within it while still holding the ball. If the carrier has passed, the dive does nothing.

**The cost:**
- **A miss:** he is on the ground for 1.8 s and then gets up from standing. He is out of the game for well over 2 s; in midfield that leaves a hole for the next phase.
- **A touch:** he is still on the ground for 1.0 s. That slows his retreat to onside and can matter for the next phase.

**Why:** a dive buys about a metre of reach. That only makes sense when a defender's momentum is already taking him at the carrier, as when covering the corner or chasing a break. A defender who dives at a runner who has just passed is out of the game. Multiphase attack should exploit that.

**Fixed on the passer (Pete, 15 Dec 2026).** A defender fixed on the passer (within `fixed_m`, facing him) at the moment of the pass cannot dive out at the receiver for `fixed_s`: his hips are on the passer. In the 33 Backdoor, their LM, fixed by our LM on his outside, no longer dives onto RM after the slip.

**Closing, not chasing (Pete, 15 Dec 2026).** A defender dives only if he is closing on the carrier at `min_close_ms` or more; never at a man running away from him.

Nor while another attacker is within `engaged_m` of him: he is still tied up with that man.
