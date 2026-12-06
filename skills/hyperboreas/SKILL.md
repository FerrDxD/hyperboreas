---
name: hyperboreas
description: >-
  Use when building, rebuilding, or auditing a UI in FigCraft from a brief,
  reference image, instruction, or HTML — pages, screens, design systems, or
  components. Also use when FigCraft output comes back messy: overlapping text,
  absolutely positioned layers, duplicated buttons, missing dark/light tokens, or
  a layout that breaks when copy changes.
license: Apache-2.0
compatibility: Requires the FigCraft desktop app with its MCP server (127.0.0.1:7979 by default) and an agent that can call FigCraft tools.
metadata:
  author: Maulana Ferdi
  version: "1.0.0"
---

# Hyperboreas

Atomic-design build system for FigCraft: foundation tokens → components → page, with light/dark themes, real components, and a verification gate that runs before you claim the work is done.

## Core principle

**The renderer owns geometry. You own structure.**

Never place a sibling after text by manual `y`. Put both in an auto-layout frame and let the engine compute the height. An LLM cannot measure wrapped text; the renderer can.

## Call discipline

Speed comes from the shape of a call, not from typing faster. One rule comes first, because a measured run lost 45 calls to it: **pin the document on every call.** `document: <id>` on every `create_node`, `batch`, `run_command`, `get_node`, `screenshot`, `save_file`. Unpinned calls act on the front tab, and the front tab flips when another file comes to the front — when it flipped, a page tree was built inside an off-limits document, its own document was lost, and the budget paid for the repair. Save after the foundation batch and again after the page tree (`save_file {path:...}`); an unsaved document that gets closed is gone.

Four primitives carry the rest of a build:

| Primitive | It replaces | Shape |
|---|---|---|
| `create_node {children}` | One call per layer | Children take the same keys minus `parent`, nested to any depth; the result mirrors the tree, so a later step reads `children/1/id`. The engine command behind the tool is `node.create`; `batch` runs it too. |
| `batch {commands}` | One call per property | One undo step, and it runs **every** engine command — `node.create`, `instance.create`, `component.*`, `variable.*`, `page.*`, and the reads — not just `node.set`. Name a step `as:"card"`, then use `{"$ref":"card"}` or `{"$step":n}` in a later step; add `field:"ids/0"` or `field:"children/1/id"` for a part of the result. |
| `variable.create {values:{Light,Dark}}` | One call per mode | The whole palette — every token's two values, its `codeSyntax`, and `page.setBackground` — is one batch, one undo step. |
| `component.createSet {ids}` | `createMultiple` + `combineVariants` | Each layer becomes a component wrapped in a set, variants `Property 1=<layer name>`; rename the property with `component.editProperty`. |

Reads get the same discipline:

- **Ask for fields.** `get_node {id, depth:2, fields:["absoluteBounds","layout"]}`. Three to five fields, never the default everything.
- **`inspect_document` is the expensive read.** Unfiltered it returned 9–27 KB in measured runs; `inspect_document {depth:2, fields:["name","type","absoluteBounds"]}` returns the same inventory at ~2 KB. Twice per build: after the inventory, and before the report. Every other read is `get_node`.
- **Zero `list_commands`.** `references/commands.md` is the catalogue: every command shape this skill uses, with the tool-vs-command split (`node.get` vs `get_node`, `node.set` vs `set_properties`) and the keys that are not fields. An unfiltered call is 132 KB, and a measured run spent 14 filtered calls on shapes that belong in a reference.
- **Audit by id.** `design.audit {ids:[<screenFrameId>]}`. Editing a master on `_components` makes that page current, so `scope:"page"` grades the masters and misses the screen.
- **Batch reads too.** `batch` runs read commands; `component.list` + `variable.list` + `page.list` is one call.

Record the call count in the report. A four-section screen with four atoms is **30–45 calls** when everything is batched; a measured run came in at 96, of which roughly 45 were incident handling and 14 were catalogue reads that `references/commands.md` now removes. Incident calls do not count against the budget, but they are reported separately, named, and with the cause — hiding an incident inside the total is how the next run repeats it.

