---
name: bland-branded-document
description: Produce Bland-branded portrait PDF reports, performance reviews, investigation briefs and customer handouts. Use for a written report or PDF. For a requested slide presentation use bland-branded-deck.
---

# Bland branded document

Use the supplied portrait brief treatment for the customer's report. For a performance review, use the [analytics workflow](../analytics-reporting/SKILL.md) to establish the facts first. Lead with the decision or finding, show the measured comparison and its denominator, then explain the observed cause, tested fix and limits where evidence supports them.

Use the white US Letter master, 64 px side margins, 60 px top margin, Geist body, Geist Mono labels, thin rules and the original 20 px Bland logo. The footer shows Confidential and the page number. Let the evidence determine the sections and length. The two-column metrics block works for a paired comparison. For a trend or flow, add a directly labeled figure based on the same measured rows and keep its values selectable. Give each figure a comparison period and units.

Write the verified content as JSON using the [content format](references/content-format.md). Keep JSON and HTML in the authorized workspace for revisions. Run the following with the installed skill directory as the working directory and absolute paths to the task files.

    node scripts/build_document.cjs /workspace/report.json --output /workspace/report.html
Export with a trusted host installation of Playwright and Chromium. Set `NODE_PATH` for this command to the absolute `node_modules` directory that contains the host’s Playwright package. The helper runs from the plugin cache, which can be separate from that installation.

    NODE_PATH=/absolute/path/to/renderer/node_modules node scripts/export_pdf.cjs /workspace/report.html /workspace/report.pdf

If you manage the renderer and need to provision it, install the pinned package in a dedicated directory and install its matching Chromium. Use that directory’s `node_modules` path above.

    npm install --prefix /absolute/path/to/renderer --save-exact playwright@1.60.0
    /absolute/path/to/renderer/node_modules/.bin/playwright install chromium

The builder embeds the fonts and logo and escapes content. Inspect the rendered pages, footer clearance, links, evidence labels and totals. For Slack, use the authorized PDF attachment tool with its supported inputs. A saved workspace file and a confirmed Slack upload are separate outcomes.
