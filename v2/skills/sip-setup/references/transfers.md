# SIP transfers

Add a **Transfer** step to the agent in the agent editor. These are its SIP
settings, with the field names the agent's saved configuration uses:

| Setting | Field | Meaning |
|---|---|---|
| Transfer number | `transferNumber` | The target. Use a bare extension (`8000`) or number (`+18885550100`); Bland adds the trunk host itself. A full `sip:5200@pbx.example.com` also works for method B, if the host is your trunk's. |
| Target type | `transferTargetType` | `"did"` for anything reached over your SIP trunk (extensions, and numbers your PBX or carrier routes). `"phone"` (the default) for an ordinary phone number. |
| SIP REFER | `enableSipRefer` | Cold transfer: hand the call back with REFER (method A). Warm transfer: attended transfer with REFER + Replaces (method C). |
| Warm transfer | `warmTransfer.enabled` | Bland's assistant calls the target first, briefs them, then connects the caller |

Pick one of these:

| You want | Transfer step settings | What happens | Caller ID the target sees | Headers carried |
|---|---|---|---|---|
| **A. Cold transfer, hand the call back to your system** | REFER on; target as your system routes it: an extension (`8000`, no `+`) or `+1…` | Bland sends REFER to the trunk the call came in on, as `Refer-To: sip:<target>@<that trunk's host>`. Your system places the new call and Bland drops off. | The original caller | Mapped outbound headers ride the Refer-To URI. Your system has to copy them onto its new call. |
| **B. Bland dials your PBX or carrier** (warm, or cold without REFER) | REFER off; target type SIP/DID; target `5200`, `+1…`, or a full `sip:5200@pbx.example.com` | Bland dials `sip:<target>@<trunk host>` from its region signaling IPs, using the trunk's credentials and transport | Bland's number unless the PBX uses the `X-Original-*` headers | Yes, mapped outbound headers |
| **C. Warm transfer handed to your PBX (attended REFER)** | warm transfer on; REFER on; target type SIP/DID | Bland dials the target at your PBX over your trunk, briefs them, then sends REFER with Replaces so your PBX joins the caller and the target and Bland drops off | The original caller | Yes, on the consult leg |
| **D. Transfer to an ordinary phone number** | target type phone; target `+1…` | Bland calls it over its own phone carrier, like any call | Per the step's caller-ID setting | **None.** SIP headers don't cross the phone network. |

Rules:
- **A needs** the inbound number attached with a `trunk_id`, and your system
  must accept REFER (3CX: "Allow carrier-side transfers"; Genesys: "Take Back
  and Transfer"; Twilio: "Call Transfer (SIP REFER)"). **A refused REFER
  disconnects the caller**, with no fallback, so make one test transfer before
  going live. REFER only applies
  to calls that came in over your trunk.
- **C needs** your PBX to support REFER with Replaces (RFC 3891). Genesys Cloud
  doesn't, so use A there. Without REFER, a warm transfer is method B and
  Bland stays on the call.
- **B picks a trunk like this:** if the target is attached as an `outbound`
  number, its trunk is used. If not, Bland uses the org's most recently created
  outbound SIP number's trunk. **With more than one trunk, attach every transfer
  target** (for example extension `8000`) as an outbound number on the right
  trunk, so the leg always reaches the right PBX.
- **B legs to your trunk's host** always go out over TLS: the trunk's
  `options.port` if set, otherwise SRV, otherwise 5061. SRTP is on unless the
  trunk sets `options.secure_media: false`. This doesn't depend on
  `egress_mode`.
- **Attaching a transfer target** only tells Bland how to route it. It
  doesn't have to be your own number, but it can't be a number on Bland's
  carrier or one another Bland organization has attached.
- **B needs** your PBX to recognize Bland by both signaling IPs, matching on IP
  only (the TLS source port changes). If it still challenges with 401/407, put
  credentials it accepts in the trunk's `options.sip_username` and
  `sip_password`.
- **To keep headers on a transfer to a phone number**, route it through your
  carrier. Attach that number as an `outbound` number on your carrier trunk and
  use B. Your carrier then places the call, though most headers still won't
  reach a regular phone.
- **Headers on transfers** come from the target's own outbound mapping if it
  has one. Otherwise they come from the trunk's outbound mapping.