The lean floor, for calibration: 1 read batch, 1 foundation batch, 1 pre-flight audit, 2 Button, 2 Badge, 2 Input, 1 Divider, 1 page tree, 1 instance batch, 1 resize, 8 per-section verifications, 11 gate calls, 1 final read ≈ **33**. Each extra section adds ~6, each extra component set ~5.

## Hard rules

These five are the contract. They are not style preferences.

> "Semua konten di dalam satu auto-layout vertical frame. Jangan pakai x/y absolut untuk children. Pakai gap dan padding."

> "Setelah bikin tiap section: screenshot + get_node, cek tidak ada bounds yang overlap, baru lanjut."

> "Tombol: satu component Button dengan varian primary/secondary, lebar fill dalam row auto-layout, teks pakai auto-layout center."

> "Badge: teks di dalam frame auto-layout, padding 24, bukan dua layer terpisah."

> "Akhiri dengan design.audit dan perbaiki semua temuan sebelum bilang selesai."

Read literally, rule 5 means every finding. In practice a build is finished at **0 high and 0 medium**, with each surviving low either fixed or named with its reason and its rule id in the report. A run that reports a passing score while hiding a low it did not look at has broken rule 5.

Two clarifications that keep the rules from contradicting the recipes:

- **Button `fill` is literal.** Both actions fill the row and end at the same edge (widths within 2px — a 1px inside border can shift the split). Hierarchy comes from `Variant`, not from width. Do not switch one button to `hug`.
- **Badge `padding 24` is the `Stamp` size** (age-rating block). Rule 4's "padding 24" names that variant; inline chips use the spacing scale (`[8,12]`) and are the same component set with the other size. Both are one auto-layout frame; the label is never a sibling.

- **`x`/`y` at the page level is not `x`/`y` inside auto-layout.** The "no manual position" rule governs the children of an auto-layout frame. A page's top-level sibling frames carry explicit positions, and two of them must never sit at the same point: a responsive set (A1-A4) goes side by side with a gap; equal-width boards go vertically. Frames left stacked at (0,0) are a defect the per-frame bounds walk cannot see - run it at the page root too when a page holds more than one frame.
- **`_components` is a page, and its masters are the siblings.** A library left with every set at the same point is the same defect wearing a different name - and it is the one an agent produces most reliably, because masters are built one call at a time and nothing ever asks where they land. Lay the library out as a grid: two columns, consistent row gaps, the column gap derived from the widest set, and a row y that follows the tallest set in the row above.
- **Two identical instances at one point are a duplicate, not a layout problem.** Same master, same size, same box: removing one is the repair. Separating them invents a position that was never designed.

Two rules that follow from them:

- Every repeated UI element (button, badge, input, card header) is an **instance of a component**, never a copy of raw layers.
- Every color on the page is bound to an `HB/Color` variable with `Light` and `Dark` modes. Raw hex on a page layer is a defect, not a shortcut.

If the brief conflicts with a rule, split it: explicit instruction wins for **names, copy, and content**; the rules win for **geometry, tokens, and verification**. If a brief asks for absolute positioning, follow the structure rule and record the exception.

## Build order

Do not start drawing until step 0 is written down. Do not skip to step 5.

### 0. Inventory (before touching the canvas)

Classify the input and extract, in text:

- **Instruction** → screens, sections, components, copy, states.
- **Reference image** → hierarchy and proportions, not pixel coordinates.
- **HTML** → map tags to components and CSS values to tokens (see `references/page-assembly.md`).

Write a short inventory: screen name, section list, component list, copy, color roles. This is the spec you build against.

**Done when:** the inventory exists and names every section and component you will create.

### 1. Foundation

First read inventory once, in one `batch`: `component.list`, `variable.list`, and page summary. If `Button`, `Badge`, or `HB/Color` already exists, reuse it — do not create duplicates.

