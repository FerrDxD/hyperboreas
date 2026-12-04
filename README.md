# hyperboreas

Atomic-design **build system** for FigCraft: foundation tokens → components → page,
with light/dark themes, real components, and a verification gate that runs before
the work may be called done.

This package installs two things into an OpenCode config directory:

| File | Goes to | What it is |
|---|---|---|
| `skills/hyperboreas/SKILL.md` | `<config>/skills/hyperboreas/SKILL.md` | The skill: five hard rules, build order, call discipline, gate, DoD |
| `skills/hyperboreas/references/*.md` | `<config>/skills/hyperboreas/references/` | tokens, components, page-assembly, verification, command shapes |
| `agents/ophelia.md` | `<config>/agents/ophelia.md` | The builder agent profile |

## Install

From this directory (no global install needed):

```bash
npx .
```

or

```bash
node bin/install.js
```

The installer prints its destination and refuses to overwrite existing files — it
exits `2` and names them. Use `--force` to replace (it keeps a `.bak` beside each
file it overwrites).

### Every flag

```
node bin/install.js                 install (refuses to overwrite)
            --force                 replace existing files, keep .bak copies
            --verify                compare installed files against this package by hash
            --uninstall             remove what this package installed
            --dry-run               print the plan, write nothing
            --dest <dir>            install somewhere else (also for testing)
```

Install somewhere other than the detected config dir:

```bash
node bin/install.js --dest /tmp/opencode-test
node bin/install.js --verify --dest /tmp/opencode-test
node bin/install.js --uninstall --dest /tmp/opencode-test
```

The destination is `$OPENCODE_CONFIG_DIR` when set, else `$XDG_CONFIG_HOME/opencode`,
else `~/.config/opencode` — the same layout on Windows and Unix.

After installing, reload: OpenCode picks skills up live, and a newly added agent
may need `/reload` before it appears in the agent list.

## Requirements

Node ≥ 16. No dependencies, no network access, no postinstall script.

## Verify

```bash
node bin/install.js --verify
```

Prints `OK`/`DIFFERS`/`MISSING` per file with a short hash, and exits `1` if
anything is out of sync. This is the check that proves an install is not stale.

## What the skill contains

- **Core principle** — the renderer owns geometry, you own structure.
- **Five hard rules** — one vertical auto-layout root; verify per section; one
  Button component with variants filling a row; Badge as one auto-layout frame
  with padding 24; end with `design.audit` and fix the findings.
- **Call discipline** — build trees with `create_node {children}`, one `batch` for
  the palette and each component set, reads with `get_node` and a field list, and
  pin `document:<id>` on every call.
- **Gate** — screenshot, bounds script, audit by id, one `design.fix`, assert
  (a throw is a result), dark mode, then the report.

`references/commands.md` holds every command shape, so a build needs no
catalogue reads. `references/verification.md` holds the bounds walker and the
report template.

## Layout for GitHub

```
skills/hyperboreas/SKILL.md        the skill
skills/hyperboreas/references/     tokens · components · page-assembly · verification · commands
agents/ophelia.md                  the builder agent
bin/install.js                     the installer
```

## License

Apache 2.0. See `LICENSE`.