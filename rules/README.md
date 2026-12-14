# Rules library

Three tiers, kept apart because different people change them for different reasons.

| Tier | Prefix | Folder | Changed by |
| --- | --- | --- | --- |
| Laws | `L-` | `laws/` | Only the FIT rulebook (5th edition, as written) |
| Coaching rules | `C-` | `coaching/` | Coaches, named in `source` |
| Engine settings | `E-` | `engine/` | Tuning from tests |

## One rule, one file

Each rule is a Markdown file named after its ID (`L-ONSIDE-01.md`). The block between the `---` lines holds structured fields that the engine and tests read; the text below it is for people. Copy `_template.md` to start a new one.

| Field | Meaning |
| --- | --- |
| `id` | Stable ID; never reused |
| `tier` | `law`, `coaching` or `engine` |
| `title` | One line |
| `fit_ref` | Laws only: rule number in the FIT 5th edition |
| `scope` | Phases (`tap`, `midfield`, `line`), roles and defences it applies to |
| `settings` | The numbers it uses; the engine reads these |
| `exceptions` | IDs of rules that override it, each with its own reason |
| `tests` | IDs of the tests that prove it holds |
| `source` | Who set it and when |
| `since` | Version it arrived in |
| `status` | `in-engine`, `partly`, `wrong`, `not-modelled` |
