---
id: B-32-COUNTIES-01
tier: block
title: "32 Counties"
fit_ref: null
scope: { phases: [line], roles: [attack], defences: [all] }
settings: { half_stay_m: 3.5, half_behind_m: 1.5 }
exceptions: []
tests: []
source: "Legacy playbook (Lions sheet, Touch Screen); built in the new engine overnight 14-15 Dec 2026 at Pete's request; reworked 23 Dec 2026 from a squad member's feedback, passed on by Pete"
since: null
status: in-new-engine
---
See engine/attack/plays.js (play32Counties) for the play as built on the core read, scan, support, kick and sweep rules. Settings are read from this file with defaults in the code.

## The half stays in the 32 channel (23 Dec 2026)
The mid dumps and crosses to the open side; the link at half pops it straight back. The link does not wrap the mid: he stays in the 32 channel on the short side (`half_stay_m` outside the ruck, `half_behind_m` behind the ball). The mid runs at the 33 channel and engages it: a 4 on 3 with our other mid, far link and far wing.

**Tried and left out:** holding the pop until the mid was 1.5 m or more across the ruck. It scored far less (17 of 96 runs against 54), so the pop still goes at once.
