# Verification gate

Tool calls succeeding is not evidence. The baseline failure — two paragraphs overlapping by 22px, a badge label stuck to the top edge — was produced by calls that all returned success.

Run the gate in order. Do not skip to the report.

## 1. Screenshot

```text
screenshot {ids:[<screenFrameId>], maxSize:1600}
```

Look at the image and answer:

- Does any text overlap another text or a border?
- Is any text clipped at the bottom of its box?
- Are button labels vertically centered, and do buttons in one row share a height?
- Is the badge label centered in its shape?
- Does the right edge of the content line up across sections?
- Is anything outside the card that should be inside it?
- Are any sections white that should be canvas/surface?

If any answer is wrong, fix and screenshot again. One screenshot per fix cycle.

## 2. Bounds check

Run it **twice** when the page holds more than one top-level frame: once rooted at each screen, and once rooted at the **page**. The second walk is the one that catches what a per-frame walk cannot: two screens left at the same (0,0), a responsive set that never got laid out, an equal-width board of sheets stacked on top of each other.

```js
// page-level siblings: every pair must be disjoint
const page = await tools.figcraft.get_node({ id: PAGE_ID, depth: 1 });
const kids = (page.children || []).map(c => ({ n: c.name, b: c.absoluteBounds }));
for (let i = 0; i < kids.length; i++) {
  for (let j = i + 1; j < kids.length; j++) {
    const a = kids[i].b, b = kids[j].b;
    const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
    if (ox > 1 && oy > 1) problems.push({
      parent: page.name, a: kids[i].n, b: kids[j].n,
      overlap: Math.round(Math.min(ox, oy))
    });
  }
}
```

A page with a single frame needs only the first walk. A page with several needs both, and the page walk comes **first**: laying out after building is a rebuild, not a fix.

Walk the page, not only the screen. `_components` is a page: its masters are top-level siblings and follow the same rule. A library page needs its own grid decided before the second master is created, or the sets pile up at a single point.

**The reparent trap.** `node.reparent {ids, parent}` moves a layer into an auto-layout parent and **re-flows it** - a deliberate corner placement becomes the next item in the stack. To keep a chosen position inside an auto-layout parent, set `absolute:true` and the `x`/`y` **in the same call**. `absolute` set on its own is accepted and changes nothing.

The subtree walk for one screen follows:

`get_node` returns `absoluteBounds`, `layout` and `sizing` per node. Read the **screen subtree**, not the document: `get_node {id:<screenFrameId>, depth:5, fields:["name","type","absoluteBounds","layout","sizing"]}`, then run one script. The command `node.get` takes `{id, fields?, outline?}` only — no `ids`, no `depth` — so a subtree read is the tool, not the command. `layout` is an **object** (`{mode:"horizontal"}`), not a string — comparing it to `"horizontal"` silently skips the check. Five fields is the budget: drop `name` and the report prints `undefined`, drop `type` and the instance-parity checks evaluate false and pass vacuously.

```js
const root = await tools.figcraft.get_node({ id: SCREEN_FRAME_ID, depth: 5 });
const problems = [];

function modeOf(node) {
  return typeof node.layout === "string" ? node.layout : node.layout?.mode;
}

function walk(node) {
  const kids = node.children || [];
  const mode = modeOf(node);

  if (mode && kids.length > 1) {
    if (mode === "grid") {
      // Grid: every pair must be disjoint.
      for (let i = 0; i < kids.length; i++) {
        for (let j = i + 1; j < kids.length; j++) {
          const a = kids[i].absoluteBounds, b = kids[j].absoluteBounds;
          const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
          if (ox > 1 && oy > 1) {
            problems.push({ parent: node.name, a: kids[i].name, b: kids[j].name, overlap: Math.round(Math.min(ox, oy)) });
          }
        }
      }
    } else {
      const horizontal = mode === "horizontal";
      const sorted = [...kids].sort((a, b) =>
        horizontal
          ? a.absoluteBounds.x - b.absoluteBounds.x
          : a.absoluteBounds.y - b.absoluteBounds.y
      );
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1].absoluteBounds;
        const cur = sorted[i].absoluteBounds;
        const overlap = horizontal
          ? prev.x + prev.width - cur.x
          : prev.y + prev.height - cur.y;
        if (overlap > 1) {
          problems.push({
            parent: node.name,
            a: sorted[i - 1].name,
            b: sorted[i].name,
            overlap: Math.round(overlap)
          });
        }
      }
      if (horizontal) {
        // Height/width parity only makes sense for action rows (all instances).
        // A row mixing a 120px Stamp badge with text is intentionally uneven.
        const allInstances = kids.every(k => k.type === "INSTANCE");
        if (allInstances) {
          const heights = kids.map(k => k.absoluteBounds.height);
          const hSpread = Math.max(...heights) - Math.min(...heights);
          if (hSpread > 1) {
            problems.push({ parent: node.name, rowHeightSpread: Math.round(hSpread) });
          }
          const allFill = kids.every(k => k.sizing?.horizontal === "fill");
          const widths = kids.map(k => k.absoluteBounds.width);
          const wSpread = Math.max(...widths) - Math.min(...widths);
          if (allFill && wSpread > 2) {
            problems.push({ parent: node.name, rowWidthSpread: Math.round(wSpread) });
          }
        }
      }
    }
  }
  kids.forEach(walk);
}

walk(root);
return problems;
```

