# Tokens — foundation

One semantic palette, two modes. The utility class is the contract with the frontend; the hex pair is the implementation.

## Naming model

Three names for the same token, all derived from one role:

| Layer | Format | Example |
|---|---|---|
| FigCraft variable | `color/<group>/<role>` | `color/bg/surface` |
| Utility class | `<property>-<group>-<role>` (group/role collapse when obvious) | `bg-surface` |
| CSS variable | `--hb-<class>` | `--hb-bg-surface` |

Rules:

- **Role, not hue.** `bg-accent`, never `bg-orange`.
- **One token, one job.** If two places need different colors, they need different roles.
- **No raw hex on page layers.** If the brief needs a color outside the palette, add a token; do not hardcode.
- **Every variable gets `codeSyntax.WEB = var(--hb-<class>)`** so a developer can copy it from the file. `variable.create` does not accept `codeSyntax`; `variable.update` does not accept a value. Create both mode values with `values:{Light,Dark}`, then update `codeSyntax` in the same `batch`.
- **Description carries the pair**: `bg-surface · #FFFFFF / #14161A`.

## Default palette

Use this unless the brief defines a brand. Hexes are starting points; verify contrast.

| Utility class | Variable | Light | Dark | Use |
|---|---|---|---|---|
| `bg-canvas` | `color/bg/canvas` | `#F7F3EA` | `#0B0C0E` | Page background |
| `bg-surface` | `color/bg/surface` | `#FFFFFF` | `#14161A` | Cards, inputs |
| `bg-surface-raised` | `color/bg/surface-raised` | `#FFFFFF` | `#1B1E24` | Popovers, hover rows |
| `bg-surface-sunken` | `color/bg/surface-sunken` | `#EFE8D8` | `#101216` | Wells, code blocks |
| `bg-inverse` | `color/bg/inverse` | `#1F1B16` | `#F5F1E8` | Tooltips, inverse chips |
| `text-fg` | `color/text/fg` | `#1F1B16` | `#F5F1E8` | Body copy |
| `text-muted` | `color/text/muted` | `#5B5448` | `#A8A093` | Secondary copy, placeholders |
| `text-subtle` | `color/text/subtle` | `#6F6A60` | `#8A8172` | Captions, metadata |
| `text-on-accent` | `color/text/on-accent` | `#FFFFFF` | `#1A1206` | Text on accent fill |
| `text-on-danger` | `color/text/on-danger` | `#FFFFFF` | `#2A0A0A` | Text on danger fill |
| `text-on-success` | `color/text/on-success` | `#FFFFFF` | `#052E16` | Text on success fill |
| `text-on-warning` | `color/text/on-warning` | `#1F1B16` | `#1A1206` | Text on warning fill |
| `border-default` | `color/border/default` | `#1F1B1614` | `#F5F1E814` | Decorative hairline, dividers |
| `border-strong` | `color/border/strong` | `#8A8172` | `#8A8172` | Interactive boundary (input, outline) |
| `accent-primary` | `color/accent/primary` | `#92400E` | `#F59E0B` | Primary action, links |
| `accent-primary-hover` | `color/accent/primary-hover` | `#7C360C` | `#FBBF24` | Hover |
| `accent-subtle` | `color/accent/subtle` | `#F3E4C8` | `#2A1F0B` | Selected/soft accent |
| `state-danger` | `color/state/danger` | `#B91C1C` | `#F87171` | Errors, destructive |
| `state-success` | `color/state/success` | `#15803D` | `#4ADE80` | Success |
| `state-warning` | `color/state/warning` | `#B45309` | `#FBBF24` | Warnings |
| `state-info` | `color/state/info` | `#1D4ED8` | `#60A5FA` | Informational |
| `ring-focus` | `color/ring/focus` | `#92400E` | `#F59E0B` | Focus ring |

Dark mode is not inverted light. Keep surfaces near-black and desaturated, then lift the accent so it still reads on dark.

**Border split:** `border-default` is decorative (8% ink) and may be low contrast; `border-strong` is a boundary that carries meaning and must reach 3:1. Do not use `border-default` around an input.

## Type scale

Two families maximum: a display serif and a UI sans. Mono only for code/IDs.

| Style | Size / line-height | Weight | Use |
|---|---|---|---|
| `display` | 60 / 1.05 | 600 | Hero |
| `h1` | 48 / 1.1 | 600 | Page title |
| `h2` | 36 / 1.15 | 600 | Section |
| `h3` | 30 / 1.2 | 600 | Card title |
| `h4` | 24 / 1.3 | 600 | Subsection |
| `body-lg` | 20 / 1.5 | 400 | Lead paragraph |
| `body` | 16 / 1.5 | 400 | Default copy |
| `body-sm` | 14 / 1.5 | 400 | Helper text |
| `caption` | 12 / 1.4 | 500 | Metadata |
| `overline` | 12 / 1.4 | 700 | Labels, +0.08em, uppercase |

