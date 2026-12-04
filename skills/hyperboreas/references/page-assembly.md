# Page assembly

A page is a stack of auto-layout frames. If you can describe a layer's position as a number, it should be a `gap` or `padding` instead.

## Source precedence

When sources disagree:

1. Explicit instruction wins for names, copy, and content.
2. HTML structure and copy win for content and semantics.
3. Reference image wins for visual hierarchy and proportions.
4. This skill's tokens and rules win for geometry, tokens, and verification.

Never copy a CSS pixel value or a traced coordinate that conflicts with the token scale. Map it.

## Input handling

### From an instruction

Extract: screen name, sections in order, components used, copy, states, target size. Write the inventory before drawing.

### From a reference image

Read hierarchy and proportion, not pixels:

- What is the container? (card, sheet, full page)
- What is the reading order? (eyebrow → title → subtitle → body → actions)
- What repeats? (list rows, chips, buttons)
- What is the alignment grid? (left-aligned text, centered modal, right-aligned actions)

Recreate with the token scale; do not trace coordinates.

### From HTML

Map, don't copy CSS values.

| HTML | Design |
|---|---|
| `<header>` / `<nav>` | AppBar (horizontal auto-layout, `spaceBetween`) |
| `<main>` | Content column, `maxWidth`, vertical layout |
| `<section>` | Vertical auto-layout frame, `sizingH:"fill"`, `fill:"none"` |
| `<h1>`–`<h6>` | `h1`–`h4` text styles |
| `<p>` | `body` or `body-lg` |
| `<ul>/<ol>` | Vertical frame; each `<li>` a horizontal frame with a marker text + body |
| `<button>`, `<a class="btn">` | Button instance; map intent to `Variant` |
| `<input>`, `<textarea>`, `<select>` | Input component; `State` from attributes |
| `<img>` | Image layer, `sizingH:"fill"`, fixed aspect via height |
| `<hr>` | Divider |
| CSS `#hex` | Nearest token; if none is close, add a token |
| CSS `px` | Snap to 4/8/12/16/20/24/32/40/48/64 |
| CSS `box-shadow` | Elevation token |

Semantics survive: headings stay headings, labels stay labels, button text stays verb-first. Do not flatten a form into divs.

## Page skeleton

Build component masters on `_components` first. Then add the screen page. Every frame gets an explicit fill — FigCraft frames are born white, and a white section in dark mode is a bug.

The tools are `create_node {type:"frame", name, props:{…}, children:[…]}` and `batch {commands:[{command,as,params,onError}]}`; a `node.set` flat-keys batch is interleavable, but prefer one `create_node` with a full child tree over one command per layer.

```text
create_node {type:"frame", name:"Screen/ContentWarning", props:{
  width:1440, sizingH:"fixed", sizingV:"hug",
  layout:"vertical", padding:[64,80], gap:48,
  crossAlign:"center",
  fill:{$var:"color/bg-canvas"}
}, children:[
  {type:"frame", name:"Section/Header", props:{
    layout:"horizontal", sizingH:"fill", maxWidth:1120,
    mainAlign:"spaceBetween", crossAlign:"center", gap:24,
    fill:"none"
  }, children:[
    {type:"frame", name:"Brand", props:{layout:"horizontal", gap:12, crossAlign:"center", fill:"none"}},
    {type:"frame", name:"Actions", props:{layout:"horizontal", gap:12, crossAlign:"center", fill:"none"}}
  ]},
  {type:"frame", name:"Section/Main", props:{
    layout:"vertical", sizingH:"fill", maxWidth:1120, gap:32, fill:"none"
  }, children:[
    {type:"frame", name:"Card", props:{
      layout:"vertical", padding:[40,48], gap:24, cornerRadius:16,
      sizingH:"fill", sizingV:"hug",
      fill:{$var:"color/bg-surface"},
      stroke:{$var:"color/border-default"}, strokeWeight:1,
      strokeAlign:"inside"
    }}
  ]},
  {type:"frame", name:"Section/Footer", props:{
    layout:"horizontal", sizingH:"fill", maxWidth:1120,
    mainAlign:"max", gap:12, fill:"none"
  }}
]}
```

