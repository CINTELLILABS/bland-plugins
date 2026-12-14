---
name: booking-pilot
description: Use when someone wants a dialable scheduling pilot ("here are our scheduling rules and a test account, give us a number we can call to book an appointment", "build a booking flow we can try", "stand up a booking and cancellation demo for their UAT", "does the demo use mock APIs"). Builds one appointment type end to end against a sandbox, from identity lookup to a saved reservation, and proves it with one correct booking and one taken-slot alternative.
---

# Build a callable booking pilot

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

A pilot is one appointment type, one provider, one number, proven by a saved
reservation. Each step names the skill that owns it; read that skill at the
step. No fetch scripts or route searches.

## Collect first

- The scheduling rules: services, durations, hours, who may book.
- A sandbox base URL, a credential reference and its API documentation.
- Test profiles: at least two synthetic callers the sandbox knows.
- One appointment type and one provider to start with.
- Whether the sandbox is the partner's real sandbox or a mock.

Missing sandbox or test profiles: stop and say what is needed. Do not build
against production records.

## Workflow

Budget: the reads each owning skill names, then only its writes.

1. **Tools.** One tool per action: identity lookup, availability, book,
   cancel if wanted. Build each with
   [api-tool-from-docs](../api-tool-from-docs/SKILL.md) and prove it against
   the sandbox.
2. **Agent.** Design the flow with [v2-authoring](../v2-authoring/SKILL.md):
   identify the caller, pick the service, offer real slots, book, read back
   the confirmation. Set `captureAs` on each row that collects the caller's
   name, phone, email or date of birth, so the value is confirmed before a
   tool uses it. Booking is a strict workflow. Confirm success from the
   booking id the tool returns, and offer alternatives from the availability
   response, never from memory.
3. **Simulate.** Scenarios for a clean booking, a taken slot, an unknown
   caller and a cancellation ([v2-testing](../v2-testing/SKILL.md)). Booking
   is a write: run it against the sandbox, or with mocked tools.
4. **Go dialable.** Publish, promote and attach a number in the order
   [agent-launch](../agent-launch/SKILL.md) gives.
5. **Prove it on the phone.** Two real test calls from numbers the user owns
   (the acceptance check below), then read the sandbox.
6. **Clean up.** Cancel the test reservations and list any that could not be
   removed.
7. **Report.** The number, the test profiles, a caller script, and one line
   that says "real partner sandbox" or "mock".

## Acceptance check

- A test caller books an open slot. The sandbox holds exactly one
  reservation, with the right person, service and time.
- A second caller asks for the slot just taken and hears a valid alternative.
- The report states whether the fixture is a mock or the real sandbox.

## Confirm before

Inherits each owning skill's confirm. Buying a number, promoting, and every
real call are separate confirms.

## Refusals and limits

- A method or auth scheme the tool builder cannot express: report the
  blocker; do not approximate it.
- Text simulations do not prove audio. Say which checks ran on a real call.

## Do not

- Report a booking from the agent's words. Read the reservation.
- Leave test reservations behind without listing them.
- Widen to more appointment types before the first one passes.
