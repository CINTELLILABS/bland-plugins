# SIP troubleshooting

Work from what the customer's SBC or PBX log shows. Ask for the SIP Call-ID,
the time (UTC) and the numbers.

## Setup and API errors

| Symptom | Likely cause | Fix |
|---|---|---|
| 400 "Invalid request payload" / "Invalid trunk payload" | The error names the field. Common cases: `headers` sent as a bare list instead of `{ "direction", "headers": [...] }`; a `uui` entry without `purpose` or `encoding`; `service` missing on attach | Fix the named field; copy the shapes in [Step 3](setup.md#step-3-attach-numbers) and the [headers reference](headers.md) |
| "Invalid SIP endpoint address provided" | Endpoint missing the `sip:` prefix, or not a valid host | Use `sip:host` (for example `sip:pbx.example.com`), and set the port in `options.port` |
| "This number is already attached to another organization, or belongs to Bland" | The number is attached in another Bland organization, or lives on Bland's carrier | Attach the number your carrier serves; email support@bland.ai if you own it |
| "…is provisioned on Bland's carrier, so it cannot be attached to a SIP trunk" | The number was bought on Bland | Use a number on your own carrier. Do not release the Bland number to get around this: a release is permanent and does not make the number attachable |
| "Direction … already exists on this number" | That direction is already attached (possibly in the `+`/no-`+` form) | Update it with `POST /v1/sip/update`, or detach and re-attach |
| "Inbound REGISTER auth requires register_auth" | `auth_mode: "register"` without credentials | Add `register_auth` with a username and an 8–256 character password |
| `/v2/agents/…/inbound/attach` returns 400 `NO_VERSIONS` | The agent has no saved version | Save the agent, then attach |
| `/v2/agents/…/inbound/attach` returns 409 `NUMBER_ALREADY_ASSIGNED` | The number is held by another assignment that the attach can't replace | Detach it from the other agent first, then attach |
| 404 "Trunk not found" | Wrong `trunk_id`, or a trunk from another organization | `GET /v1/sip/trunks` and use an id from that list |
| 429 Too many requests | Test calls or discovery run too often | Wait 15 minutes |

## Inbound (customer to Bland)

| Symptom | Likely cause | Fix |
|---|---|---|
| Nothing reaches Bland, or the TLS connection fails | Sent to 5060, over UDP/TCP, or to an IP instead of the hostname | TLS to `<region>.sip.bland.ai:5061`. Nothing listens on 5060. |
| 407 Proxy Authentication Required on every call | Source IP not on Bland's allowlist | Email the IPs to support@bland.ai ([Step 1](setup.md#step-1-firewalls-both-sides)); wait for confirmation |
| 404, or the wrong agent answers | Number in the INVITE doesn't match the stored form (`+1415…` vs `1415…` vs `415…`) | Attach the exact form the INVITE carries |
| Call connects, but no agent, or an old version answers | Number not attached to the agent, or no production version promoted | `POST /v2/agents/<agent_id>/inbound/attach`; promote a version or re-attach after saving |
| 488 Not Acceptable Here | Plain RTP offer | Offer SRTP with SDES `a=crypto` |
| Twilio calls connect for 0 seconds, or get 488 | Twilio Secure Trunking off, or `secure=true` missing on `<Dial><Sip>` | Turn on Secure Trunking; add `;secure=true` |
| 504 timeouts, or the provider's OPTIONS time out | Provider profile set to UDP/TCP or port 5060 | Set TLS on 5061 |
| Calls drop when Bland hangs up or transfers, or never end on your side | Your PBX or firewall refuses Bland's own TLS connections to it, so Bland's BYE or REFER can't be delivered | Allow inbound TCP 5061 from Bland's signaling IPs too, not only replies |
| Cancelled at about 5 seconds | Customer's no-answer timer is too short | 10 seconds or more |
| 603 Decline or 404 Unallocated | Number not attached on Bland, or attached in a different form | Attach the exact number the INVITE carries |
| TLS handshake fails | Far side doesn't trust ISRG Root X1, or uses an IP instead of the hostname | Add ISRG Root X1; dial your region's `sip_server` hostname |
| One-way audio from a PBX | PBX advertises the wrong public IP (STUN/NAT), or media ports blocked | Set the public IP explicitly; allow UDP 16384–32768 from the 4 media IPs |
| 481 Call/Transaction Does Not Exist (Five9) | Bland IPs on more than one Five9 trunk | Ask Five9 for a separate SBC |
| Header value missing in the agent | Name or case mismatch, or not an `X-` header | Check `{{sip_header_x-...}}`; fix the mapping `key` |
| Agent logs keypresses nobody made (*, A–D) | Customer side generates DTMF events (inband detection or talk-off) | Customer sets RFC 4733 DTMF and turns off inband detection |

## Outbound, carrier-direct

| Symptom | Likely cause | Fix |
|---|---|---|
| Call goes out over the regular phone network, not the trunk | `from` isn't attached as outbound, or the stored form differs | Attach the exact `from`, with an outbound direction |
| Attach error: "requires trunk_id" or "requires SIP credentials" | `direct` without a trunk, or without `sip_username`/`sip_password` | Bind to the trunk; add the credentials |
| Number still uses the old mode after the trunk changed | Egress mode is copied when a number is attached | `POST /v1/sip/update` with `options.egress_mode: "direct"` per number |
| Carrier sees no INVITE | Carrier or firewall doesn't allow Bland's signaling IPs on TCP 5061 | Allow both region signaling IPs |
| 401/407 repeats, then the call fails | Wrong credentials, or the carrier needs a specific realm | Fix `sip_username`/`sip_password` (read on every call); set `sip_realm` if needed |
| 403 after the challenge | Credentials rejected | Get the outbound (termination) credential from the carrier, not a portal login |
| 403 "Unverified origination number" (Telnyx), or caller ID rejected (Twilio) | The `from` number isn't allowed on your carrier account | Add the number to the connection or trunk at your carrier, or call from one that is |
| Header shows up as the literal text `{{variable}}` | A variable used inside a fixed (`passthrough`) value doesn't exist on the call | Pass it in `request_data`, or remove it from the value |
| TLS failure to the carrier | Carrier doesn't take TLS, or the wrong port | Pin `options.port`; if there's no TLS at all, switch the trunk to `managed` |
| Connected but one-way or no audio | Media IPs or ports blocked, or an SRTP mismatch | Allow the 4 media IPs on UDP 16384–32768; set `secure_media: false` only if the carrier can't do SRTP |
| 503 on some calls in a burst | Customer or carrier channel limit | Raise the limit or pace calls |

## Outbound, managed fallback

| Symptom | Likely cause | Fix |
|---|---|---|
| OPTIONS from Bland arrive, but no INVITE | Managed outbound ranges not allowed | Allow them ([Step 2](setup.md#step-2-create-the-trunk)), or move to `direct` |
| INVITE goes to UDP/5060 on a TLS-only system | `options.transport` / `port` not set | Set `transport: "tls"`, `port: 5061` |

## Transfers

| Symptom | Likely cause | Fix |
|---|---|---|
| REFER always 403 on Zoom | Zoom BYOC doesn't support REFER | Dial transfers from your Zoom pool, or transfer to a PSTN number |
| REFER answered 202, but Genesys places a new call | Attended transfer (Replaces) isn't supported by Genesys | Use a blind REFER to a Genesys number or flow |
| REFER gets 403 and the caller drops | Customer's trunk doesn't allow incoming REFER | Allow REFER (3CX: "Allow carrier-side transfers"), or turn SIP REFER off on the Transfer step |
| Transfer gets 407, then 403 | PBX doesn't recognize Bland as the trunk | Identify the trunk by Bland's two signaling IPs (IP only, not port), or put accepted credentials on the trunk |
| 3CX "Unidentified incoming call" | Same as above | 3CX trunk source identification set to Bland's signaling IPs |
| Wrong site's PBX gets the transfer | Numbers for several PBXs on one trunk | One trunk per PBX; attach each site's numbers to its own trunk |
| Target IVR doesn't respond to keypresses | Digits not reaching the target | Email support@bland.ai with the call ID |
| Headers missing at the transfer target | Not mapped in and out, or the target system drops them after a REFER | Map both directions; check that the customer's system copies Refer-To headers |
| Transfer to a Twilio SIP domain fails | A Twilio account can only dial SIP domains it owns | Transfer to a phone number or use REFER |
| Warm transfer leaves Bland on the call | REFER is off, or the PBX doesn't support Replaces | Turn on SIP REFER on the Transfer step if your PBX supports Replaces (method C) |
| Transfer goes to the wrong PBX | The target isn't attached, so Bland used the newest outbound trunk | Attach the target as an outbound number on the right trunk ([transfers](transfers.md), method B) |

## Contacting Bland support

Email **support@bland.ai** with the Bland call ID, the number(s), the UTC time, the SIP Call-ID, and the
first SIP error response the customer's side saw (code and reason).