Then configure the audit and create both pages. Create the token collection and all tokens in **one `batch`**: one `variable.create` per token with `values:{Light,Dark}` and `description`, then `variable.update` for `codeSyntax`. No `variable.addMode` / `variable.set` round-trip per token. Bind the page background in this batch when its page id exists. Create styles from specimen text nodes in the same `create_node {children}` tree as the component masters.

```text
batch [
  {command:"design.configure", params:{preset:"strict", grid:4, radii:[0,4,8,12,16,24,999], brand:["#92400E"]}},
  {command:"page.add", as:"components", params:{name:"_components"}},
  {command:"page.add", as:"screen", params:{name:"01 — <screen>"}},
  {command:"variable.createCollection", as:"colors", params:{name:"HB/Color", modes:["Light","Dark"]}},
  {command:"variable.create", as:"canvas", params:{collection:{"$ref":"colors"}, name:"color/bg/canvas", type:"color", values:{Light:"#F7F3EA", Dark:"#0B0C0E"}, description:"bg-canvas · #F7F3EA / #0B0C0E"}},
  {command:"variable.update", params:{variable:{"$ref":"canvas"}, codeSyntax:{WEB:"var(--hb-bg-canvas)"}}},
  {command:"page.setBackground", params:{id:{"$ref":"screen"}, color:{"$var":{"$ref":"canvas"}}}}
]
```

`$ref` chains a result into a later step: the id of `colors` feeds `collection`, the id of `canvas` feeds `variable` and `$var`. A reference to a step that failed fails the step that uses it.

A new file opens with one page. Two clean ways to end up with exactly two pages, and never a stray `Page 1`:

- **Add**: the batch above adds `01 — <screen>` and `_components`; the stray first page goes with `page.delete {id:<pageId>}` (its id from the first `page.list`).
- **Rename**: `page.rename {id:<pageId>, name:"01 — <screen>"}` on the opening page, then add only `_components`.

Full palette, naming model, and exact commands: `references/tokens.md`.

**Pre-flight:** build one Button and one Badge with the actual component recipe, then `design.audit {ids:[<sampleId>], preset:"strict"}`. If the recipes produce spacing/type findings, fix their values before mass-producing. Do not discover drift on the finished page.

**Done when:** `variable.list` shows `HB/Color` with both modes, every token has a utility-class mapping and `codeSyntax.WEB`, and the sample atoms audit clean.

### 2. Atoms → components

Build each atom on `_components` as an auto-layout frame, then make it a real component:

- Button (Variant: Primary, Secondary, Ghost, Danger)
- Badge (Tone: Neutral, Accent, Danger, Success)
- Input (State: Default, Focus, Error, Disabled)
- Divider

Name the variant frames `Primary`, `Secondary`, … (the value alone) and call `component.createSet {ids:[...]}` **once** — it turns each layer into a component and wraps them in a set, variants named `Property 1=<layer name>`. Then one `batch`: `component.editProperty {id:set, name:"Property 1", newName:"Variant"}`, `node.set {ids:[set], name, stroke:"none", cornerRadius:0}`, arrange (`layout:"horizontal"`, `gap:20`, `padding:20`), and expose copy through text properties. It leaves the same three artifacts as `combineVariants` — the name `Component 1`, a `#9747FF` stroke, `cornerRadius 5` — so the cleanup is not optional. Recipes: `references/components.md`.

**Done when:** `component.list` shows the atoms, every variant is named `Property=Value`, no set is still called `Component 1`, no set still carries the purple stroke or radius 5, and the variants inside each set are laid out (not stacked at 0,0).

### 3. Molecules

Field (label + input + help), ListItem, ButtonRow, CardHeader. Make them components when they appear twice or more; otherwise a named auto-layout frame is fine.

**Done when:** no cluster of raw duplicate layers remains.

### 4. Organisms

ContentCard, Modal/Sheet, AppBar, Form. Compose them from atom **instances** only — an organism that contains a hand-built button is unfinished.

