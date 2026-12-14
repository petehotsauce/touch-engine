# touch-engine

Touch rugby play engine: FIT laws, coaching rules and building blocks for simulating, testing and prompting attacking plays against real defensive systems.

Roadmap: see the plan document "20261200 Dutch Lions Playbook – Roadmap to a play engine".

## How it is organised

| Folder | Holds |
| --- | --- |
| `rules/laws/` | The laws of the game, from the FIT Playing Rules, 5th edition, as written. One file per law that affects play. |
| `rules/coaching/` | How our players should play: the tactical rules coaches set. |
| `rules/engine/` | Engine settings: speeds, reach, reaction times. |
| `blocks/` | Attack building blocks (32 Short, 32 Long, 33, back door, splitter, drives). From stage 1. |
| `defences/` | Defensive systems as behaviours (Wave, piston, press...). From stage 2. |
| `plays/` | Plays as sequences of blocks. |
| `engine/` | The simulation code. |
| `tests/` | Scenarios and targets. Every test names the rule it checks. |
| `site/` | The page coaches use. `site/legacy/playbook.html` is the current playbook (v299), kept as the reference. |

## Ground rules

1. A rule change is a commit that names the rule ID and adds a line to `CHANGELOG.md`.
2. Laws change only when the FIT rulebook changes. Coaching rules change when a coach says so, with their name and date in `source`.
3. A change goes in only if the tests still pass, or the commit says which targets moved and why.
4. Numbers live in a rule's `settings`, not in the code: the engine reads them from the rules.
