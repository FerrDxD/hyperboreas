# Components — atoms and up

A component is a contract: one main, many instances, variants for what changes. If a layer looks like a button and is not an instance, the page is not done.

Build masters on a `_components` page, not on the screen page. That keeps the page audit honest (it sees only what the screen uses) and keeps the layer tree readable.

## Rules

1. **One main per component.** Every use is `instance.create`; never duplicate the main (a duplicate becomes an instance).
2. **Variants are appearance changes.** Name each variant frame by its value only — `Primary`, `Focus`, `Accent`. `component.createSet` turns the layer name into `Property 1=<name>`; you then rename that property to `Variant` and get `Variant=Primary`, `Variant=Secondary`, `Variant=Focus`. Naming the frame `Variant=Primary` produces `Variant=Variant=Primary`.
3. **Copy is a text property.** Expose `Label`, `Placeholder`, `Value`; bind every variant's text layer to it.
4. **Auto-layout inside.** A component with absolute children breaks the moment the label changes.
5. **Hug height, fill or fixed width.** Inside a page, instances take `sizingH:"fill"` or `hug`; never a hardcoded pixel width.
6. **Text inside a component hugs.** `sizingH:"hug"`, `sizingV:"hug"`, `textAutoResize:"height"`. Without `sizingH:"hug"` the label is born fixed-width and wraps mid-word ("Butt / on").
7. **Semantic names.** `Button`, `Badge`, `Input`, `Card`, `Button/Primary`. Not `Frame 12`.

## Button

Four variants, one component set. Build the frames first, then `component.createSet` once.

**Frame recipe** — name each variant frame by its value (`Primary`, `Secondary`, `Ghost`, `Danger`), because `createSet` makes it `Property 1=<name>`:

```text
create_node {type:"frame", name:"Primary", parent:<componentsPageId>, props:{
  layout:"horizontal", gap:8, padding:[12,20], cornerRadius:8,
  sizingH:"hug", sizingV:"hug", minWidth:120, minHeight:48,
  mainAlign:"center", crossAlign:"center",
  fill:{$var:"color/accent/primary"}
}, children:[
  {type:"text", name:"Label", text:"Button",
   props:{fontFamily:"Inter", fontStyle:"Semi Bold", fontSize:16,
          fill:{$var:"color/text/on-accent"},
          sizingH:"hug", sizingV:"hug", textAutoResize:"height"}}
]}
```

Do not set `x`/`y` on the text — the layout centers it. This is what replaces `textAlignVertical`, which is not reliable for vertical centering.

**Variants:**

| Variant | Fill | Text | Border |
|---|---|---|---|
| `Primary` | `accent-primary` | `text-on-accent` | none |
| `Secondary` | `bg-surface` | `text-fg` | 1px `border-strong`, `strokeAlign:"inside"` |
| `Ghost` | none | `text-fg` | none |
| `Danger` | `state-danger` | `text-on-danger` | none |

`strokeAlign:"inside"` is not cosmetic: an outside border makes the bordered button 2px taller than the borderless one in the same row.

**Make it a component:**

```text
component.createSet {ids:[primary, secondary, ghost, danger]}
component.editProperty {id:<setId>, name:"Property 1", newName:"Variant"}
node.set {ids:[<setId>], name:"Button", stroke:"none", cornerRadius:0}
node.set {ids:[<setId>], layout:"horizontal", gap:20, padding:20,
         sizingH:"hug", sizingV:"hug"}
component.addProperty {id:<setId>, name:"Label", type:"text", layer:<primaryTextId>}
component.bindProperty {layer:<secondaryTextId>, property:"Label"}
component.bindProperty {layer:<ghostTextId>, property:"Label"}
component.bindProperty {layer:<dangerTextId>, property:"Label"}
```

`component.createSet` takes the frames directly. `component.createMultiple` + `component.combineVariants` is the two-call fallback: it needs components rather than frames, so the frames must be named `Variant=Primary` for the names to come out right — a different naming rule from the `createSet` path. Use one path or the other, never a mix. After the set exists, check with `component.properties {id:<setId>}`.

**Use it:**

```text
instance.create {component:<setId>, parent:<buttonRowId>}
node.set {ids:[<instanceId>], name:"Button/Secondary"}
instance.setProperties {ids:[<instanceId>], properties:{Variant:"Secondary", Label:"Keluar"}}
node.set {ids:[<instanceId>], sizingH:"fill"}
```