Pass: `problems` is empty. An overlap or height spread larger than 1px is a defect; a width split larger than 2px in a `fill` action row is a defect. A mixed row (Stamp badge + text) is exempt.

Also check:

- **Manual positioning:** if a frame has `layout`, its children must have been created without `x`/`y`. If unsure, rebuild the frame with `create_node` + `children`.
- **Clipped text:** `textAutoResize:"none"` with a height smaller than its content. Text boxes must be `textAutoResize:"height"` unless truncation is intentional.
- **Centering:** a text layer inside a fixed box should have its `absoluteBounds` center within 1px of the box center. If not, put it in an auto-layout frame with `mainAlign`/`crossAlign` center instead of nudging `y`.
- **White default fills:** every frame has an explicit `fill` (`none` or a token). A literal `#FFFFFF` on a section is a defect.
- **Structure:** `node.find {type:"INSTANCE"}` returns more than zero; `component.list` shows the atoms; masters live on `_components`.

## 3. Audit

```text
design.audit {ids:[<screenFrameId>], preset:"strict"}
```

**Never `scope:"page"`.** Editing a master on `_components` makes that page current, so `scope:"page"` grades the component sets and never sees the screen. Always name the screen frame id.

Read `counts` and `findings`. Then, once:

```text
design.fix {ids:[<screenFrameId>], preset:"strict"}
design.audit {ids:[<screenFrameId>], preset:"strict"}
```

`design.fix` repairs the fixable rules (spacing, radii, type, some contrast). Re-audit after it — a fix can expose the next finding.

**Pass:** `counts.high === 0 && counts.medium === 0`, or every survivor is named with a concrete reason in the report.

Common findings and what to do:

| Finding | Fix |
|---|---|
| Off-grid spacing | Snap `gap`/`padding` to the 4px scale (4/8/12/16/20/24/32/40/48) |
| Too many radii | Use the scale; one radius per component class |
| More than five font sizes | Collapse to the page's five-size budget |
| Heading weight 700 | Use 600 for headings |
| Low contrast | Use `text-muted` instead of `text-subtle`, or add an `on-*` token |
| `color.border-opacity` | Decorative borders use `border-default` (8% ink); interactive ones use `border-strong` |
| Raw color | Bind to `HB/Color` |
| Unnamed layers | Rename to role/utility class |
| Duplicate components | Keep one main, replace copies with instances |

**Re-screenshot after `design.fix`.** It can set a stroke's paint opacity to 8%; if the token already carries alpha (`border-default` is `#1F1B1614`), the result compounds below 1% and the edge vanishes. Re-apply the token (or set stroke opacity back to 1) and keep the `color.border-opacity` finding as a justified low. Do not disable the rule.

Do not disable a rule to make the audit pass. `design.configure {disabled:[...]}` is for rules that genuinely do not apply, and each one must be listed in the report.

## 4. Gate

```text
design.assert {ids:[<screenFrameId>], preset:"strict", failOn:"medium", minScore:80}
```

A failing assert **throws** (`design review failed: score ..., N finding(s) at high or above`) — catch the error and report the message. A throw is the gate doing its job, not a broken call. If the score is below 80, fix the highest-severity findings and rerun. If a finding is unfixable, lower `failOn` only after documenting why, and say so.

## 5. Dark mode

Set the mode on the **page**, not the screen frame: component masters and every instance on the page must switch together. A frame-level mode leaves masters in Light and produces false contrast failures.

```text
variable.setMode {ids:[<pageId>], collection:"HB/Color", mode:"Dark"}
screenshot {ids:[<screenFrameId>]}
design.audit {ids:[<screenFrameId>], preset:"strict", modes:{"HB/Color":"Dark"}}
variable.setMode {ids:[<pageId>], collection:"HB/Color", mode:"Light"}
```

Check the same list as step 1, plus: surfaces separate from the canvas, borders visible, accent text readable. Dark mode is a second design, not a filter.

## 6. Report

State evidence, not adjectives. Template:

```text
Built: <screen> — <sections>
Tokens: HB/Color (Light + Dark), <n> variables
  | class | var | light | dark |
Components: Button (4 variants), Badge (4), Input (4), Divider
Verified:
  - screenshot: inspected, no overlap/clipping, buttons equal height
  - bounds: 0 overlaps, 0 height spreads, 0 width spreads >2px (get_node depth 5 of the screen)
  - root: 1920×1013 hug, 0 clipped
  - audit: score <n>, 0 high, 0 medium, <n> low (<reason>)
  - assert: pass | throw (<message>) (failOn medium, minScore 80)
  - dark mode: page-level switch, inspected, contrast checked
Cost: <calls> calls, <kb> KB read, <n> rejected/retried, <n> inspect_document, 0 unfiltered list_commands
Exceptions: <none | rule + reason>
```

If you cannot fill a line, the gate is not finished.

## Failure signs

- "The calls succeeded, so it's done." — Success is not appearance.
- "The screenshot looks fine at a glance." — Zoom in on text blocks and buttons.
- "The audit is too strict." — Fix the fixable; justify the rest.
- "I'll verify at the end." — Verify each section, then the page. Overlap found late is expensive.
- "The overlap is only a few pixels." — 22px of overlap is the baseline bug. One pixel is the tolerance.
- "The buttons look fine." — Check widths and heights as numbers; the eye forgives 2px.
