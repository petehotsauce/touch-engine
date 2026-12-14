# Tests

## Targets (`targets/`)

The drawn plays in the legacy playbook are the reference. Each target file records, for one play, what happened against each defence in four runs: the outcome and every touch (carrier, toucher, where, when).

The aim is for the engine to reach the same outcomes from blocks and rules alone, without drawn runs. A target is matched when the outcome is the same and each touch is the same carrier and toucher, within the `tolerance` set in the file (2 m, 0.5 s to start).

Targets are outcomes, not paths: players may take different routes as long as the play unfolds the same way. If a coach decides the engine's new outcome is better than the drawn one, the target is updated in the same commit, with the reason in `CHANGELOG.md`.

## Rule tests

Each rule names its tests in its `tests` field. Their scenarios will live in `scenarios/` from stage 0.