Line height 150% for body, 1.1–1.3 for headings. Never go below 1.05. Headings at 600, not 700 — the audit treats 700 as shouting.

**The scale is a menu, not a checklist.** One page uses at most five distinct sizes (strict audit rule). A typical screen: 12 caption, 16 body, 24 h4, 48 h1, plus one display/overline.

## Spacing, radius, elevation

- **Grid: 4px.** Every `gap` and `padding` is a multiple of 4.
- **Spacing scale:** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, 128. Do not use 6, 10, 14, 18 — `design.fix` will rewrite them.
- **Radius:** 0, 4, 8, 12, 16, 24, 999 (pill). One radius per component class.
- **Elevation:** `sm` 0 1 2 `#00000014`, `md` 0 4 12 `#0000001F`, `lg` 0 12 32 `#00000029`. Dark mode can keep the same alphas; add a 1px `border-default` for definition.

## FigCraft setup

The whole palette, its `codeSyntax`, and the page background in one undo step — the shape below is one `batch`:

```text
batch [
  {command:"variable.createCollection", as:"colors", params:{name:"HB/Color", modes:["Light","Dark"]}},
  {command:"variable.create", as:"surface", params:{collection:{"$ref":"colors"}, name:"color/bg/surface", type:"color", values:{Light:"#FFFFFF", Dark:"#14161A"}, description:"bg-surface · #FFFFFF / #14161A"}},
  {command:"variable.update", params:{variable:{"$ref":"surface"}, codeSyntax:{WEB:"var(--hb-bg-surface)"}}},
  {command:"variable.bind", params:{ids:[<frameId>], field:"fill", variable:{"$ref":"surface"}}}
]
```

Notes:

- `variable.bind` field: `fill` for text and fills, `stroke` for borders.
- `$var` accepts a variable **name or id**: `{$var:"color/bg/canvas"}` reads cleanly, `{$var:{"$ref":"canvas"}}` works inside a batch where the id came from an earlier step.
- Bind the page background too: `page.setBackground {color:{$var:"color/bg/canvas"}}`. Inside a batch that creates the token, the ref form is right: `page.setBackground {id:{"$ref":"screen"}, color:{"$var":{"$ref":"canvas"}}}`.
- Alpha hex (`#RRGGBBAA`) is valid for the border tokens.
- Create number tokens for spacing if the file will be handed to devs: `space/4` … `space/128`, `radius/8`, with `codeSyntax.WEB`.
- Reuse: after the first token, `variable.duplicate` is faster than `variable.create` when only the value changes.

## CSS output

The design's token table must be directly pasteable:

```css
:root {
  --hb-bg-canvas: #F7F3EA;
  --hb-bg-surface: #FFFFFF;
  --hb-text-fg: #1F1B16;
  --hb-text-muted: #5B5448;
  --hb-accent-primary: #92400E;
  --hb-border-default: #1F1B1614;
  --hb-border-strong: #8A8172;
}

[data-theme="dark"] {
  --hb-bg-canvas: #0B0C0E;
  --hb-bg-surface: #14161A;
  --hb-text-fg: #F5F1E8;
  --hb-text-muted: #A8A093;
  --hb-accent-primary: #F59E0B;
  --hb-border-default: #F5F1E814;
  --hb-border-strong: #8A8172;
}

.bg-canvas { background: var(--hb-bg-canvas); }
.bg-surface { background: var(--hb-bg-surface); }
.text-fg { color: var(--hb-text-fg); }
.text-muted { color: var(--hb-text-muted); }
.border-default { border-color: var(--hb-border-default); }
.border-strong { border-color: var(--hb-border-strong); }
```

Inline theming works because every component reads `var(--hb-*)`, never a literal:

```html
<div data-theme="dark" class="bg-canvas text-fg">
  <button class="bg-accent-primary text-on-accent">Lanjutkan</button>
</div>
```

## Contrast rules

- Body text ≥ 4.5:1 against its surface.
- Large text (≥ 24px or 18.66px bold) ≥ 3:1.
- **Interactive** boundaries and icons ≥ 3:1 (`border-strong`, `ring-focus`).
- Decorative hairlines are exempt; `border-default` is intentionally 8% ink.
- Check both modes with `design.audit {ids:[<screenFrameId>], modes:{"HB/Color":"Dark"}}`.
- Do not fix contrast by darkening a token used elsewhere; add a role (`text-muted` vs `text-subtle`) or use the `on-*` token.
- `text-subtle` is for metadata only. Placeholders use `text-muted` — `text-subtle` fails 4.5:1 on white.
