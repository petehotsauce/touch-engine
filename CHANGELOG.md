# Change log

Newest first. One line per change: date · what changed · rule or play IDs.

| Date | Change | IDs |
| --- | --- | --- |
| 2026-12-14 | Piston worked by middles and links only (Pete; Lions sheet; Touch Screen midfield press): wingers hold the width. Touches: middles 28, links 19, wingers 0 (was 8 of 46). Still 3.8 m a touch while it runs. Also: drives from our 7 m, three-man rotation, full pitch in the lab | D-PISTON-01, B-ARROWS-01 |
| 2026-12-14 | Timed strike (Pete): the arrows runner no longer goes past the half; he starts his run so he catches at pace about level with the ball. Target revised (Pete): halfway by the third touch. Third touch (8 runs, halfway = 35): hold 34.1, channel 34.3, press 35.1, man on 33.9, piston 37.3, wave beaten 5 in 8. Piston test now passes | B-ARROWS-01, D-PISTON-01 |
| 2026-12-14 | Piston second line shoots on the pick (Pete): shooters load beside the ruck, start on the half's hands, no reaction delay, chase the runner to the touch. Reaction: a clean catch no longer restarts the 0.3 s. Target (drive to halfway, ~20 m) not met: piston ~46 m, hold ~41 m over 8 seeds | D-PISTON-01, E-REACT-01 |
| 2026-12-14 | Width in the 3 on 2 (Pete): each extra metre of width gives the receiver about a metre more from the nearest defender; drill takes a width setting; test added | C-ATT-3V2-01 |
| 2026-12-14 | Receiver attacks the pass at full speed (Pete): 3 on 2 back to 10/10 with the agreed pass speeds (no change to pass speeds needed). Drives now gain more against the piston (~52 m): piston test marked to do | C-ATT-3V2-01, D-PISTON-01 |
| 2026-12-14 | Winning the ruck is a contest against time (Pete): a defender closing at 3 m/s+ within 0.8 s of the runner getting the ball is square (ruck lost); closing under 1.5 m/s or after 0.8 s, stepped (ruck won); a wrap threat within 3 m makes the biter hesitate. Pressing systems (press, piston) now shoot up to meet the runner; line systems wait in his path. Test added | C-DUMP-01, D-PRESS-01, D-PISTON-01 |
| 2026-12-14 | A good drive beats the wave (Pete): arrows runner strikes from 3 m (was 6 m). Drive v wave: 5/5 tries; v piston: 34-51 m, 1 try in 5 | B-ARROWS-01 |
| 2026-12-14 | Defence tuning: biter commits; defenders get into the runner's path square to him (intercept, not chase); retire towards their spot; imminent by time (0.6 s); wave and piston squeeze towards the ruck; late reach only against a running dummy half (defenders may now touch the half). Physics: turning limited by grip, speeding up by the acceleration curve. Drive stand-in: straight arrows, half on the carrier's heels. 3 on 2: draw closer (1.8 m) and only a defender in front. Drive results: piston ~32 m, wave ~41 m (2 of 5 tries), hold and press mixed. 3 on 2 now fails with the agreed pass speeds (todo) | C-ATT-3V2-01, D-WAVE-01, D-PISTON-01, E-HIPS-01 |
| 2026-12-14 | Level 1 systems in the new engine (hold, channel, press, man on, wave, piston); release call, late reach, dominant/light touch, diving (agreed); arrows drive stand-in; drills and lab. 3 on 2 test now >= 7/10 against the holding defence. Drives still beat every system: defences not yet tuned | D-*, E-DIVE-01, C-DEF-* |
| 2026-12-14 | Research limited to Touch Screen (Pete): other sources moved to an appendix and dropped from the rules; Double Touch and Active Links added | research, C-DEF-* |
| 2026-12-14 | Defence research (Touch Screen, England Touch, TFA): set defence now stands in the gaps, off the line by role, holds instead of coming up, toucher pulls a corner, open side bladed | C-DEF-GAP-01, C-DEF-CORNER-01, C-DEF-BLADE-01, C-DEF-TOUCH-01, C-DEF-MARK-01 |
| 2026-12-14 | Proposed: diving for the line (Pete). Research notes on defence started (research/defence-sources.md) | E-DIVE-01 |
| 2026-12-14 | New engine started: physics, ball, world, level 1 set defence, basic attack, drills, 8 tests, lab page. Rule files fixed to valid YAML; engine reads its settings from them. 3 on 2 trigger tightened (step in from 3 m at 2 m/s) | E-*, L-*, C-DEF-MARK-01, C-ATT-FIX-01, C-DEF-RETIRE-01, C-ATT-3V2-01, C-DUMP-01 |
| 2026-12-14 | v302: 3 on 2 read for every carrier after a line play's drawn move, rolling start (physics switch); engaging rules from Pete added | C-DEF-MARK-01, C-ATT-FIX-01, C-DEF-RETIRE-01, C-ATT-3V2-01, E-ROLL-01 |
| 2026-12-14 | v301: winning the ruck behind the physics switch. Dumper and half rules from Pete added | C-DUMP-01, C-DUMP-02, C-HALF-01 to 04 |
| 2026-12-14 | v300: new physics behind a switch (one set of physics, hips, front-only reach, pass types, interceptions); forward pass judged by the hands; L-HALF-01 found fully in engine; comparison in tests/results-20261214-physics-v2.md | E-*, L-FORWARD-01, L-HALF-01 |
| 2026-12-14 | Proposed: pass types, passing limits, catching, interceptions. Physics proposals (E-PHYS-01 etc.) agreed in principle by Pete | E-PASS-02, E-PASS-03, E-CATCH-01, E-INTERCEPT-01 |
| 2026-12-14 | Glossary: channels (10, 21, 32, 33) separated from platforms (33, 32, 23, 21, 12), per Pete | glossary |
| 2026-12-14 | Proposed: one set of physics, direction and hip rules, fix definition, front-only reach (Pete); 33 and 32 confirmed, 23 and 21 inferred | E-PHYS-01, E-DIR-01, E-HIPS-01, E-FIX-01, E-REACH-02, glossary |
| 2026-12-14 | Player physics written down (7 engine settings from v299); L-HALF-01 confirmed and set to partial | E-*, L-HALF-01 |
| 2026-12-14 | Correction: 10 m applies only to tap-offs and penalty taps (Pete); engine already matches, L-TAP-01 now in-engine | L-TAP-01, L-ONSIDE-01 |
| 2026-12-14 | 14 FIT laws added at level 0 with engine status; tap retire distance found to differ (engine 7 m, FIT 10 m) | L-* |
| 2026-12-14 | Reorganised around seven levels of play; glossary added (level 0) | — |
| 2026-12-14 | Repository set up: folder structure, rule format, legacy playbook v299 added as reference, Taxi and FUBAR outcome targets captured from it | — |