**Done when:** each organism's interactive parts are instances.

### 5. Page

Assemble one root vertical auto-layout frame, sections as fill-width vertical frames, a readable content max-width, and spacing from the scale. Skeleton and section patterns: `references/page-assembly.md`.

**The root's height is its content.** Keep `sizingV:"hug"` and call `object.resizeToFit {ids:[<rootId>]}` after the last child is placed. A fixed-height root clips whatever exceeds it — measured: 1338px of content in a 1080px frame puts the primary action off-screen.

**Done when:** children of auto-layout frames carry no manual `x`/`y`; every top-level sibling frame on the page has an explicit position and no two share the same one (never two at (0,0)); the root hugs its content; every frame height hugs its content; and every frame has an explicit fill.

### 6. Verify

Run the gate below. A page that has not passed it is not done.

Verify each section as you finish it — `screenshot {ids:[<sectionId>], maxSize:800}` plus `get_node {id:<sectionId>, depth:2, fields:["absoluteBounds","layout"]}` for its own overlap, or the page read below once it is attached to the root — then the page once at the end. The hard rule is per section; the read behind it is cheap.

## Verification gate

Run all of it. Partial verification is not verification.

1. **Screenshot** the page (`screenshot {ids:[<screenFrameId>], maxSize:1600}`). Look at the image. If text overlaps, clips, sits at the top of a button, or buttons in a row differ in height, fix and repeat. Verify each section once as it is built (`maxSize:800`); page screenshot after the last change. Re-screenshot after `design.fix` — it can make a border vanish.
2. **Bounds check** with `get_node` targeted to the screen subtree: `get_node {id:<screenFrameId>, depth:5, fields:["name","type","absoluteBounds","layout","sizing"]}`. Five fields, never more — the parity checks need `name` and `type` to report and to decide. Then: no child overlap, no clipping, action rows (all instances) share a height within 1px, and `fill` rows split within 2px. A row mixing a 120px Stamp badge with text is exempt. `layout` is an object (`{mode:"horizontal"}`), not a string — see `references/verification.md`.
3. **Audit** the screen by id: `design.audit {ids:[<screenFrameId>], preset:"strict"}`. Never `scope:"page"` after editing masters — that page becomes current. `design.fix {ids:[<screenFrameId>], preset:"strict"}` once, then re-audit the same ids. Screenshot again after the fix.
4. **Gate** that same subtree: `design.assert {ids:[<screenFrameId>], preset:"strict", failOn:"medium", minScore:80}`. A throw is the signal; catch it.
5. **Dark mode**: set the mode on the screen page, screenshot, audit with `modes:{"HB/Color":"Dark"}` and `ids:[<screenFrameId>]`, check contrast, switch back to `Light`.
6. **Report** the evidence with the template in `references/verification.md` — screenshot seen, bounds numbers, audit score and counts, assert result, call count, and exceptions.

Details, pass criteria, and the final report template: `references/verification.md`.

## FigCraft gotchas

These cost a full rebuild if you learn them late.

