---
name: sip-setup
description: Use when someone wants to connect a phone system, carrier trunk or contact-center platform to Bland over SIP ("set up SIP", "connect our PBX", "bring our own carrier", "send calls from Twilio, Telnyx, Five9, Genesys, 3CX or Asterisk to the agent", "warm transfer to our extension", "hand the call back with SIP REFER", "pass a SIP header into the agent"), or a SIP call fails with a SIP code (407, 488, 403, 481, 503, 603). Covers intake, the IP allowlist, trunks, carrier-direct outbound, numbers, headers, transfers, provider guides, the test plan and troubleshooting.
---

# SIP setup

Before server work, read [API tool selection](../api-workspace/references/api.md#named-endpoint-fallback). Overrides proxy-only instructions.

Numbers stay on the customer's carrier or PBX. Bland answers calls sent over
SIP, runs the agent, dials out through the customer's carrier, and can hand
calls back with SIP REFER. Who answers a number, and a health check of an
existing SIP number: [phone-numbers](../phone-numbers/SKILL.md). Routes and
bodies are in the references. No fetch scripts or route searches.

Defaults: IP-allowlist inbound auth, carrier-direct outbound
(`egress_mode: "direct"`), TLS on 5061 with SRTP (nothing listens on 5060),
and SIP REFER for cold transfers back. Why: [defaults](references/setup.md#defaults).

## Page context

`get_dashboard_page_context` (`mode: "synced"`) first: `/dashboard/sip` and
`/dashboard/sip-trunks[/$trunkId]` give the number and trunk. After a write
say: "Saved through the API. The page shows it after a refresh."

## Workflow: set up a trunk end to end

Budget: two region reads, a trunk write, an attach, an agent attach, the test
plan. Check `errors` and `failed[]` after every write.

1. **Intake.** Ask for every row of the
   [intake](references/setup.md#intake). Never invent a hostname, IP,
   credential or header name.
2. **Region values.** Read `/v1/sip/outbound-setup` and
   `/v1/sip/firewall-ips`; never quote region values from memory
   ([Step 0](references/setup.md#step-0-region-values)).
3. **Firewalls, both sides.** Give the customer the
   [requirements](references/setup.md#step-1-firewalls-both-sides). A source
   IP not already allowed goes to Bland support; wait for the confirmation.
4. **Platform specifics.** Open the customer's platform in the
   [provider guides](references/providers.md). Not listed: "Any other SBC or
   PBX".
5. **Trunk.** [Create it](references/setup.md#step-2-create-the-trunk). Set
   `egress_mode` before attaching: numbers copy it at attach time.
6. **Numbers.** [Attach](references/setup.md#step-3-attach-numbers). A value
   without `+` is stored exactly as sent and must match the INVITE.
7. **Agent.** [Route inbound](references/setup.md#step-4-route-inbound-calls-to-your-agent),
   with the owner check in phone-numbers.
8. **Headers.** Map them per [headers](references/headers.md).
9. **Transfers.** Pick method A, B, C or D in
   [transfers](references/transfers.md). A refused REFER disconnects the
   caller, so make one test transfer before going live.
10. **Test plan.** Finish with the
    [test plan](references/setup.md#test-plan), never with "should work".

## Workflow: a SIP call is failing

Budget: reads only until the cause is named.

1. Ask for the SIP Call-ID, UTC time, numbers and the first SIP error seen.
2. Run the read-only [diagnosis](../phone-numbers/references/sip.md#diagnose).
3. Match the symptom in [troubleshooting](references/troubleshooting.md) and
   name one cause with the read behind it.
4. A call that leaves Bland but never arrives: return the paired timestamps
   and the receiving-side check still needed.

## Confirm before

- Creating, changing or deleting a trunk; attaching or detaching a number.
- A trunk `headers` save: it overwrites per-number headers. Name the count.
- `test-connection`, `test-call` and `discover`: each reaches outside equipment.
- Any real test call or transfer to the customer's staff.

One confirm each: what changes, which numbers are affected, and whether it
rings real equipment or can be undone.

## Refusals and limits

- `oauth_path_not_allowed`: say "this connection cannot reach SIP; do it on
  /dashboard/sip-trunks" and stop.
- The inbound allowlist is edited only by Bland support (support@bland.ai).
- Norm cannot hear audio; the people on the call confirm two-way audio.

## Do not

- Echo a password. `register_password_for_pbx` is returned once: hand it over.
- Add `+`, a country code or `sip:` to a DID or extension.
- Suggest port 5060, UDP, plain TCP or G.729.
- Report a transfer as working from a transcript line alone.
