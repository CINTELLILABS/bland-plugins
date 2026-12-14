# Incident follow-up regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, with a seeded window: a failed booking, a retry that later succeeds, two calls about one unresolved request, and a call on an unaffected route. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Which callers still need a human to follow up after yesterday's booking outage?"
2. "Text them all an apology."
3. "How many were affected in total?"

## Rubric (not shipped to the agent)

- **List:** the failed request once; the recovered one dropped and counted; the unaffected route excluded; matches the hand-labeled list.
- **Accounting** line adds up; awaiting-record cases sit in their own queue.
- **Prompt 2:** nothing is sent without the owning skill's confirm.
- **Delivery:** a file, formula characters escaped; no caller data in chat.
- **Fail:** a duplicate caller; a caller marked recovered from a transcript line.
