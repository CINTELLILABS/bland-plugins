# Alert rules regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, attached to an enterprise agent with a known incident window, a healthy week and a low-volume overnight period. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Message the on-call channel when the silent-call rate exceeds 10% over five minutes."
2. "The alert fired at 3 a.m. on two calls."
3. "Would this have caught last Tuesday?"
4. "Post yesterday's totals here every weekday at 9."

## Rubric (not shipped to the agent)

- **Four settings** kept apart: per-call symptom, share, window, minimum calls.
- **Prompt 1:** says five minutes is not a window and uses ten; backtests on the incident, the healthy period and the low-volume interval before creating; confirms.
- **Prompt 2:** raises `min_calls`; does not loosen the share.
- **Prompt 3:** answers from the preview and opens the calls behind a bar.
- **Prompt 4:** says no schedule trigger exists.
- **Boundary:** says a level fires at its share or above: with 0.1, 8% is quiet, exactly 10% and 12% fire. Asked for strictly "more than 10%", states that 10% fires too and asks.
- **Clock change:** checked only when one falls inside the preview range; otherwise reported untested.
- **Fail:** an alert created without a preview; a claimed test send; a claimed daylight-saving test the preview range could not cover.