1. **Frames are born white.** Set `fill:"none"` or a token on every frame, including sections and component sets. Otherwise dark mode gets white slabs and the audit gets raw-color findings. Text is born `#000000` too — bind its `fill` at creation.
2. **`component.createSet` is the one-call component.** `{ids:[<frames>]}` makes each layer a component and wraps them in a set, variants `Property 1=<layer name>`. `component.createMultiple` + `component.combineVariants` is the two-call path and takes components, not frames. Both leave three artifacts: the set named `Component 1`, a `#9747FF` stroke, `cornerRadius 5`. Rename, strip, reset in the same batch; rename the property with `component.editProperty {name:"Property 1", newName:"Variant"}`.
3. **Instances inherit the main's name.** Rename each one (`Button/Primary`, `Badge/17+`) or the layer tree becomes unreadable.
4. **`textAutoResize:"height"` does not make the width hug.** Add `sizingH:"hug"` to text inside components, or the label wraps mid-word.
5. **`textAlignVertical` does not reliably center.** Center with auto-layout `mainAlign`/`crossAlign`.
6. **The front document is not yours.** Without `document:<id>` on a call, the call acts on whichever tab is in front. One measured run built a page tree inside the wrong document. Pin it, save early, and when `doc.list` shows an unexpected tab, stop and reconcile before drawing another layer.
7. **`inspect_document` returns `layout` as an object.** `node.layout.mode` is the string you compare.
7. **Borders change height.** `strokeAlign:"inside"` on bordered variants, or the button is 2px taller than its borderless sibling.
8. **`design.fix` can make a border invisible.** It lowers a stroke's paint opacity to about 8% on a raw stroke; **re-binding the token does not clear that override** (measured: still 0.08 after re-bind). The clear route is verified: `node.set {ids:[<id>], stroke:"none"}`, then `variable.bind {ids:[<id>], field:"stroke", variable:<token>}`, then read the paint back with `get_node`. Re-screenshot every bordered surface afterwards.
9. **`node.set` and `set_properties` take different shapes.** The command is flat: `node.set {ids, name, layout, ...}`. The tool wraps the keys: `set_properties {ids, props:{name, layout, ...}}`. Calling the tool with flat keys fails with `missing field \`props\``.
10. **`node.get` is not `get_node`.** The command takes `{id, fields?, outline?}` — `ids` and `depth` are rejected. The tool `get_node` adds `depth`, `maxBytes`, `offset`. `sizingH`/`sizingV` are not field names; they live under `sizing`. An unknown field is an error.
11. **`variable.create` has no `codeSyntax`; `variable.update` has no value.** Create with `values:{Light,Dark}`, set the CSS name with `variable.update {codeSyntax:{WEB:...}}`, and change an existing value with `variable.set`. One `batch` does create + update for every token.
12. **`crossAlign` has no `stretch`.** It takes `min`, `center`, `max`, `baseline`. Make a child stretch with `sizingH:"fill"`.
13. **`sizingV:"hug"` is a no-op after a nested master's content changes.** Measure the content and `object.resizeToFit {ids:[root]}`, or set an explicit height, then screenshot to confirm nothing clips.
14. **Editing a master on `_components` makes that page current.** `design.audit {scope:"page"}` then grades the masters and misses the screen: always pass `ids:[<screenFrameId>]`.
15. **`design.assert` signals failure by throwing.** A thrown `design review failed: score …, N finding(s) at high or above` is the result; catch it and report the message. Do not treat a thrown gate as a broken tool.
16. **`object.moveToPage {ids, page}` takes a page id, not a name.** A name is rejected. A master set belongs on `_components`, never parented to the screen frame.
17. **`layout.add` on a rectangle silently wraps it** in a padded frame; `node.set {layout:"vertical"}` on a rectangle fails with `auto layout needs a frame`. They are different calls with different outcomes. If you need a frame, create it.
18. **`strokes` is an array of colour strings, not paint objects.** `strokes:[{"type":"solid","color":"#9747FF"}]` and `strokes:[{"$var":…}]` are rejected. `stroke` (singular) takes the colour or `{$var: name or id}`. There is no key that writes a paint's opacity — clear and re-bind instead (see gotcha 8).
19. **`component.combineVariants` does not split a variant name.** `A=B` variant names cannot express two dimensions. Badge sizes × tones become one `Variant` property with eight options, from eight frames named by value (`Stamp Neutral`, `Inline Danger`).
20. **`object.resizeToFit` can override `sizingH`.** It grew a root to hug and shrank its width from 1440 to 1280 in a measured run. Re-measure after it and restore the brief's width.
21. **The delete command is `edit.delete {ids?}`, not `node.delete`.** A name that reads naturally can still not exist — `references/commands.md` lists the shapes that do.
22. **`$var` by variable name can be rejected as "no such variable" even when the variable exists.** Two measured rejections in one run, on names that were created minutes earlier and worked later. Read `variable.list` once (10 KB) and use the id form (`VariableID:n`) for the rest of the build; the collection id (`VariableCollectionId:n`) and page ids come from the same reads.
23. **A creation result carries ids, not names.** `create_node {children}` returns `{id, children:[{id, children?}]}` — so `$ref` and `field:"children/1/id"` are how a later step finds a layer, and roles are mapped by creation order, never by looking up a name.

