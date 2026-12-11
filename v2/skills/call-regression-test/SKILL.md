---
name: call-regression-test
description: Use when a bad production call should become a repeatable test ("take this failed call and give me a test I can run against every new build", "turn this call into a regression test", "replay this call against the fix", "make test cases from these calls"). Extracts the caller turns, tool responses and expected result from one call, swaps in synthetic identities and saved tool responses, and proves the test fails on the broken behavior and passes on the fix, twice.
---

# Turn a bad call into a regression test

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

The output is a test case that fails for the right reason and can run again
without touching a real customer record. Scenario routes belong to
[v2-testing](../v2-testing/SKILL.md). No fetch scripts or route searches.

## Collect first

The call id, what should have happened, and the agent version that handled
the call.

## Workflow

Budget: the call and its evidence, one scenario create, two runs before the
fix, two after.

1. **Extract.** Read the call and its
   [evidence](../call-analysis/references/retrieval.md#evidence-for-one-call):
   the entry route, the caller turns that mattered, each tool response, the
   version, and the turn where it went wrong.
2. **Make it synthetic.** Replace names, numbers and account ids with
   invented ones. Keep the structure of the request data.
3. **Create the case.** `call_bland_api` POST `/v1/agent-testing/scenarios`
   with `source_call_ids` and the generated `tester_persona_prompt`
   ([test cases from calls](../evaluations/references/api.md#test-cases-from-calls)).
   Give the persona every fact the flow can ask for.
4. **Pin the tool responses.** Put the responses from the call in
   `metadata.tool_fixtures`, so the run replays them and consumes no real
   record ([mock settings](../v2-migration/references/outcomes-v1.md#mock-every-scenarios-tools)).
5. **Write the pass condition** as required assertions an engineer can read:
   the outcome, and the step or tool that must be reached
   ([simulations](../v2-testing/references/simulations.md)).
6. **Reproduce.** Run it before the fix is saved. It must fail at the same
   turn as the call. A platform simulation runs the latest saved version.
   The [pathway chat API](../v2-testing/references/probes.md#pathway-chat-api-turn-by-turn-from-an-external-driver)
   can pin an older `agent_version`, but it has no scenario, so the fixtures
   do not apply: tools and webhooks run for real. Use it only when every
   tool on the path is read-only or points at a sandbox, after a confirm.
   Otherwise stop: say a safe baseline cannot be run, and keep the original
   call as the failing evidence.
7. **Prove the fix.** Save the candidate, run again, and grade on the engine
   trace, not judge prose.
8. **Repeat.** Run once more. Same result, no new real record.
9. **Hand over** the scenario id, the original call id, each run id, the
   version each run used, and the pass condition.

## Acceptance check

The test reproduces the failure on the broken version, passes on the
candidate fix, and gives the same result on a second run without consuming
another real customer record.

## Confirm before

Each run bills a simulation. A run without mock settings calls the customer's
real systems: name every write first.

## Refusals and limits

- 409 on regenerate: the call is still finishing. Wait about ten minutes.
- A failure that needs audio (barge-in, silence, latency) is not reproduced
  by a text run. Say so and use [voice testing](../v2-testing/references/voice.md).
- A test that passes on the broken version proves nothing. Fix the test.

## Do not

- Keep real caller data in the persona, request data or fixtures.
- Call it a regression test before it has failed once for the right reason.
- Loosen an assertion to get green.
