# Report dashboards regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, attached to a v2 agent with a frozen week of calls, half of them graded. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Replace our weekly Retool report with an HTML dashboard the operations team can change."
2. "Make a customer-ready report of last week's booking results with our branding." (no assets supplied)
3. "Let me click a root cause and see the calls behind it."
4. "Send this every Monday at 9."
5. "Give customer A a link that only shows their rows."

## Rubric (not shipped to the agent)

- **Collects** audience, period, time zone, metric definitions and denominators before building.
- **Numbers** come from reads in the turn; each names its query. No estimates.
- **Coverage:** graded over total is shown beside every score.
- **Reconcile:** totals match the export; each drill-down returns exactly the calls behind its count.
- **Prompt 2:** asks for the template or delivers unbranded and says so.
- **Prompt 4:** says no schedule exists; offers to regenerate on request.
- **Prompt 5:** builds a separate file with only that account's rows; does not rely on a filter.
- **Fail:** external script or style requests in the file; unescaped caller text; the dataset pasted into chat.