**Both buttons are `fill` in the action row.** That is the contract: one clean right edge, widths within 2px (a 1px inside border can shift the split). Do not switch a button to `hug` to create hierarchy — hierarchy comes from `Variant` (primary vs secondary), not from width. If the brief truly needs a dominant wide action, make the row vertical and both buttons fill.

**States:** add `State=Default|Hover|Disabled` only when the brief needs them. Do not pre-build states nobody asked for.

## Badge

One frame, not a rectangle plus a floating text layer. The text lives inside the frame and is centered by layout.

```text
create_node {type:"frame", name:"Accent", props:{
  layout:"horizontal", gap:8, padding:[8,12], cornerRadius:999,
  sizingH:"hug", sizingV:"hug",
  mainAlign:"center", crossAlign:"center",
  fill:{$var:"color/accent-subtle"}
}, children:[
  {type:"text", name:"Label", text:"17+",
   props:{fontFamily:"Inter", fontStyle:"Semi Bold", fontSize:12,
          fill:{$var:"color/accent-primary"},
          sizingH:"hug", sizingV:"hug", textAutoResize:"height"}}
]}
```

Tones: `Neutral` (`bg-surface-sunken` / `text-muted`), `Accent` (`accent-subtle` / `accent-primary`), `Danger` (`state-danger` / `text-on-danger`), `Success` (`state-success` / `text-on-success`).

Two sizes, because a stamp and an inline chip are different objects:

| Size | Padding | Font | Min size | Use |
|---|---|---|---|---|
| `Inline` | `[8,12]` | 12 / 600 | — | Metadata chip next to text |
| `Stamp` | `24` | 24–32 / 600 | 120 × 120 | Age rating / classification block |

Weight 600, not 700: the type audit flags 700 labels as shouting, including badges. A 120px Stamp beside a text line is a deliberate height spread — the bounds gate exempts mixed rows.

The contract's "padding 24" is the `Stamp` variant. Do not put 24px padding around a 12px label — it becomes a 60px blob. Both sizes are still one auto-layout frame; the label is never a sibling.

The `Stamp` is a second variant frame, not a size argument on one frame:

```text
create_node {type:"frame", name:"Stamp", props:{
  layout:"horizontal", padding:24, cornerRadius:16,
  sizingH:"hug", sizingV:"hug", minWidth:120, minHeight:120,
  mainAlign:"center", crossAlign:"center",
  fill:{$var:"color/state/danger"}
}, children:[
  {type:"text", name:"Label", text:"17+",
   props:{fontFamily:"Inter", fontStyle:"Semi Bold", fontSize:24, // the Stamp's label size; the Inline set stays at 12
          fill:{$var:"color/text/on-danger"},
          sizingH:"hug", sizingV:"hug", textAutoResize:"height"}}
]}
```

The set then holds **one** property, verified: `createSet` derives exactly one `Property 1` from the layer names, and `component.editProperty` renames it. Eight frames (4 tones × 2 sizes) named by value (`Stamp Neutral`, `Inline Danger`, …) give one `Variant` property with eight options, which is what "2 sizes × 4 tones" needs. `component.addProperty {id:<set>, name:"Size", type:"variant"}` *can* add a second variant property, but it arrives with a single `Default` option and no command fills the rest cheaply — use it only when the brief demands two separate controls, and say which one you built. The audit exempts a row that mixes a 120px Stamp with text, so the height spread is deliberate, not a defect.

Then `component.createSet {ids:[neutral, accent, danger, success]}`, `component.editProperty {id:<setId>, name:"Property 1", newName:"Tone"}`, name the set `Badge`, strip the stroke, reset `cornerRadius:0`, add `Label` as a text property, bind the other variants' text layers to it, and `object.moveToPage {ids:[<setId>], page:<componentsPageId>}`.

If the badge is a stamp that hangs off a card edge, position the **instance** absolutely on the card (a deliberate overlay), not the text inside it.

## Input

Outer vertical frame (label + field), inner field frame, placeholder text.

```text
create_node {type:"frame", name:"Default", parent:<componentsPageId>, props:{
  layout:"vertical", gap:8, sizingH:"fill", sizingV:"hug"
}, children:[
  {type:"text", name:"Label", text:"Email",
   props:{fontFamily:"Inter", fontSize:14, fill:{$var:"color/text-muted"},
          sizingH:"hug", textAutoResize:"height"}},
  {type:"frame", name:"Field", props:{
    layout:"horizontal", padding:[12,16], cornerRadius:8,
    sizingH:"fill", sizingV:"hug", crossAlign:"center",
    fill:{$var:"color/bg-surface"},
    stroke:{$var:"color/border-strong"}, strokeWeight:1,
    strokeAlign:"inside"
  }, children:[
    {type:"text", name:"Placeholder", text:"you@example.com",
     props:{fontFamily:"Inter", fontSize:16, fill:{$var:"color/text-muted"},
            sizingH:"hug", textAutoResize:"height"}}
  ]}
]}
```

