# SIP setup: API basics, intake and the steps

## Defaults

| | Default | Why |
|---|---|---|
| Inbound auth | **IP allowlist.** Major providers are already allowed; anything else is added by Bland support. | No credentials on the customer's side |
| Outbound | Carrier-direct (`egress_mode: "direct"`) with the carrier's digest credentials on the trunk | One set of Bland IPs to allow |
| Transport | TLS on 5061, SRTP media. Nothing listens on 5060. | The only thing Bland accepts |
| Cold transfer back | SIP REFER, when their system allows it | Their system keeps the caller's ID |

## API basics

- Reads go through `bland_api_get`; writes go through `call_bland_api` with
  `method`, `path` and `body`. Do not write fetch scripts.
- Every `/v1/sip` route needs an **organization** API key connection. Over an
  OAuth connection they answer `oauth_path_not_allowed`: say "this connection
  cannot reach SIP; do it on /dashboard/sip-trunks" and stop.
- Responses look like `{ "data": ..., "errors": null }`. A 400 response names
  the field that is wrong.
- The region is the `sip_server` returned by `GET /v1/sip/outbound-setup`
  (for example `us2.sip.bland.ai`).

## Words used in this guide

| Term | Meaning |
|---|---|
| Trunk | A saved connection on Bland to one carrier, PBX or SBC: its address, credentials and settings |
| Attach | Register a number (or extension) with Bland and bind it to a trunk |
| Inbound | Calls your system sends **to** Bland |
| Outbound | Calls Bland places **to** your system or carrier |
| Already allowed | Bland already accepts SIP from that provider's published IPs; you don't need to send IPs |
| Carrier-direct (`egress_mode: "direct"`) | Bland's own SIP servers dial your carrier and log in with your carrier credentials |
| Managed (`egress_mode: "managed"`, the default when unset) | Bland's upstream network dials your carrier, from a different set of IPs |
| REFER | A SIP message that asks your system to take the call back and connect it to someone else |

## Intake