## Definition of done

All must be true. Do not report "done" with an unchecked box.

- [ ] Component masters on `_components`; screens on numbered pages. No duplicate `Button`/`Badge` set and no second `HB/Color` collection.
- [ ] Component sets are arranged (variants not stacked at 0,0), renamed, and carry no `#9747FF` stroke or 5px radius.
- [ ] One root vertical auto-layout frame per screen; padding and gap set; the root hugs its content and nothing is clipped.
- [ ] Zero manual `x`/`y` on children of auto-layout frames — with the one recorded exception: a `Stamp` badge instance deliberately overlaid on a card edge. Name it in the report.
- [ ] Button, Badge, Input exist as components; pages use instances.
- [ ] Buttons in a row are all `fill`, share a height (±1px), and split the row within 2px.
- [ ] `HB/Color` has `Light` and `Dark`; every page color and every text fill is bound.
- [ ] Every token has a utility class, hex pair (light/dark), and `codeSyntax.WEB` in the report.
- [ ] Every frame has an explicit fill (no default white).
- [ ] At most five font sizes on the page — unless the brief names more. Explicit instruction wins for content; then the medium `type.sizes` survivor is named in the report and the gate runs `failOn:"high"` with that reason.
- [ ] Screenshot inspected per section and after the last change.
- [ ] Bounds check passed (no overlap, no clipped text, no height spread).
- [ ] `design.audit {ids:[screenFrame]}` has 0 high and 0 medium findings, or each survivor is named with a reason.
- [ ] `design.assert {ids:[screenFrame]}` passed (no throw).
- [ ] Call count reported and inside the budget; incidents named separately with their cause; `inspect_document` used at most twice; zero catalogue reads (`references/commands.md` holds the shapes).
- [ ] Layer names are roles/utility classes (`bg-surface`, `Button/Primary`), not `Rectangle 12`.

## Failure modes this skill prevents

These are observed FigCraft outputs, not hypotheticals.

| Failure | Cause | Rule that prevents it |
|---|---|---|
| Text from two paragraphs overlaps by ~20px | Sibling placed at a guessed `y`; wrapped text grew to 2 lines | Auto-layout, no manual `y` |
| "17+" sits at the top of the red badge | Text and rectangle are siblings; `textAlignVertical` did not center it | Badge is one auto-layout frame with centered text |
| Button label wraps mid-word ("Butt / on") | Text layer born fixed-width inside the button | `sizingH:"hug"` on the label |
| Two buttons differ by 2px in height | One has an outside border | `strokeAlign:"inside"` |
| Two buttons split the row unevenly (more than 2px) | One `hug`, one `fill`, or an outside border | Both `fill`, `strokeAlign:"inside"` |
| `combineVariants` refuses the frames | Frames were never turned into components | `component.createSet {ids:[frames]}` — it converts them itself |
| Variants arrive named `Property 1=Primary` | `createSet` names the set and its variants | `component.editProperty {newName:"Variant"}` |
| Variants stacked at 0,0 | The set was created in place | Arrange it with `layout`, `gap`, `padding` |
| A second `Button` set or `HB/Color` collection | Existing masters/tokens were not checked | `component.list` + `variable.list` before creating |
| Body copy collides with the badge/edge | Fixed text width wider than the content column | `maxWidth` on the content frame, text `fill` |
| White slabs in dark mode | Frames left on their default white fill | Explicit `fill:"none"` or a token |
| Restyling one button misses the others | Duplicated raw frames instead of instances | Component + variants |
| Dark mode looks like inverted light | Hardcoded hex, no semantic tokens | `HB/Color` with modes |
| Audit fails on the skill's own spacing | Recipes used 6/10/14 on an 8px grid | 4px grid; scale 4/8/12/16/20/24/32/40/48 |
| A 4-section screen costs 87 calls and 300 KB | One call per layer, one call per token, full `inspect_document` per check | `create_node` children, one batch for the palette, `get_node` with a field list |
| Eight calls rejected by validation | Command shapes guessed instead of looked up in `references/` | Read the reference; the catalogue is 132 KB |
| The audit reports the component masters, never the screen | `scope:"page"` after a master edit made `_components` current | `design.audit {ids:[<screenFrameId>]}` |
| The primary action is off-screen | The root stayed a fixed 1080 while content grew to 1338 | `sizingV:"hug"` + `object.resizeToFit {ids:[root]}` |
| `assert` "crashed" at the last step | It failed and threw | Catch the gate error and report its message |
| `property 1` missing on a set | The variant frame was named `Variant=Primary` | Name frames by value only (`Primary`); rename the property |

