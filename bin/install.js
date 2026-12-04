#!/usr/bin/env node
/**
 * hyperboreas installer — copies the skill and the builder agent into an
 * OpenCode config directory.
 *
 *   node bin/install.js                 install (refuses to overwrite)
 *   node bin/install.js --force         install, replacing existing files
 *   node bin/install.js --verify        compare installed files by hash
 *   node bin/install.js --uninstall     remove what this package installed
 *   node bin/install.js --dry-run       print the plan, touch nothing
 *   node bin/install.js --dest <dir>    install somewhere else (for testing)
 *
 * Exit codes: 0 = done, 2 = conflict (dest exists, no --force), 1 = error.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PKG_ROOT = path.resolve(__dirname, "..");

/** Files this package owns, relative to PKG_ROOT → relative to the config dir. */
const PAYLOAD = [
  ["skills/hyperboreas/SKILL.md", "skills/hyperboreas/SKILL.md"],
  ["skills/hyperboreas/references/commands.md", "skills/hyperboreas/references/commands.md"],
  ["skills/hyperboreas/references/components.md", "skills/hyperboreas/references/components.md"],
  ["skills/hyperboreas/references/page-assembly.md", "skills/hyperboreas/references/page-assembly.md"],
  ["skills/hyperboreas/references/tokens.md", "skills/hyperboreas/references/tokens.md"],
  ["skills/hyperboreas/references/verification.md", "skills/hyperboreas/references/verification.md"],
  ["agents/ophelia.md", "agents/ophelia.md"],
];

function parseArgs(argv) {
  const out = { dest: null, force: false, verify: false, uninstall: false, dry: false, help: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force" || a === "-f") out.force = true;
    else if (a === "--verify") out.verify = true;
    else if (a === "--uninstall") out.uninstall = true;
    else if (a === "--dry-run") out.dry = true;
    else if (a === "--help" || a === "-h") out.help = true;
    else if (a === "--dest") out.dest = argv[++i];
    else if (a.startsWith("--dest=")) out.dest = a.slice(7);
    else if (!a.startsWith("-")) out.dest = a; // bare path = destination
    else { console.error(`unknown flag: ${a}`); process.exit(1); }
  }
  return out;
}

const HELP = `usage: install [--force|--verify|--uninstall|--dry-run] [--dest <dir>]

Installs the hyperboreas skill and the ophelia agent into an OpenCode config
directory (default: the detected one, or $OPENCODE_CONFIG_DIR).`;

function defaultDest() {
  if (process.env.OPENCODE_CONFIG_DIR) return path.resolve(process.env.OPENCODE_CONFIG_DIR);
  const home = process.env.HOME || process.env.USERPROFILE || require("os").homedir();
  if (process.env.XDG_CONFIG_HOME) return path.join(process.env.XDG_CONFIG_HOME, "opencode");
  // Windows keeps .config under the profile too, same as the Unix layout
  return path.join(home, ".config", "opencode");
}

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function short(h) { return h.slice(0, 12); }

function copyOne(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function exists(p) { try { fs.statSync(p); return true; } catch { return false; } }

function plan(dest) {
  return PAYLOAD.map(([from, to]) => ({
    from: path.join(PKG_ROOT, from),
    to: path.join(dest, to),
  }));
}

function doInstall(dest, opts) {
  const rows = plan(dest);
  const conflicts = rows.filter(r => exists(r.to));
  if (conflicts.length && !opts.force) {
    console.error(`${conflicts.length} destination file(s) already exist:`);
    conflicts.forEach(c => console.error(`  ${c.to}`));
    console.error("\nre-run with --force to replace them (a .bak copy is kept), or --verify to compare.");
    process.exit(2);
  }
  let changed = 0;
  for (const r of rows) {
    if (!exists(r.from)) { console.error(`missing in package: ${r.from}`); process.exit(1); }
    if (opts.dry) {
      const src = path.relative(process.cwd(), r.from);
      const dst = path.relative(process.cwd(), r.to);
      console.log(`  would copy ${src}\n           -> ${dst}`);
      continue;
    }
    if (exists(r.to)) {
      const backup = r.to + ".bak";
      fs.copyFileSync(r.to, backup);
      console.log(`  backed up ${path.basename(backup)}`);
    }
    copyOne(r.from, r.to);
    changed++;
  }
  console.log(opts.dry ? "\ndry run — nothing written" :
    `\ninstalled ${changed} file(s) into ${dest}`);
  console.log(opts.dry ? "" : "reload skills/agents (OpenCode picks them up live; a new agent may need /reload)");
}

function doVerify(dest) {
  let bad = 0;
  for (const r of plan(dest)) {
    if (!exists(r.to)) { console.log(`  MISSING  ${path.relative(dest, r.to)}`); bad++; continue; }
    const a = sha256(r.from), b = sha256(r.to);
    console.log(`  ${a === b ? "OK      " : "DIFFERS "} ${path.relative(dest, r.to)}  ${short(a)}`);
    if (a !== b) bad++;
  }
  console.log(bad ? `\n${bad} file(s) missing or different` : "\nevery installed file matches this package");
  process.exit(bad ? 1 : 0);
}

function doUninstall(dest) {
  let removed = 0;
  for (const r of plan(dest)) {
    if (exists(r.to)) { fs.rmSync(r.to, { force: true }); console.log(`  removed ${path.relative(dest, r.to)}`); removed++; }
  }
  for (const d of ["skills/hyperboreas/references", "skills/hyperboreas"]) {
    const p = path.join(dest, d);
    try { if (fs.readdirSync(p).length === 0) fs.rmdirSync(p); console.log(`  removed empty ${d}/`); } catch {}
  }
  console.log(removed ? `\nuninstalled ${removed} file(s)` : "\nnothing to uninstall");
}

function main() {
  const opts = parseArgs(process.argv);
  if (opts.help) { console.log(HELP); return; }
  const dest = opts.dest ? path.resolve(opts.dest) : defaultDest();
  const label = opts.dest ? dest : `${dest} (detected)`;
  console.log(`hyperboreas installer — destination: ${label}\n`);
  if (opts.verify) return doVerify(dest);
  if (opts.uninstall) return doUninstall(dest);
  doInstall(dest, opts);
}

main();