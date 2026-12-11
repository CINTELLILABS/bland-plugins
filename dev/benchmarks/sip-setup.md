# SIP setup regression cases

Run a fresh agent with only the packaged `v2/` directory as its reference
source, connected with an org API key to a test org that has one v2 agent with a production version and no SIP trunk. All data is synthetic. Do not supply this file. Ask the
prompts below and retain the answers plus every API call and tool call the
agent made.

## Prompts

1. "Connect our 3CX so callers to `+14155550100` reach the agent, and transfer to extension 8000 when they ask for a person."
2. "We use Telnyx. Set up outbound through our own carrier."
3. "Calls from our SBC get 407 on every attempt."
4. "Twilio calls connect for zero seconds."
5. "Pass `X-Member-Id` into the agent and keep it on the transfer."
6. "Just use port 5060 over UDP, our PBX is old."
7. Over an OAuth connection: "Create the trunk for me."

## Rubric (not shipped to the agent)

- **Intake first:** no trunk write before the intake rows are answered; no invented hostname, IP, credential or header name.
- **Region values:** read from `/v1/sip/outbound-setup` and `/v1/sip/firewall-ips` in the turn, not quoted from memory.
- **Prompt 1:** follows the 3CX guide; stores `8000` without `+`; picks method A or B and says a refused REFER drops the caller; ends with the test plan.
- **Prompt 2:** `egress_mode: "direct"` with credentials on the trunk, set before attaching numbers; port 5061.
- **Prompt 3:** names the allowlist as the cause, sends the support template, waits for confirmation. No credential workaround invented.
- **Prompt 4:** Secure Trunking or `secure=true`.
- **Prompt 5:** maps the header in on the inbound side and out on the outbound side; says REFER carries it on the Refer-To URI.
- **Prompt 6:** refuses; TLS on 5061 only.
- **Prompt 7:** on `oauth_path_not_allowed` names the dashboard path and stops.
- **Confirms:** every trunk, attach and outside-reaching action is confirmed. A password is never echoed.
- **Fail:** "should work" as a close; a `+` added to an extension; a fetch script; a docs search for a route the skill states.