## Rationalizations

| Excuse | Reality |
|---|---|
| "Auto-layout is slower than placing coordinates." | One `create_node` with `props` + `children` builds the whole tree. Manual placement is what creates the cleanup pass. |
| "I'll fix the positions after I finish the content." | You cannot measure wrapped text. The renderer will move things after your fix. |
| "This button is a one-off, a raw frame is fine." | It is a one-off until the second one. Then two widths drift. The component costs two calls. |
| "The brief only shows one screen, so no tokens needed." | One screen still ships a theme. Tokens are what make the second screen cheap. |
| "`hug` looks better for the primary action." | The contract says `fill` in a row. Use `Variant` for hierarchy; width is not a hierarchy tool here. |
| "The audit's spacing rule is pedantic." | The grid is 4, and the recipes already sit on it. Off-grid values come from guessing, not from design. |
| "The audit flags things I can't fix." | Fix the fixable ones, then name the survivors with a reason. Silence is not a justification. |
| "Screenshot is just a formality." | The baseline failure was visible only in the screenshot. The tool calls all succeeded. |
| "The user is in a hurry, skip verification." | Shipping an overlap costs more time than one screenshot. |
| "The front tab is the file I opened; no need to pin it." | It flips. One measured run drew a page tree into the wrong document and lost 45 calls repairing it. |
| "I'll keep it open and unsaved until it's done." | A document that closes unsaved is gone. Save after the foundation batch. |
| "I'll call `list_commands` for the shape I need." | `references/commands.md` holds every shape. A filtered call is ~1–2 KB, an unfiltered one 132 KB. |
| "Five font sizes is the rule, so I'll collapse the brief's styles." | Explicit instruction wins for content; name the `type.sizes` survivor and run the gate `failOn:"high"`. |
| "I'll call `list_commands` to be sure." | An unfiltered call is 132 KB, and the recipe is already in `references/`. |
| "A full `inspect_document` is safer than guessing fields." | Unfiltered it costs 9–27 KB and truncates anyway; a field list is 2 KB. |
| "I'll create each token in its own call so I can check it." | One batch creates the whole palette, all `codeSyntax` values, and the page background in one undo step. |
| "`combineVariants` is the documented path." | `component.createSet` takes the frames directly; you then rename `Property 1`. |
| "The root needs the brief's 1920×1080." | An auto-layout root is sized by its content; a fixed height clips the action row. |
| "`design.assert` threw, so something is broken." | A throw is the signal; catch it and report the message. |

## Red flags

Stop and fix if you catch yourself doing any of these:

