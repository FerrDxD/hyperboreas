# Commands — verified shapes

Read this instead of calling `list_commands`. A measured build spent 14 filtered catalogue calls (≈20 KB) on shapes that belong here; an unfiltered call is 132 KB. Every shape below was read from the engine's own catalogue or verified in a live build.

The tool surface is small: `create_node`, `set_properties`, `get_node`, `inspect_document`, `batch`, `run_command`, `screenshot`, `save_file`, `undo`, `redo`, `select`, `page.*` (some), `design_context`. Everything else is a command id through `run_command` or a step inside `batch`.

## Pin the document

Every tool takes `document` (id from `file.new`'s `{index}`, `file.open`'s result, or `doc.list`). **Pass it on every call.** Unpinned calls act on the front tab, and the front tab flips when another file comes to the front — one measured run built a page tree inside the wrong document and spent 45 calls repairing it. In a shared app this is the single most expensive mistake available.

`save_file` needs a path the first time. Save after the foundation batch and again after the page tree: an unsaved document that gets closed is gone.

## node.create / create_node

```
node.create {type, name?, parent?, x?, y?, props?, children?, text?}
```

- `type`: `frame | rectangle | ellipse | polygon | star | line | arrow | text | vector | section | component | slice`.
- `children` take the same keys minus `parent`, nested to any depth; the result mirrors the tree (`{id, children:[{id, children}]}`), so a batch step reads it with `field:"children/1/id"`.
- `props` takes any `node.set` key, including `children`'s own `props` — a whole screen is one `create_node`.
- **Text is born `#000000`.** `props:{fill:{$var:"color/text/fg"}}` at creation, or you have written raw hex on a page layer.
- `width` before `height` for text that must wrap; a text layer with no `width` hugs its content.

## node.set / set_properties

Flat keys as a command; the tool wraps them: `set_properties {ids, props:{...}}`. Calling the tool with flat keys fails with ``missing field `props` ``.

`name, visible, locked, opacity (0-1 or "50%"), blend, x, y, width, height, rotation, absoluteRotation, fill, fills, stroke, strokes, strokeWeight, strokeAlign (inside|center|outside), cornerRadius (n or [tl,tr,br,bl]), effects, clip, layout (null|horizontal|vertical|grid), gap, padding (n or [t,r,b,l]), mainAlign (min|center|max|spaceBetween|spaceAround|spaceEvenly), crossAlign, wrap, contentAlign (spaceBetween), sizingH / sizingV (fixed|hug|fill), constraints, characters, fontFamily, fontStyle, fontSize, lineHeight (auto|px|"150%"), letterSpacing (px|"2%"), textAlign, textAlignVertical, textAutoResize (widthAndHeight|height|none|truncate)`.

Traps:

- `crossAlign` has **no `stretch`** (`min|center|max|baseline`). Stretch a child with `sizingH:"fill"`.
- `stroke` (singular) accepts a colour, `{$var: name or id}`, or `"none"`. `strokes` accepts an **array of colour strings** — `strokes:[{"type":"solid","color":"#9747FF"}]` and `strokes:[{"$var":…}]` are both rejected (`must be paints or colours`). A rejected `{$var}` is almost always a variable that does not exist yet in the document you pinned — not a wrong shape.
- There is **no key that writes a paint's opacity**. If a paint needs a fresh opacity, clear it and re-bind: `node.set {ids:[<id>], stroke:"none"}` then `variable.bind {ids:[<id>], field:"stroke", variable:"color/border/strong"}` — the paint reads back clean.
- Auto-layout keys (`gap`, `padding`, `mainAlign`, `crossAlign`, `wrap`) apply to frames, components and instances only; other layers among the ids are skipped and named in `warnings`.

## get_node / node.get

`get_node {id, depth?, fields?, maxBytes?, offset?, outline?}`. The command `node.get {id, fields?, outline?}` has **no `ids` and no `depth`** — a subtree read is the tool.

`fields` is an exact, case-sensitive key list; an unknown key is an error. `sizingH`/`sizingV` are not fields — they live under `sizing`. Layout check: `["absoluteBounds","layout"]`. Geometry + identity for the bounds script: `["name","type","absoluteBounds","layout","sizing"]`.

A full `inspect_document` returned 9–27 KB and truncates anyway; the same inventory with `fields:["name","type"]` returned 2 KB.

## batch

```
batch {commands:[{command, as?, params?}], label?, onError?}
```

One undo step. `onError:"abort"` (default) rolls the whole batch back on the first failure; `"continue"` rolls back only the failed step and returns `{step, command, ok, result|error}` per step.

Name a step with `as` and reference it later: `{"$ref":"name"}` is that step's `id`, `{"$step":n}` the same by zero-based position, and `field` selects a part of the result (`"ids/0"`, `"children/1/id"`, `"map/3"`). **`batch` runs every engine command** — `node.create`, `instance.create`, `component.*`, `variable.*`, `page.*`, and the reads — not just `node.set`. A reference to a step that failed fails the step that uses it.

