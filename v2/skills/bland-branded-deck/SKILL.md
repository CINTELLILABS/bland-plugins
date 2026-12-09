---
name: bland-branded-deck
description: Create a Bland-branded landscape presentation when the user asks for a deck, slides or an executive readout in slide format.
---

# Bland branded deck

Start from the verified material for this audience. For analytics use the [analytics workflow](../analytics-reporting/SKILL.md). A request for a written report or ordinary PDF uses the [portrait document master](../bland-branded-document/SKILL.md).

Use the supplied [slide master](references/design-system.md). Preserve the white 16:9 canvas, Geist typography, original Bland logo, thin rules, confidentiality footer and slide numbering. Write the slides as JSON using the [content format](references/content-format.md). Include the removable summary slide before the title with contents, purpose and the known presentation date or its status. Set its audience status from the actual contents and intended recipients.

From this skill directory, run the builder with task workspace paths.

    node scripts/build_deck.cjs /workspace/deck.json --output /workspace/deck.html

The master embeds fonts, branding and local navigation. It shares the brand assets installed with the document skill. Use click builds when requested. Check the title, feature layouts, densest slide, slide numbers and footer for clipping. For a requested PDF, print with the master's print styles and check that all built items appear on the corresponding slide. Keep sources with the authorized workspace and deliver through the available artifact tool.
