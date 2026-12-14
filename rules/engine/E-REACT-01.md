---
id: E-REACT-01
tier: engine
title: Reaction time
fit_ref: null
scope: { phases: [all], roles: [all], defences: [all] }
settings: { react_s: 0.3 }
exceptions: []
tests: []
source: Extracted from playbook v299 (MODEL.react), 14 Dec 2026
since: v299
status: in-engine
---
Players react to what they see after 0.3 s.

**Why:** Sets how fast things can happen, so the timing of every play depends on it.

**In the model:** One value for everyone; adjustable in the page's settings panel.

**Clarified 14 Dec 2026:** the clock starts when the ball changes hands (the pick, a pass, a turnover). A clean catch by the man the pass was thrown to is not a new change: defenders reacted to the pass already. A move a defender was already making on a planned trigger (the piston's shooters on the pick) carries on without the delay.
