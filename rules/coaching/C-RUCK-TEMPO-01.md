---
id: C-RUCK-TEMPO-01
tier: coaching
title: "One movement at the ruck"
fit_ref: null
scope: { phases: [midfield, line], roles: [attack], defences: [all] }
settings: { overrun_m: 1, beat_ms: 5, beat_front: 0.5, pick_s: 0.5, wait_s: 1, sweep_room_m: 12 }
exceptions: [a runner going hard to beat his man, touched from the side or behind, carries on with his momentum (not in the box moves)]
tests: []
source: "Pete, 15 Dec 2026 (sub box Standard v the wave: the ruck stuttered; in the box moves nobody takes a 50/50, efficiency first)"
since: null
status: in-new-engine
---
1. The dumper stops and goes down in one movement: he brakes hard on the touch, no more than about 1 m past it, and never walks back to the mark. The exception is a runner going hard to beat his man who is touched from the side or behind: his momentum carries him on.
2. The half comes in from behind, on the line of the ball, never over it. If the planned half can't be there within half a second of the ball being ready, the nearest free man is half.
3. A designed wait for a runner (the sweeper, the latch) is 1 s at most once the ball can be played; if he isn't there, the half plays the next option.
4. In the box moves nobody takes a 50/50: the momentum exception doesn't apply there, so every ruck in a box move is one movement and the subs keep flowing.

**In the model:** on a touch the dumper's speed is capped at the speed from which he stops in 1 m (about 3.7 m/s at 7 m/s²) unless he was over 5 m/s with the toucher at his side or behind (less than about 60 degrees in front), outside the box moves. In the box moves: the planned half is half only if he can reach the ball (at 80% of top speed) by 0.5 s after it is ready, else the nearest free man; the half goes round behind the ball if he is in front of it; the sweeper and latch waits are 1 s. Nobody crossing the ruck while the ball is down is not modelled yet.

**Anticipation (Pete, 15 Dec 2026):** the men who will be half and runner at the next ruck know it from the move and go to where the touch will be (about half a second ahead of the carrier) as soon as the ball is on its way to him, so the ruck is as fluid as a three-man drive's. With the ruck within 12 m of our box's touchline there is no room to sweep round towards the box: the sweeper sits on the half's inside and takes a pop straight up the pitch. A runner's pass goes to a man beside him, never straight back to one behind him. A half with nobody on yet plays it himself rather than standing with it.
