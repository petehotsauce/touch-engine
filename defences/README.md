# Defences (level 1)

One file per policy. Each sets the shared defence's settings (engine/defence/set.js); the code is engine/defence/systems.js. Agreed with Pete, 14 Dec 2026: line defence is four core policies, each with variants; a variant changes one thing (how the touch is made, which way the toucher goes, where one man stands, or who does which job). Full definitions: the "Line defence policies" doc.

## Line defence

| Core policy | Variants | In the engine |
| --- | --- | --- |
| D-SHUT-01 Corner–shut | Point side, D-PRESS-01 Press, Muddle | shut, press |
| D-HOLD-01 Corner–hold | D-CHANNEL-01 Channel, Link snipe | hold, channel |
| D-MANON-01 Man on | Active link, Eye, Double touch | manon |
| D-SQUEEZE-01 Squeeze | none yet | squeeze |

Not built yet: point side, muddle, link snipe, active link, eye, double touch.

## Midfield defence

| System | Source |
| --- | --- |
| D-WAVE-01 Wave | Lions playbook |
| D-PISTON-01 4-2 piston | Lions playbook |

## Hierarchy (agreed with Pete, 15 Dec 2026; being built)
Four parts, for line and midfield defence:
1. **Policy** (after the touch). Line: corner–shut, corner–hold, squeeze, man on. Midfield: piston (1, 2, 3-player), wave (point defence), 4-2 sub box defence, plus line hold and press (under review).
2. **Shape** (before the touch). Line: standard, press, high link, brave mid–brave link, channel. High link and brave mid are corner–shut only.
3. **Options** (on top, any number): scoop defence, and the old model's tweaks.
4. **Conditioned by**: replaces "expecting the punish". Choose a play off the same platform the defence has been conditioned to defend (D-ANTICIPATE-01 generalised).
