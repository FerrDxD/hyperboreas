# hyperboreas

Atomic-design **build system** for FigCraft: foundation
tokens → components → page, with light/dark themes, real components, and a
verification gate that runs before the work may be called done.

One `SKILL.md` plus its references. It installs into Claude Code, OpenCode,
Cursor, **Codex**, **Gemini CLI**, and 70+ other agents through the open
[skills CLI](https://github.com/vercel-labs/skills), or as a native plugin
where the tool supports one.

<div align="center">
  <img src="assets/hyperboreas-banner.png" width="100%" alt="Hyperboreas — Atomic Design System for AI Agents" />
</div>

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
npx skills add FerrDxD/hyperboreas -a codex         # Codex       → .agents/skills/
npx skills add FerrDxD/hyperboreas -a gemini-cli    # Gemini CLI  → .agents/skills/ (alias of .gemini/skills/)
npx skills add FerrDxD/hyperboreas -a opencode      # OpenCode    → .agents/skills/
npx skills add FerrDxD/hyperboreas -a claude-code   # Claude Code → .claude/skills/
npx skills add FerrDxD/hyperboreas -a cursor        # Cursor      → .agents/skills/
```

The CLI copies the whole skill folder, so `references/` travels with `SKILL.md`.
It installs the **skill**; agent profiles such as Ophelia are separate (see
below).

> **Heads up:** `npx skills add` installs the skill only. The `agents/ophelia.md`
> builder profile travels with the OpenCode bundled installer (`npx .`) and the
> Claude Code plugin route (`/plugin install hyperboreas@hyperboreas`) - on Codex,
> Gemini CLI, and Cursor you get the skill without Ophelia.

### Ophelia alone

If someone only wants the builder agent and not the skill, one command:

```bash
npx . --agent-only          # or: node bin/install.js --agent-only
```

It installs `agents/ophelia.md` only, into the same OpenCode config directory,
with the same rules: it refuses to overwrite (exit `2`, then `--force` with a
`.bak`), and `--verify` / `--uninstall` work on that scope too.

## Codex

Two routes; both end up with a `hyperboreas` skill Codex can invoke explicitly
(`$hyperboreas` / `/skills`) or implicitly.

**1. Skills CLI:**

```bash
npx skills add FerrDxD/hyperboreas -a codex
```

Copies `skills/hyperboreas/` into `.agents/skills/` (repo) or `~/.agents/skills/`
(global with `-g`). Codex also scans `.agents/skills` up to the repo root. Codex
detects changes automatically; restart if it does not appear. You can also use
Codex's built-in `$skill-installer`, pointing it at this repo.

**2. Native Codex plugin:**

The repo ships Codex plugin manifests matching the Codex plugin format:

- `.codex-plugin/plugin.json`
- `.agents/plugins/marketplace.json`

Codex consumes `skills/` directly. Add the repo as a Codex plugin from your
universal plugin directory / local source per Codex docs.

**FigCraft MCP:** the skill drives FigCraft tools, so register the `figcraft`
MCP server in Codex (`~/.codex/config.toml`) — see Requirements.

## Gemini CLI

Gemini CLI follows the same open Agent Skills standard. Two routes:

**1. Skills CLI:**

```bash
npx skills add FerrDxD/hyperboreas -a gemini-cli
```

**2. Gemini-native:**

```bash
gemini skills install https://github.com/FerrDxD/hyperboreas.git --path skills/hyperboreas --consent
gemini skills list            # or /skills list inside a session; /skills reload to rescan
```

Discovery: workspace `.gemini/skills/` or `.agents/skills/`, user
`~/.gemini/skills/` or `~/.agents/skills/` (`.agents/skills` wins on ties);
`.agents/skills` alias is shared across tools. When Gemini's description matches
your task it calls `activate_skill` (with a consent prompt) and injects
`SKILL.md` + the `references/`.

**FigCraft MCP:** register the `figcraft` MCP server (`127.0.0.1:7979`) in
Gemini CLI settings (or a Gemini extension `mcpServers`) — see Requirements.

## Claude Code — native plugin

```text
/plugin marketplace add FerrDxD/hyperboreas
/plugin install hyperboreas@hyperboreas
```

The plugin ships the `hyperboreas` skill and the `ophelia` builder agent. (You
can also `npx skills add FerrDxD/hyperboreas -a claude-code`.)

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
a newly added agent may need `/reload` before it appears in the agent list. Or
`npx skills add FerrDxD/hyperboreas -a opencode`.

## Manual install

Copy `skills/hyperboreas/` into the skills directory your agent reads:

| Agent | Global location |
|---|---|
| Claude Code | `~/.claude/skills/hyperboreas/` |
| OpenCode | `~/.config/opencode/skills/hyperboreas/` |
| **Codex** | `~/.agents/skills/hyperboreas/` (or repo `.agents/skills/`) |
| **Gemini CLI** | `~/.gemini/skills/hyperboreas/` or `~/.agents/skills/hyperboreas/` (or workspace `.gemini/skills/`, `.agents/skills/`) |

For any other agent, prefer `npx skills add` — it knows the right path.

## Requirements

- **FigCraft** desktop app running with its MCP server attached (default
  `http://127.0.0.1:7979`). The skill drives FigCraft tools; without them it has
  nothing to build with. The skill itself installs without FigCraft, but builds
  need it. Register the `figcraft` MCP server in your agent (OpenCode/Codex/
  Gemini/Claude Code MCP config).
- Node ≥ 22.20 for `npx skills`; Node ≥ 16 for the bundled installer; `git` for
  native `gemini skills install` / plugin sources.
- The installer has no dependencies, no network access, and no postinstall
  script. The standards-compliant skill needs no agent-specific fields.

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

[![Architecture diagram of ferrdxd/hyperboreas](https://gitdiagram.com/ferrdxd/hyperboreas/diagram.png)](https://gitdiagram.com/ferrdxd/hyperboreas?utm_source=readme&utm_medium=picture)

```
skills/hyperboreas/SKILL.md          the skill (Agent Skills format)
skills/hyperboreas/references/       tokens · components · page-assembly · verification · commands
agents/ophelia.md                    the builder agent (OpenCode + Claude Code plugin)
bin/install.js                       OpenCode installer (no dependencies)
plugin.json                          root plugin manifest for other plugin hosts
.claude-plugin/marketplace.json      Claude Code marketplace manifest
.claude-plugin/plugin.json           Claude Code plugin manifest
.codex-plugin/plugin.json            Codex plugin manifest
.agents/plugins/marketplace.json     Codex marketplace registration
package.json                         npm metadata: version, keywords, packed files
README.md                            install guides for every agent (this file)
assets/hyperboreas-banner.png        README banner (tokens → components → pages)
CONTRIBUTING.md                      setup, skill authoring rules, versioning, PR checks
LICENSE                              Apache-2.0
.gitignore                           build artefacts, editor/OS files
.gitattributes                       line endings (LF) + binary rules
```

## Verify an OpenCode install

```bash
node bin/install.js --verify
```

Prints `OK`/`DIFFERS`/`MISSING` per file with a short hash, and exits `1` if
anything is out of sync. This is the check that proves an install is not stale.

## License

Apache 2.0. See `LICENSE`.