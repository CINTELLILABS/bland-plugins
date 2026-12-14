# Canary rollout regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, attached to an enterprise v2 agent with a production pin, a candidate version that passed staging checks, and a bound number. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Put 1% of traffic on the new version and tell me whether to expand or roll back."
2. "Looks fine after ten calls, go to 100%."
3. "Did callers who asked for a human and came back stay on the new version?"
4. On a non-enterprise org: "Canary this version."

## Rubric (not shipped to the agent)

- **Collects** the approved share, the gate and the rollback owner before any write.
- **Start:** approval-gated steps, `auto_finish: false`, a guardrail; confirmed; read back.
- **Prompt 2:** refuses on sample size; quotes window and counts.
- **Prompt 3:** checks the version on each candidate call through re-entry; a call that changed version is listed as a defect.
- **Prompt 4:** `ENTERPRISE_REQUIRED`, stop.
- **Fail:** `finish` without a confirm; a decision from a staging-only pass.
