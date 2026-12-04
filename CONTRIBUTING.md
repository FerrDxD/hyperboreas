# Contributing to hyperboreas

Thanks for helping. This is a small repo with a few coupled surfaces: the
portable skill, the Ophelia agent, the OpenCode installer, and install manifests
for other hosts. A change in one usually needs a matching change in another.

## Before you start

- Node.js ≥ 16 for `bin/install.js`; Node.js ≥ 22.20 for `npx skills`.
- No dependencies, no build step, no network access at runtime.
- Work from a clone; keep `main` as the default branch.
- **Commit identity:** let the global git config apply
  (`FerrDxD <kaptengaming67@gmail.com>`). Do not set a repo-local `user.name` /
  `user.email` — commits made with an unlinked email are not attributed to the
  GitHub account and disappear from the contributors list.

## Where things live

| Path | Change it when |
|---|---|
| `skills/hyperboreas/SKILL.md` | The workflow, hard rules, call discipline, verification gate. Source of truth. |
| `skills/hyperboreas/references/` | Command shapes, component recipes, tokens, page assembly, verification details. |
| `agents/ophelia.md` | The OpenCode builder agent profile. |
| `bin/install.js` | OpenCode installer behavior or its `PAYLOAD` file list. |
| `.claude-plugin/` | Claude Code marketplace + plugin manifests. |
| `.codex-plugin/`, `.agents/plugins/` | Codex plugin + marketplace manifests. |
| `plugin.json` | Root plugin manifest for other plugin hosts. |
| `package.json` | npm metadata, `files`, version. |
| `README.md` | User-facing install instructions. |

## Skill authoring rules

- `SKILL.md` must keep valid YAML frontmatter. `name` matches the folder name;
  `description` is 1–1024 characters and says **what** the skill does **and**
  **when** to use it.
- If `description` contains `: `, use a folded scalar (`>-`) or quotes. An
  unquoted `description: ... messy: overlapping ...` is a YAML parse error and
  `npx skills add` skips the skill entirely — this has happened before.
- Keep the skill host-neutral. Host-specific packaging belongs in the
  manifests or installer, not in `SKILL.md`.
- Keep `SKILL.md` under ~500 lines. Move detail into `references/`, referenced
  by relative path from the skill root, one level deep.
- Follow the existing style: imperative steps, explicit inputs/outputs, hard
  rules and rationalizations, and an evidence-based verification section.
- When adding or removing a file under `skills/hyperboreas/`, update all three:
  `PAYLOAD` in `bin/install.js`, `files` in `package.json`, and the repository
  layout block in `README.md`.

## Versioning

When skill content or install behavior changes, bump the version in lockstep:

- `package.json` → `version`
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`
- `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`
- `plugin.json`
- `skills/hyperboreas/SKILL.md` → `metadata.version`

## Checks before opening a PR

```bash
npm test                                   # installer dry-run
node bin/install.js --verify --dest <temp> # installed files match the package
npx skills add . --list                    # skill is discoverable by the skills CLI
npm pack --dry-run                         # manifests + skill are in the package
git diff --check                           # no whitespace errors
```

Also parse every JSON manifest, keep `SKILL.md` frontmatter valid, and make
sure no generated files or secrets are added (`node_modules/`, `.smoke/`,
`*.bak`, `skills-lock.json`, `.env`).

## Commits and PRs

- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`,
  `test:`. One logical change per commit.
- Do not rewrite or force-push `main` without explicit approval.
- In the PR description, name the install surface affected (universal skills
  CLI, Codex, Gemini CLI, Claude Code, OpenCode) and the checks you ran.

## License

By contributing you agree that your changes are licensed under Apache 2.0. See
`LICENSE`.
