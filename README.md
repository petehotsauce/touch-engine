# touch-engine

Touch rugby play engine: FIT laws, coaching rules and building blocks for simulating, testing and prompting attacking plays against real defensive systems.

Roadmap: see the plan document "20261200 Dutch Lions Playbook – Roadmap to a play engine".

## How it is organised: seven levels

Rules and build order follow seven levels of play; each uses the ones below it.

| Level | What it defines | Folder |
| --- | --- | --- |
| 0 Laws, physics, vocabulary | FIT 5th edition laws as written; player physics for all (speed, acceleration, turning, reach, reaction); glossary of channels and roles | `rules/laws/`, `rules/engine/`, `rules/glossary.md` |
| 1 Defensive policies | Set-up, roles, positions, defensive channels, reads, reactions, defender handicaps | `defences/`, `rules/coaching/` |
| 2 Driving patterns | Roles, running lines, speeds, timing, reads, options in drives | `blocks/drives/` |
| 3 Attacking frameworks | 33, 32, 23, 21 platforms: toucher, dummy half, runner | `blocks/platforms/` |
| 4 Line attack | Platforms that create vulnerabilities, plays from them, passes, decision framework | `blocks/line/` |
| 5 Tap-offs and finishing sets | Strings of plays from levels 2–4 to the try line | `plays/` |
| 6 Box-on, box-off | Substitution sequences that keep making ground | `plays/box/` |

Also: `engine/` (simulation code), `tests/` (scenarios and targets; every test names the rule it checks), `site/` (the coaches' page; `site/legacy/playbook.html` is playbook v299, the reference).

## Ground rules

1. A rule change is a commit that names the rule ID and adds a line to `CHANGELOG.md`.
2. Laws change only when the FIT rulebook changes. Coaching rules change when a coach says so, with their name and date in `source`.
3. A change goes in only if the tests still pass, or the commit says which targets moved and why.
4. Numbers live in a rule's `settings`, not in the code: the engine reads them from the rules.
