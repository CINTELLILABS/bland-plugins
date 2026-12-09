# Document content format

The builder accepts UTF-8 JSON. Text fields are escaped, so write ordinary text without HTML markup. A text field can also be a list of strings and link objects, for example:

```json
["Read the ", {"text": "walkthrough", "url": "https://example.com/guide"}, " before starting."]
```

Links accept `https`, `http`, and `mailto`. Use actual requested or verified destinations. Newlines in text become line breaks.

## Document and pages

```json
{
  "title": "Document title",
  "eyebrow": "Customer guide",
  "footer": "Confidential",
  "pages": [
    {
      "title": "Main title\nwith an intentional line break",
      "layout": "standard",
      "blocks": []
    }
  ]
}
```

`title` and a nonempty `pages` list are required. Document `eyebrow` is optional. A page can override `eyebrow`; `layout` defaults to `standard`. `summary` applies the larger title used on the reference Terms page. `footer` defaults to `Confidential`. Numbering follows the page array automatically.

## Blocks

- `paragraph`: `text`, optional `lead: true` for an 18 px introduction.
- `section`: `title`, `paragraphs` list, optional `rule: true` for a top divider.
- `numbered`: `title`, `items` list, each with `title`, `paragraphs`, optional `number`. Item numbers default to 01, 02, etc. The section includes a top divider.
- `deadline`: `label`, `value`, optional `note`. The reference uses Complete by / a date / End of day. It can also present an owner or other short label/value pair.
- `metrics`: exactly two `items`, each with `value`, `title`, `text`, optional `qualifier`. Large values sit above a title and explanatory text.
- `rows`: `title`, `items`, each with `title` and `text`. Short labels occupy a 151 px left column; explanatory copy fills the right. Suitable for instructions, feedback, or a walkthrough link.

Every text field supports the inline link format. `paragraphs` is a list of text fields, so one linked paragraph is itself a list.

Keep pages explicitly authored. The builder does not guess pagination or shrink content. The PDF helper rejects overflow or less than 20 px of clearance above the footer. Edit, redistribute, or add pages within the user's constraints, then render again.

Build from the skill directory with `node scripts/build_document.cjs /workspace/report.json --output /workspace/report.html`. Add `--force` to revise an existing output.