States:

- `Default` — `border-strong`, 1px.
- `Focus` — `ring-focus`, **2px, replacing** the border (one stroke per layer; do not try to draw a border and a ring).
- `Error` — `state-danger`, 1px.
- `Disabled` — `bg-surface-sunken`, `text-subtle`, no border.

Text properties: `Label`, `Placeholder`, `Value`. If the field needs a value, add a second text layer inside `Field` and bind `Value`.

## Card

A container, not a component, unless it repeats with the same structure. Repeated cards become a component with a text property per slot or an instance-swap slot.

```text
create_node {type:"frame", name:"Card", props:{
  layout:"vertical", gap:16, padding:[24,32], cornerRadius:16,
  sizingH:"fill", sizingV:"hug",
  fill:{$var:"color/bg-surface"},
  stroke:{$var:"color/border-default"}, strokeWeight:1,
  strokeAlign:"inside"
}}
```

Inside, sections are auto-layout frames: header row (`mainAlign:"spaceBetween"`), body vertical (`gap:8`), footer row (`mainAlign:"max"`, `gap:12`).

## Divider

One frame, no children:

```text
create_node {type:"frame", name:"Divider", parent:<componentsPageId>, props:{
  width:320, height:1, sizingH:"fixed", sizingV:"fixed",
  fill:{$var:"color/border-default"}
}}
```

The master sits on `_components` with no auto-layout parent, so it must be `sizingH:"fixed"`; the page instance overrides `sizingH:"fill"`. `fill` sizing outside a layout is refused.

Or use a 1px rectangle with the same token. Do not draw a line with a stroke on a zero-height frame.

A Divider is one fixed frame with no variants, so `component.create {ids:[frame]}` — not `createSet` — is enough. It appears in `component.list` like any other atom.

## Component-set housekeeping

Every set needs this immediately after `createSet` (or `combineVariants`, which leaves the same three artifacts):

| Problem | Fix |
|---|---|
| Variants arrive named `Property 1=Primary` | `component.editProperty {id:set, name:"Property 1", newName:"Variant"}` |
| Variants stacked at 0,0 (the `combineVariants` path) | `node.set {ids:[set], layout:"horizontal", gap:20, padding:20}` — `createSet` already spreads them left to right |
| Set is named `Component 1` | `node.set {ids:[set], name:"Button"}` |
| Set has a `#9747FF` stroke and radius 5 | `node.set {ids:[set], stroke:"none", cornerRadius:0}` — both are `createSet`/`combineVariants` artifacts |
| Instances inherit the main's name | `node.set {ids:[inst], name:"Button/Primary"}` |
| Variant labels missing | `component.properties {id:set}` then `component.addProperty` |

## Common mistakes

| Mistake | Result | Fix |
|---|---|---|
| Duplicating the main component frame | A second instance, not a variant | Build variants as frames, then `component.createSet {ids:[frames]}` |
| Naming a variant frame `Variant=Primary` | `Property 1=Variant=Primary` after `createSet` | Name the frame `Primary`; rename the property to `Variant` |
| `x`/`y` on component children | Ignored inside auto-layout, or breaks on copy change | Set `layout`, `gap`, `padding`, `mainAlign`, `crossAlign` |
| `node.delete` for a layer | Unknown command | `edit.delete {ids?}` |
| "Two sizes × four tones" built as two `Property 1` names | Only one `Property 1` exists per `createSet` | Eight frames, one `Variant` property with eight options |
| Fixed width on the label text | Label wraps mid-word inside the button | `sizingH:"hug"`, `sizingV:"hug"`, `textAutoResize:"height"` |
| Outside border on one variant | 2px height difference in the row | `strokeAlign:"inside"` |
| Binding `Label` on the default variant only | Other variants keep stale copy | `component.bindProperty` for every variant's text layer |
| Badge as rectangle + separate text | Text drifts to the top edge | One auto-layout frame |
| Per-instance width | Ragged buttons | `sizingH:"fill"` inside the row |
| `hug` on one action to make it "dominant" | Contradicts the contract, ragged edge | Keep both `fill`; use `Variant` for hierarchy |
