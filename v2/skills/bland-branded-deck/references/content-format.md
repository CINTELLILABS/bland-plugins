# Input for build_deck.cjs

Write UTF-8 JSON. All text values are escaped as plain text; HTML markup is not interpreted.

Top level:

- `title`: browser title, defaulting to the first slide's title.
- `footer`: shared confidentiality note, default `Confidential`. Use `Confidential • roadmap subject to change` for a roadmap.
- `slides`: nonempty ordered list.

Every slide:

- `layout`: `title`, `columns`, `grid`, `body` (default), or `loop`.
- `title`: required. Used in the heading, accessible label and slide navigation.
- `eyebrow`, `subtitle`: optional text.
- `build`: optional boolean, default false. Unsupported on the title slide. Adds one reveal per item, paragraph or bullet.
- `build_label`: optional singular label for controls, default `item` or `step` on a loop.

For the removable pre-title slide, use `layout: "summary"`, a `title`, an explicit boolean `customer_safe`, and three `items` with `title` and `text` for contents, purpose, and last presentation. The master renders a green chip when `customer_safe` is true and a red chip when false.

Layout fields:

| Layout | Content |
|---|---|
| `title` | Uses the shared title, eyebrow and subtitle. |
| `columns` | `items`: one to three objects with `title`, optional `text`, optional `bullets` list; `detail: true` also styles optional `promise` text. |
| `grid` | `items`: up to six objects with `title` and `text`. |
| `body` | `paragraphs`: list of short strings; `bullets`: list of strings. Either may be omitted. |
| `loop` | `items`: exactly six objects with `title` and `text`, clockwise from top; optional `center: {"title": "...", "subtitle": "..."}`. |

Build:

```bash
node <skill-directory>/scripts/build_deck.cjs deck.json --output deck.html
```

Append `--force` to regenerate an output already owned by this task. The output includes inline styles, navigation and logo. The builder uses only Node.js built-in modules.

The master and renderer can be extended for a requested layout. Prefer reusing the existing patterns and keeping the branded shell intact. Do not write user content back into the installed skill's reference assets.