| Ask for | Example | Used in |
|---|---|---|
| Directions | inbound, outbound, both | All steps |
| Carrier or PBX product | Bandwidth, Telnyx, Five9, 3CX, Asterisk | Step 1, [provider guides](providers.md) |
| **Public IPs their SIP is sent from** (SBC, PBX or the carrier's published ranges) | `203.0.113.10`, `198.51.100.0/24` | Step 1 (inbound allowlist) |
| **Outbound SIP endpoint at the carrier or PBX** | `sip:customer.auth.carrier.example` | Step 2 |
| **Digest username and password** that endpoint accepts for outbound calls | the outbound credential from their carrier portal | Step 2 |
| Does the carrier or PBX accept TLS? Port? | TLS 5061, or SRV | Step 2 |
| SRTP supported? | yes / plain RTP only | Step 2 |
| Numbers | `+14155550100`; or a DID or extension exactly as their INVITE carries it | Step 3 |
| Agent for inbound calls | `agent_id` of a Bland agent | Step 4 |
| Headers they send or want to receive | `X-Member-Id`, `User-to-User` | [headers](headers.md) |
| Transfer targets | an extension like `8000`, or a DID | [transfers](transfers.md) |
| Does their system allow incoming SIP REFER? | yes / no | [transfers](transfers.md) |
| Concurrent call limit on their side | 4, 30, unlimited | [Test plan](#test-plan) |

## Step 0: Region values

- `GET /v1/sip/outbound-setup` (sip_server, port)
- `GET /v1/sip/firewall-ips` (ip_addresses, ports)

| Region | SIP host | Signaling IPs (SIP/TLS 5061) | Media IPs (SRTP, UDP 16384–32768) |
|---|---|---|---|
| US | `us2.sip.bland.ai` | 35.82.60.77, 52.27.163.2 | 52.13.231.129, 35.160.144.213, 44.234.13.26, 54.218.96.252 |
| Canada | `ca2.sip.bland.ai` | 15.156.129.66, 15.157.196.128 | 3.96.68.79, 35.183.80.246, 52.60.169.171, 16.54.43.127 |
| Asia-Pacific | `asia2.sip.bland.ai` | 32.236.162.210, 3.104.20.26 | 3.104.151.70, 15.134.58.75, 52.62.109.3, 54.79.10.189 |
| Europe | `eu2.sip.bland.ai` | 52.17.235.44, 34.250.51.24 | 3.248.61.228, 54.194.194.135, 52.215.80.226, 108.132.103.51 |

## Step 1: Firewalls, both sides

**Customer allows Bland.** On their carrier, SBC or PBX firewall, allow:
- both region signaling IPs, TCP 5061 (TLS), in and out
- all four region media IPs, UDP 16384–32768, in and out

With carrier-direct outbound, both outbound calls and transfers reach the
customer from these IPs. If the carrier authenticates by IP, register the two
signaling IPs as the customer's outbound source IPs too.

**Bland allows the customer (inbound IP allowlist).** Bland only accepts SIP
from IPs on its allowlist. Calls from any other IP get 407 Proxy
Authentication Required. Customers can't edit the allowlist themselves.

**Already allowed (nothing to send).** Bland already accepts these providers'
published SIP IPs:
- Carriers: Twilio, Sinch/Inteliquent, Bandwidth (and Voxbone), Telnyx (all
  regions), Vonage, Plivo, DIDWW, Lumen
- Contact centers: Five9, Zoom, NICE CXone, Genesys Cloud (US West 2 only),
  Talkdesk

**Must send IPs** (or use username/password auth, below):
- anything self-hosted (3CX, Asterisk/FreePBX, FreeSWITCH, Cisco CUBE, any SBC)
- any provider not listed above (for example a toll-free forwarding service or a call-tracking platform)
- Genesys Cloud outside US West 2
- any provider whose IPs have changed

Email **support@bland.ai** and wait for confirmation before the first inbound
test. The change takes effect within minutes and doesn't interrupt calls
already up. Template:

> Please allowlist these SIP source IPs for our Bland organization
> `<org name>` (API region `<sip_server from outbound-setup>`): `<ip or CIDR>`
> (`<carrier, SBC or PBX name>`). We'll send SIP over TLS to
> `<sip_server>:5061`.

**No fixed IP? Use username/password auth instead.** If a self-hosted PBX
can't keep a static public IP, it can authenticate to Bland with digest
credentials, and no allowlist entry is needed. Create the trunk with
`register_auth`:

```json
{
  "auth_mode": "register",
  "register_auth": { "username": "acme-pbx", "password": "<8–256 characters>" }
}
```

The response includes `register_password_for_pbx`, returned only once. Store
it. Configure the PBX's trunk with:
- the username
- `register_password_for_pbx` as the password (not the one you chose)
- realm = your region host (for example `us2.sip.bland.ai`)

`GET /v1/sip/generate-password` creates a strong password. IP allowlisting
stays the default for platforms that can't answer a digest challenge, such as
carriers and contact centers.

**Technical requirements to give the customer**

| Item | Value |
|---|---|
| Host | `<region>.sip.bland.ai` (for example `us2.sip.bland.ai`). Use the hostname, not an IP. |
| Signaling | SIP over **TLS 1.2+ on TCP 5061** only. No UDP, no plain TCP, nothing on 5060. Always use 5061, even if your carrier suggests another port. |
| Certificate | Let's Encrypt, hostname-specific (not wildcard). The far side must trust **ISRG Root X1**. No mutual TLS; nothing to exchange. |
| Media | **SRTP, SDES** (`a=crypto`, `AES_CM_128_HMAC_SHA1_80`), UDP 16384–32768, RTCP on RTP port + 1. DTLS-SRTP isn't supported. Plain RTP can get a 488. |
| Codecs | Opus, G.722, PCMU, PCMA. **No G.729.** |
| DTMF | RFC 2833 / 4733 telephone-events. Turn off inband detection on the far side. |
| Methods | INVITE, ACK, BYE, CANCEL, OPTIONS, REFER |
| Number format | E.164 (`+14155550100`) or the exact DID/extension you attached |
| Answer timer | 10 seconds or more before the far side gives up |
| Redundancy | Two signaling servers in separate availability zones behind one hostname. Each region is independent; there's no automatic failover to another region. |
| Media ports | UDP 16384–32768. If an older document says 10000–20000, use 16384–32768. |
| Retired host | `us1.sip.bland.ai` is retired. Any config still pointing at it must move to `us2.sip.bland.ai`. |

## Step 2: Create the trunk

The trunk holds the carrier connection: endpoint, outbound credentials,
transport, egress mode and default outbound headers. Numbers bind to it.

Which settings to use:

| Your setup | `egress_mode` | Credentials on trunk |
|---|---|---|
| Bland places outbound calls through your carrier (the default to aim for) | `direct` | Your carrier's outbound username and password (required) |
| Your carrier has no TLS, or only allows outbound by IP | `managed` (see the fallback below) | Optional |
| Inbound only, plus transfers back to your PBX (no outbound calls) | leave unset | Only if your PBX challenges Bland's transfers with 401/407 |

Transfers to your trunk's own host always come from Bland's region signaling
IPs, whatever `egress_mode` is.

`POST /v1/sip/trunks`

```json
{
  "name": "Acme carrier",
  "provider": "Bandwidth",
  "direction": "both",
  "sip_endpoint": "sip:acme.auth.carrier.example",
  "auth_mode": "ip",
  "options": {
    "egress_mode": "direct",
    "sip_username": "<carrier outbound username>",
    "sip_password": "<carrier outbound password>",
    "secure_media": true
  },
  "is_default": true
}
```

Save `data.trunk.id`.

| Field | Meaning |
|---|---|
| `name`, `provider` | Free-text labels you choose (`provider` is up to 64 characters, any value) |
| `direction` | `both` for normal setups. Carrier-direct and transfers to the customer need `outbound` or `both`. |
| `sip_endpoint` | Carrier or PBX host Bland dials. A port in the URI is used as given. |
| `auth_mode` | Inbound auth for calls the customer sends to Bland. `ip` (default) uses Step 1's allowlist; `register` uses username/password (`register_auth`, see Step 1). |
| `options.egress_mode` | `direct` = Bland's SIP edge dials the carrier and answers its digest challenge. `managed` = fallback (see below). |
| `options.sip_username` / `sip_password` | Digest credentials for the carrier's 401/407. **Required for `direct`.** Read on every call, so updating them takes effect right away. |
| `options.sip_realm` | Only if the carrier needs a pinned realm. Usually leave unset. |
| `options.port` | Pin the carrier or PBX port (always set it here, in `options`). Leave unset if the carrier publishes `_sips._tcp` SRV records: Bland resolves SRV on each call (that's how carriers fail over). With no port and no SRV, it uses 5061. |
| `options.secure_media` | SRTP toward the carrier. Defaults to on in direct mode. Set `false` only if the carrier can't do SRTP. |
| `headers` | Default outbound header mapping for bound numbers. See [headers](headers.md). |
| `is_default` | Make this the org's default trunk |

Carrier-direct facts:
- Signaling to the carrier is **always TLS**. A carrier that only takes UDP/TCP
  can't use `direct`; use `managed` (below).
- The INVITE comes from the region signaling IPs, and media from the region
  media IPs.
- Your carrier receives `INVITE sip:<destination>@<sip_endpoint host>`, with
  the `From` set to the attached number.

**Fallback, `managed` mode.** Use it only when the carrier can't do TLS, or
there are no credentials and the carrier authenticates by IP. In this mode
Bland's managed outbound network dials the carrier, not the region IPs. The
customer must allow that network's signaling and media ranges too: email
support@bland.ai for the current list for the region. Set `options.transport` (`tls`, `tcp` or `udp`) and `options.port`
explicitly, or the call goes out UDP/5060.

Other trunk calls:

```text
GET    /v1/sip/trunks
GET    /v1/sip/trunks/<trunk_id>                  # trunk + bound numbers
PATCH  /v1/sip/trunks/<trunk_id>                  # partial; options merge into existing
POST   /v1/sip/trunks/<trunk_id>/test-connection  # OPTIONS over TLS; returns ok, reachable, host, port, response_ms, error
DELETE /v1/sip/trunks/<trunk_id>                  # confirm first; numbers stay attached, unbound
GET    /v1/sip/generate-password                  # strong password helper
```

## Step 3: Attach numbers

`POST /v1/sip/attach`

```json
{
  "service": "sip",
  "trunk_id": "<trunk_id>",
  "phone_numbers": [
    "+14155550100",
    "+14155550101"
  ],
  "directions": [
    {
      "type": "inbound"
    },
    {
      "type": "outbound"
    }
  ]
}
```

Check `data.failed`; one bad number doesn't block the rest.

Attach with header mappings. Each direction's `headers` is an **object** with
the same `direction` as its `type`, not a bare list:

`POST /v1/sip/attach`

```json
{
  "service": "sip",
  "trunk_id": "<trunk_id>",
  "phone_numbers": [
    "+14155550100"
  ],
  "directions": [
    {
      "type": "inbound",
      "headers": {
        "direction": "inbound",
        "headers": [
          {
            "type": "custom",
            "key": "X-Lead-Id",
            "value": "lead_id",
            "external_id": true
          }
        ]
      }
    },
    {
      "type": "outbound"
    }
  ]
}
```

Here the outbound direction has no `headers`, so it inherits the trunk's
outbound mapping. Inheritance works per direction.

- **Egress mode is copied from the trunk when a number is attached.** Set
  `egress_mode` on the trunk **before** attaching. Changing the trunk later does
  not change numbers already attached. Switch those numbers one at a time:
  ```text
  POST /v1/sip/update
  {"phone_number":"+14155550100","updates":{"type":"outbound","options":{"egress_mode":"direct"}}}
  ```
  (`options` merge into what the number already has.)
- Outbound endpoint and credentials come from the trunk; don't repeat them per
  number.
- `+`-prefixed values are normalized to E.164. Anything else (a plus-less DID,
  an extension) is stored **exactly as sent** and must match the INVITE's user
  part (inbound) and the `from` you'll dial with (outbound).
- Up to 100 numbers per request. Each direction once per number.
- Numbers provisioned on Bland's own carrier can't be attached.

Manage numbers:

```text
GET  /v1/sip?phone_number=<number>
GET  /v1/sip/numbers
POST /v1/sip/update  {"phone_number":"<n>","updates":{"type":"inbound","headers":{"direction":"inbound","headers":[...]}}}
POST /v1/sip/detach  {"service":"sip","phone_number":"<n>","directions":[{"type":"inbound"}]}   # confirm first
```

## Step 4: Route inbound calls to your agent

This guide uses **Bland agents** (the agents you build in the dashboard's
agent editor, addressed by `agent_id`). Run the owner check and the confirm in
[phone-numbers](../../phone-numbers/SKILL.md) ("put an agent on a number")
first, then point the attached numbers at the agent:

`POST /v2/agents/<agent_id>/inbound/attach`

```json
{
  "inbound_numbers": [
    "+14155550100",
    "+14155550101"
  ]
}
```

- Write each number exactly as it was attached in Step 3 (`+14155550100`,
  `14155550123`, or an extension such as `2001`).
- The agent needs at least one saved version.
- Calls answer with the agent's **production** version once one is
  promoted. Until then they run the newest saved version at the time of the
  attach. Re-attach after saving, or promote a version to production.
- Enterprise plans can add `"environment": "staging"` to send these numbers to
  the staging version.
- Attaching replaces any other agent already on those numbers.
- `GET /v2/agents/<agent_id>/inbound` lists the agent's numbers.
  `POST /v2/agents/<agent_id>/inbound/detach` with the same body removes them
  (confirm first).
- You can also do this from the agent's phone settings in the dashboard.

Then the customer routes the number on their side to:

```text
sip:+14155550100@us2.sip.bland.ai:5061;transport=tls
```

Their no-answer timer should be at least 10 seconds. Bland answers once the
agent is ready.

## Step 5: Outbound calls

A call reaches a real person. From Norm, place it with `create_call` through
[outbound-calls](../../outbound-calls/SKILL.md), after its confirm. The
request it sends:

`POST /v1/calls`

```json
{
  "from": "+14155550100",
  "phone_number": "+12125550123",
  "agent_id": "<agent_id>",
  "request_data": {
    "member_id": "MBR-123"
  }
}
```

- `from` must be attached with an `outbound` direction, in the exact stored
  form. Otherwise the call won't use the trunk.
- `agent_id` runs the agent's production version. Add `"agent_version"`
  (`"staging"` or a version number) to pick another. Use an organization API
  key.
- The destination must be E.164.
- `request_data` values can be sent as SIP headers (see [headers](headers.md)).

## Test plan

Run in order and record the result of each:

1. `POST /v1/sip/trunks/<id>/test-connection` returns `"reachable": true`.
2. Inbound: one call to an attached number. The agent answers and the mapped
   variables appear in the call details.
3. Outbound: one `POST /v1/calls`. The carrier log shows a TLS INVITE from a
   region signaling IP, a 401/407 challenge, the authenticated INVITE, then
   200 OK. The far phone shows the expected caller ID.
4. Transfer: one cold transfer with REFER (expect `202 Accepted`) and one warm
   transfer, if used.
5. Load: ramp toward the customer's concurrency limit.

Monitoring:

```text
GET /v1/sip/status?phone_number=<n>
GET /v1/sip/trunks/<id>/calls?limit=100
GET /v1/sip/trunks/<id>/call-metrics?days=7
GET /v1/sip/calls?phone_number=<n>
```

When something fails, use [troubleshooting](troubleshooting.md). When contacting
support@bland.ai, include the Bland call ID, the number, the UTC time, and the SIP Call-ID
from the customer's SBC.
