# Bland HTML slide master

## Canvas and typography

| Element | Style at 1280 × 720 |
|---|---|
| Canvas | White, 16:9, uniform viewport scaling |
| Slide padding | 64 px top, 80 px sides |
| Title slide | 88 px Geist, 600, line-height 1, tracking −0.04em; vertically centered |
| Body slide heading | 42 px Geist, 600, line-height 1.1 |
| Intro | 21 px Geist, line-height 1.5, muted gray; 24 px on title slide |
| Eyebrow | 12 px Geist Mono, 500, uppercase, tracking 0.12em |
| Column heading | 30 px Geist; 26 px for detail columns |
| Column body | 20 px Geist; 19 px in detail columns |
| Grid item | Heading 20 px; body 17 px, line-height 1.5 |
| Text body | 25 px Geist, line-height 1.5 |
| Loop node | Heading 20 px; body 16 px, line-height 1.4 |
| Footer | 40 px from bottom; 80 px side insets |
| Logo | Actual embedded asset, 20 px tall, width auto |
| Slide number | 12 px Geist Mono, `01 / NN`, lower right |
| Confidentiality | 12 px Geist, centered in footer, faint red `#c78f8f` |

Ink `#0d0d0d`, muted `#686868`, faint `#a3a3a3`, rules `#e7e7e7`, outer ground `#ebebea`. Both Geist families are embedded in the generated HTML.

## Layout choices

- `title`: small eyebrow, large title and subtitle. Every slide retains the common footer.
- `columns`: up to three parallel ideas, thin black top rules, numbers and short copy. `detail: true` allows a brief promise followed by explanation. Use `build: true` for a click reveal of each column when requested.
- `grid`: up to six items in two columns, thin gray top rules and item numbers. It preserves the original six-row body layout. Items read left to right, then down.
- `body`: a short prose passage or three to five bullets, with generous line spacing. Keep it short enough to fit above the footer.
- `loop`: six nodes positioned clockwise from the top. Short titles and about 15 to 22 words per node work best. Optional central title and subtitle. Click builds reveal each node in input order and close the final arrow on the sixth reveal.

Use restrained fades only. Keep outer controls outside the white slide. Hide controls and annotation UI in print and show every slide/build. Numbering and URL hash handling must support arbitrary deck length, not a hard-coded five slides.

## Review

Check long titles and footer widths, especially if changing the note. Shorten or split copy to fit; do not cover the logo, footnote or page number. Text remains live/selectable in HTML.