Measured: one 49-step batch created the whole palette, both pages, the page background and every `codeSyntax`, in 1.0 KB of return.

## Tokens

```
variable.createCollection {name, modes?[names]}
variable.create {collection, name, type: color|number|string|boolean, value | values{mode: value}, description?}
variable.update {variable, name?, description?, codeSyntax?{WEB?, iOS?, ANDROID?}}
variable.set {variable, mode?, value | {alias}}
variable.bind {ids?, field, variable(id or name)}
variable.list                            {}                        (5–12 KB, can truncate)
```

- `variable.create` has **no `codeSyntax`**; `variable.update` has **no value**. The pair is the recipe; one batch does it for every token.
- `variable.bind` field: `fill` (text and fills), `stroke`, `fills/<i>/color`, `cornerRadius`, `fontSize`, `characters`, `paddingHorizontal`, `width`, `height`, ...
- `$var` accepts a variable **name or id** — `fill:{$var:"color/bg/surface"}` is the readable form.

## Pages

```
page.add {name?}      page.rename {id?, name}      page.delete {id?}      page.select {id | index}
page.list {list: pages}                       page.setBackground {id?, color (or {$var})}
object.moveToPage {ids?, page}   ← page is a node id, never a name
```

A new file opens with one page. Two clean routes to exactly two pages: add the screen page and `page.delete {id}` the stray, or `page.rename {id, name:"01 — <screen>"}` the opening page and add only `_components`.

**Editing a master makes its page current.** That is why audits use `ids`.

## Components

```
component.create {ids?}                 one frame/group → a component
component.createMultiple {ids?}
component.createSet {ids?}              layers → components, wrapped in a set, variants "Property 1=<name>"
component.combineVariants {ids?}        main components → set (needs components, not frames)
component.addVariant {id?, property?, value?}
component.addProperty {id?, name, type: boolean|text|instanceSwap|variant|slot, layer?, default?}
component.editProperty {id?, name, newName?, value?+newValue?, index?, default?}
component.bindProperty {layer?, property, field?: visible|characters|mainComponent|slot}
component.properties {id?}              component.list {}
```

`createSet` is one call where `createMultiple` + `combineVariants` is two, and it leaves the **same three artifacts**: the set named `Component 1`, a `#9747FF` stroke, and `cornerRadius 5`. Strip all three in the same batch and rename `Property 1` with `editProperty`.

Name the variant frames by their value only (`Primary`, `Stamp Neutral`) — `createSet` makes that `Property 1=Primary`. A frame named `Variant=Primary` yields `Property 1=Variant=Primary`.

`combineVariants` does **not** split a `A=B` variant name. Two dimensions (Badge sizes × tones) become one property with eight options, not two properties.

## Instances

```
instance.create {component, x?, y?, parent?}
instance.setProperties {ids?, properties{variant/text property: value}}
node.set {ids:[<instance>], name:"Button/Primary", sizingH:"fill"}
```

Instances inherit the main's name. Both buttons in an action row are `fill`.

## Reads of structure

```
node.find {root?, name?, type?, text?, component?, orphaned?, limit?}   → {ids, total}   (never selects)
edit.delete {ids?}                        → {deleted, hidden, orphaned?}
object.resizeToFit {ids?}                 frames grow/shrink to their contents
component.list, variable.list, style.list, page.list
```

## Design review

```
design.configure {preset?: recommended|strict|accessibility, grid?: 1-64, radii?: [px], brand?: [hex], disabled?: [rules]}
design.audit   {ids? | scope?, rules?, minSeverity?, preset?, modes?, limit?}   → {score, counts, byRule, findings, unchecked}
design.fix     {ids? | scope?, rules?, preset?, exact?, limit?, dryRun?}       → {changed, before, after}
design.assert  {ids? | scope?, rules?, preset?, failOn?, minScore?, limit?, allowSkipped?}  → {ok, score, counts}
```

- `ids` replaces `scope` — **always pass ids**.
- `design.audit` and `design.assert` change nothing; `design.fix` is one undo step.
- **`design.assert` fails by throwing.** Catch it; the message (`design review failed: score ..., N finding(s) at high or above`) is the result.
- `design.fix` lowers a stroke's paint opacity to about 8% when the finding is `color.border-opacity` (a raw, unbound stroke). **Re-binding the token does not clear the override** — measured in a build: the paint still read 0.08 after re-bind. The clear route is verified: `node.set {ids:[<id>], stroke:"none"}` then `variable.bind {ids:[<id>], field:"stroke", variable:<token>}`, and confirm with a `get_node`. Re-screenshot after any of it — a vanishing border is the symptom.

## Text styles

```
style.create {type: text|paint|effect|grid, name, from? (node id), value?}
style.apply  {ids?, style (id or name), target?, start?, end?}
style.list {}          style.update {}          style.delete {}
```

Create styles from specimen text nodes in the same `create_node` tree as the component masters — one call for the specimen and one batch for the styles.