Why it holds:

- Root is vertical: sections stack, height grows with content.
- `crossAlign:"center"` + `maxWidth` centers the content column without magic numbers.
- Sections are `sizingH:"fill"`: they take the content width, never a guessed width.
- Sections are `fill:"none"`: they do not paint a default white rectangle.
- Every text inside is `sizingH:"fill"` or fixed to the column, so wrapping is predictable.
- Text is bound at creation: `props:{fill:{$var:"color/text/fg"}}`. Text is born `#000000`, not white.
- Root height stays `hug`, and after the tree exists one `object.resizeToFit {ids:[root]}` settles it. A fixed root height clips.

## Section patterns

### Content card

Vertical, `padding:[32,40]` or `[40,48]`, `gap:16–24`, `radius:16`, `bg-surface`, 1px `border-default`. Order: eyebrow → title → subtitle → divider → body → actions. Actions in a horizontal frame, `mainAlign:"max"`, `gap:12`, both buttons `sizingH:"fill"`.

### Hero

Vertical, `gap:16`, max-width 720 for the headline block. Eyebrow (overline), h1, body-lg, button row (`mainAlign:"min"`).

### Form

Vertical, `gap:20`. Fields are Input instances, `sizingH:"fill"`. Submit row: horizontal, `mainAlign:"max"`, primary + secondary, both `fill`. Errors sit under the field, `body-sm`, `state-danger`.

### Modal / sheet

Card frame, `maxWidth:640`, vertical, `padding:32`, `gap:24`. Header row (`spaceBetween`) with title and close icon. Body vertical. Footer horizontal (`mainAlign:"max"`, both buttons `fill`). On a page, center it with a wrapper frame (`layout:"vertical"`, `mainAlign:"center"`, `crossAlign:"center"`, `minHeight`).

### List / table

Vertical frame, `gap:0`, divider between rows. Each row: horizontal, `padding:[12,0]`, `mainAlign:"spaceBetween"`, `crossAlign:"center"`. If rows repeat, make the row a component.

### Empty state

Vertical, `mainAlign:"center"`, `crossAlign:"center"`, `gap:12`, `padding:48`. Icon, title, body-muted, one action.

## Responsive

Design one width (1440 desktop, 390 mobile). Use components; do not scale frames.

- Desktop: content `maxWidth:1120–1200`, gutter 64–80.
- Mobile: content `maxWidth:390`, gutter 16–24; rows that were horizontal become vertical (`layout:"vertical"`, `sizingH:"fill"`). `crossAlign` has no `stretch`; make children fill with `sizingH:"fill"`.
- Text columns: 65–75 characters. Set `maxWidth` on the text frame, not on every paragraph.
- Images: `sizingH:"fill"`, height fixed by aspect ratio.

## Type budget

One page uses at most five distinct font sizes. Pick them from the scale before building, and reuse:

```text
12 caption / 16 body / 24 h4 / 48 h1 / 12 overline
```

A sixth size is a defect unless the brief demands it.

## Naming

| Layer | Name |
|---|---|
| Page | `01 — Content Warning` |
| Screen frame | `Screen/ContentWarning` |
| Section | `Section/Header` |
| Card | `Card/Warning` |
| Instance | `Button/Primary`, `Badge/17+` |
| Layout-only frame | its role: `Actions`, `Meta`, `Body` |

Never leave `Frame 12`, `Rectangle 7`, `Text 3`. Instances inherit the main's name — rename them.

## Anti-patterns

- Siblings placed with `x`/`y` in a page frame.
- A fixed page height that clips the last section. Keep `sizingV:"hug"` and `object.resizeToFit` the root instead.
- Text width 1144 inside a 1240 card with 48px padding (it overflows the padding).
- A horizontal row for content that wraps to multiple lines.
- Rebuilding the header per page instead of one AppBar component.
- A frame without an explicit `fill` (defaults to white).
- Component masters sitting on the screen page, polluting the audit.