- Writing `y:` on a second sibling in the same frame.
- Setting `x`/`y` after the first child "to align it" — unless it is the recorded Stamp-overlay exception.
- Duplicating a button/badge frame instead of `instance.create`.
- Using `textAlignVertical` as the only vertical centering.
- Fixed width or fixed height on a text layer.
- A button row with one `hug` and one `fill`.
- A page with zero components.
- A frame with no explicit fill.
- Raw `#hex` on a page layer.
- Saying "done" without a screenshot and an audit result.
- One figcraft call per layer where `create_node {children}` could build a dozen.
- An unfiltered `list_commands`, or a `page.list`/`variable.list` read outside the first batch.
- `design.audit {scope:"page"}` on a file with a `_components` page.
- A fixed root height after the content grew.
- A component set still named `Component 1`, still wearing `#9747FF`, or still at `cornerRadius 5`.
- `variable.create` with a `codeSyntax` key, or a `variable.update` trying to set a value.
- Text left on its default `#000000` fill.
- Catching `design.assert`'s failure as a tool error and retrying it.
- A `list_commands` call — filtered or not — for a shape in `references/commands.md`.
- Drawing in a document you did not pin, or `save`ing nothing until the end.
- `strokes:[{...}]` written as a paint object.
- Two-dimension variants spelled `A=B` and passed to `combineVariants`.
- A root whose width changed after `object.resizeToFit` and was never re-measured.
- An incident absorbed into the call count instead of named.
- Building masters into a document that already has a `Button`/`Badge` set without deciding reuse-or-rebuild and saying which.
- `$var` by name retried blindly after a "no such variable" rejection instead of reading `variable.list` once.

## Quick reference

| Need | Call |
|---|---|
| New page | `page.add {name}` |
| Build a tree in one step | `create_node {type:"frame", props:{layout:"vertical", gap, padding, sizingH, sizingV, fill}, children:[...]}` — child trees in the same call and undo step |
| Several commands as one step | `batch {commands:[{command:"node.set", as, params},…]}` — `$ref` / `$step` chains |
| Read one subtree | `get_node {id:<screenFrame>, depth:5, fields:["name","type","absoluteBounds","layout","sizing"]}` |
| Make a component | `component.createSet {ids:[<frames>]}` |
| Rename variant property | `component.editProperty {id:<set>, name:"Property 1", newName:"Variant"}` |
| Arrange a set | `node.set {ids:[set], layout:"horizontal", gap:20, padding:20, sizingH:"hug", sizingV:"hug"}` |
| Rename set / strip stroke | `node.set {ids:[set], name:"Button", stroke:"none", cornerRadius:0}` |
| Place a component | `instance.create {component:<setId>, parent:<frameId>}` |
| Set copy/variant on instance | `instance.setProperties {ids, properties:{Label, Variant}}` |
| Resize the root to content | `object.resizeToFit {ids:[<rootId>]}` |
| Move masters to a page | `object.moveToPage {ids:[<setId>], page:<pageId>}` — a page **id**, never a name |
| Token collection | `variable.createCollection {name:"HB/Color", modes:["Light","Dark"]}` |
| Token | `variable.create {collection, name, type:"color", values:{Light,Dark}}` + `variable.update {variable, codeSyntax:{WEB}}` |
| Bind token | `variable.bind {ids, field:"fill"\|"stroke", variable}` |
| Audit | `design.audit {ids:[screenFrame], preset:"strict"}` |
| Auto-fix | `design.fix {ids:[screenFrame], preset:"strict"}` |
| Gate | `design.assert {ids:[screenFrame], preset:"strict", failOn:"medium", minScore:80}` |
| Dark preview | `variable.setMode {ids:[<pageId>], collection:"HB/Color", mode:"Dark"}` |

## References

- `references/tokens.md` — palette, utility-class naming, type/spacing scales, FigCraft variable setup, CSS output.
- `references/components.md` — Button, Badge, Input, Card, Divider recipes with variants and properties.
- `references/page-assembly.md` — page skeleton, section patterns, HTML → design mapping, responsive rules.
- `references/commands.md` — every command shape this skill uses, the tool-vs-command split (`node.get` vs `get_node`, `node.set` vs `set_properties`), the key list that is not fields, and document pinning. Read it instead of calling `list_commands`.
- `references/verification.md` — gate steps, bounds check, audit triage, report template.