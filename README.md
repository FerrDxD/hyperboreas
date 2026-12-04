# hyperboreas

Atomic-design **build system** for FigCraft: foundation
tokens → components → page, with light/dark themes, real components, and a
verification gate that runs before the work may be called done.

One `SKILL.md` plus its references. It installs into Claude Code, OpenCode,
Cursor, Codex, and 70+ other agents through the open
[skills CLI](https://github.com/vercel-labs/skills), or as a native Claude Code
plugin.

## Quick start — any agent

Requires Node.js 22.20+ for the `skills` CLI. Run from your project:

```bash
npx skills add FerrDxD/hyperboreas             # install the skill
npx skills add FerrDxD/hyperboreas --list      # inspect before installing
npx skills add FerrDxD/hyperboreas --skill hyperboreas -g
```

By default the skill is installed into the current project. Add `-g` to install
it globally, or `-a <agent>` to target one agent:

```bash
npx skills add FerrDxD/hyperboreas -a claude-code
npx skills add FerrDxD/hyperboreas -a opencode
npx skills add FerrDxD/hyperboreas -a cursor
```

The CLI copies the whole skill folder, so `references/` travels with `SKILL.md`.
It installs the **skill**; the Ophelia agent is installed by the Claude Code
plugin or the OpenCode installer below.

## Claude Code — native plugin

```text
/plugin marketplace add FerrDxD/hyperboreas
/plugin install hyperboreas@hyperboreas
```

The plugin ships the `hyperboreas` skill and the `ophelia` builder agent.

## OpenCode — bundled installer

The repo also ships a dependency-free installer that copies the skill **and**
the Ophelia agent into an OpenCode config directory. From a clone:

```bash
npx .                       # or: node bin/install.js
```

It prints its destination and refuses to overwrite existing files — it exits
`2` and names them. Use `--force` to replace (a `.bak` copy is kept beside each
file it overwrites).

```
node bin/install.js                 install (refuses to overwrite)
            --force                 replace existing files, keep .bak copies
            --verify                compare installed files against this package by hash
            --uninstall             remove what this package installed
            --dry-run               print the plan, write nothing
            --dest <dir>            install somewhere else (also for testing)
```

```bash
node bin/install.js --dest /tmp/opencode-test
node bin/install.js --verify --dest /tmp/opencode-test
node bin/install.js --uninstall --dest /tmp/opencode-test
```

The destination is `$OPENCODE_CONFIG_DIR` when set, else
`$XDG_CONFIG_HOME/opencode`, else `~/.config/opencode` — the same layout on
Windows and Unix. After installing, reload: OpenCode picks skills up live, and
a newly added agent may need `/reload` before it appears in the agent list.

## Manual install

Copy `skills/hyperboreas/` into the skills directory your agent reads. The two
common global locations:

| Agent | Destination |
|---|---|
| Claude Code | `~/.claude/skills/hyperboreas/` |
| OpenCode | `~/.config/opencode/skills/hyperboreas/` |

For any other agent, prefer `npx skills add` — it knows the right path.

## Requirements

- **FigCraft** desktop app running with its MCP server attached (default
  `http://127.0.0.1:7979`). The skill drives FigCraft tools; without them it has
  nothing to build with.
- Node ≥ 22.20 for `npx skills`; Node ≥ 16 for the bundled installer.
- The installer has no dependencies, no network access, and no postinstall
  script.

## What the skill contains

- **Core principle** — the renderer owns geometry, you own structure.
- **Five hard rules** — one vertical auto-layout root; verify per section; one
  Button component with variants filling a row; Badge as one auto-layout frame
  with padding 24; end with `design.audit` and fix the findings.
- **Call discipline** — build trees with `create_node {children}`, one `batch`
  for the palette and each component set, reads with `get_node` and a field
  list, and pin `document:<id>` on every call.
- **Gate** — screenshot, bounds check, audit by id, one `design.fix`, assert
  (a throw is a result), dark mode, then the report.

`references/commands.md` holds every command shape, so a build needs no
catalogue reads. `references/verification.md` holds the bounds walker and the
report template.

## Repository layout

```
skills/hyperboreas/SKILL.md          the skill (Agent Skills format)
skills/hyperboreas/references/       tokens · components · page-assembly · verification · commands
agents/ophelia.md                    the builder agent (OpenCode + Claude Code plugin)
.claude-plugin/                      Claude Code marketplace + plugin manifests
plugin.json                          root plugin manifest for other plugin hosts
bin/install.js                       OpenCode installer
```

## Verify an OpenCode install

```bash
node bin/install.js --verify
```

Prints `OK`/`DIFFERS`/`MISSING` per file with a short hash, and exits `1` if
anything is out of sync. This is the check that proves an install is not stale.

## License

Apache 2.0. See `LICENSE`.