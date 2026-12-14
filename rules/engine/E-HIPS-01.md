---
id: E-HIPS-01
tier: engine
title: "Hips: which way a player faces, and how long turning takes"
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { hip_turn_deg_s: 360, plant_cut_speed_factor: 0.7, lateral_grip_ms2: 6.0 }
exceptions: []
tests: []
source: Pete, 14 Dec 2026; values proposed by Claude from research; agreed by Pete 14 Dec 2026
since: v300
status: behind-switch
---
Every player has a hip direction as well as a position. Hips turn at up to 360° a second, so a quarter turn takes 0.25 s and a full about-turn 0.5 s, plus the 0.3 s reaction time when the player is reacting to someone else. At speed, a player can only curve as tightly as his grip allows (radius = speed² / 6 m/s²): at 7 m/s the tightest arc is about 8 m. A sharp cut (a sidestep) means planting a foot: the player keeps about 70% of his speed and then re-accelerates.

**Why:** Turning, not speed, is what decides most one-on-ones in touch. An attacker who makes a defender turn his hips the wrong way has bought half a second.

**In the model (v300, switch):** defenders keep facing the ball while they can get where they are going shuffling or backpedalling, and turn to run when they need more speed; attackers face the way they run; a carrier's side step keeps 70% of his speed and gets extra grip for 0.35 s. Turning-circle limit not applied separately yet. Earlier note: Replaces the current turning handicap (E-TURN-01), which applies only to defenders crossing at over 4 m/s. Game references: steering models used in sports and strategy games limit turning by speed and give players momentum, so a quick change of direction costs time rather than happening instantly.
