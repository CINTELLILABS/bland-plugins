# SIP provider guides

Each guide lists only what is specific to that platform. The
[setup steps](setup.md) and [transfers](transfers.md) still apply. "Bland trunk" means the trunk you create in [Step 2](setup.md#step-2-create-the-trunk). "Already allowed"
means Bland already accepts that platform's published IPs, so you don't need
to send any ([Step 1](setup.md#step-1-firewalls-both-sides)).

`<sip_server>` is the host your region read returned, `sip_server` from
`GET /v1/sip/outbound-setup` (for example `us2.sip.bland.ai`). Regions are
independent: a number attached in one region is not reachable through
another region's host.

## Carriers

### Twilio Elastic SIP Trunking

Already allowed.

**Inbound (Twilio to Bland)**
1. Twilio Console → Elastic SIP Trunking → your trunk → General: turn on **Secure Trunking**. Without it, calls get a 488 or connect for 0 seconds.
2. Origination → add the Origination URI `sip:<sip_server>:5061;transport=tls`. Use `sip:`, not `sips:`, and use port 5061; other ports are reserved for carriers.
3. Assign the numbers to the trunk, then attach the same numbers on Bland ([Step 3](setup.md#step-3-attach-numbers)).

**Outbound (carrier-direct)**
1. Termination → create a **Credential List** (username + password) and copy the Termination SIP URI (`<name>.pstn.twilio.com`). Use credentials, not an IP ACL.
2. Bland trunk: `sip_endpoint: "sip:<name>.pstn.twilio.com"`, `egress_mode: "direct"`, `sip_username`/`sip_password` = the credential. Leave the port unset.
3. The `from` number must be a number on that Twilio account (or verified there). Twilio rejects other caller IDs on termination.

**Transfers**
- Under General, turn on **Call Transfer (SIP REFER)** and **Enable PSTN Transfer**.
- Keep **Caller ID for Transfer Target** set to *Transferee*, so the target sees the caller.
- REFER targets must be E.164. Twilio won't transfer to emergency numbers.

### Twilio Programmable Voice (your own Twilio account, TwiML)

Already allowed. Use this when your Twilio app forwards calls to Bland.

- Dial Bland with:
  ```xml
  <Dial><Sip>sip:+14155550100@<sip_server>:5061;transport=tls;secure=true</Sip></Dial>
  ```
  `secure=true` is required. With `transport=tls` alone, Twilio still sends plain RTP.
- Pass data as URI headers: `sip:+1415…@<sip_server>:5061;transport=tls;secure=true?X-Member-Id=123`.
- The user part (`+14155550100`, or an extension such as `8991002`) must be attached on Bland exactly as written.
- **REFER back:** a Bland REFER goes to your Twilio call. Add `referUrl` to your `<Dial>` and have that TwiML dial the target.
- A Twilio account can only dial `*.sip.twilio.com` domains it owns. Bland can't transfer into your SIP domain directly; use REFER or a phone number.

### Telnyx

Already allowed, all regions.

**Inbound**
1. Create an **FQDN connection** with the FQDN `<sip_server>`, port 5061.
2. Inbound settings: transport **TLS**, **SRTP on**, number format **+E.164**, subdomain empty.
3. Assign the numbers to the connection.

**Outbound**
1. Create a credential connection with an **Outbound Voice Profile** attached. Outside the US, set the localization country.
2. Bland trunk: `sip_endpoint: "sip:sip.telnyx.com"` (`sip.telnyx.ca`, `.eu` or `.com.au` for those regions), `options.port: 5061`, `egress_mode: "direct"`, Telnyx credentials.
3. The `from` number must be an allowed origination number on that connection. If it isn't, Telnyx returns 403 "Unverified origination number".
4. **Transfers:** use method B. Attach the target as an outbound number on this trunk, so Telnyx places the call. The leg's `From` must be a number Telnyx allows on the connection.

### Bandwidth

Already allowed (Bandwidth and Voxbone ranges).

1. Ask your Bandwidth rep to **enable the Bland interconnect**. SIP tools need a Bandwidth enterprise plan.
2. **Inbound:** a Voice Configuration Package that routes your numbers to `<sip_server>:5061`, TLS.
3. **Outbound:** create a SIP credential realm (for example `<name>.auth.bandwidth.com`). Bland trunk: `sip_endpoint: "sip:<name>.auth.bandwidth.com"`, `egress_mode: "direct"`, the realm's credentials.
4. If Bandwidth gives you a per-account trunk port, set `options.port` to it. Otherwise leave it unset; Bland resolves SRV.

### DIDWW

Already allowed (signaling and registrar IPs). DIDWW publishes its own Bland guide at
`doc.didww.com/integrations/bland-ai`.

- Route to `<sip_server>:5061`, TLS, SRTP-SDES.
- Outbound uses DIDWW trunk credentials with `egress_mode: "direct"`.
- DIDWW sends media from wide ranges (46.19.208.0/21, 185.238.172.0/22). Bland's media side needs no allowlist.

### Vonage, Plivo Zentrunk, Sinch/Inteliquent, Lumen

Already allowed.

- Point the trunk at `<sip_server>:5061`, TLS, SRTP.
- For outbound, use the carrier's termination host and credentials with `egress_mode: "direct"`.
- Vonage: use Vonage **SIP Trunking** (Business), not the Vonage API dashboard's `sip.nexmo.com` app endpoint.

## Contact-center platforms

### Five9

Already allowed (Five9 SBC ranges, including the AI Agent Connect SBCs).

1. **Order** AI Agent Connect (or a bring-your-own SIP trunk) through your Five9 account team. Five9 builds the trunk from its SIP workbook. Give Five9:
   - host `<sip_server>`, TLS 5061, SRTP
   - all six US IPs
   - ISRG Root X1
   - number format E.164 or 10-digit
2. In Five9, mark the numbers or skills that route over the Bland trunk. Attach exactly those numbers on Bland; an unattached number gets 603.
   - Don't also set a test number up as an *inbound* number inside Five9, or calls loop to Five9 voicemail.
3. **Interop test.** Five9 requires one before go-live: primary and secondary SBC, both directions, two-way audio, DTMF, hold and transfer. Expect Five9's OPTIONS pings to Bland's signaling IPs on 5061/TLS.
4. **Headers.** Five9 sends `x-five9callid`, `x-five9sessionid`, `x-five9ani`, `x-five9region`, `x-five9language`.
   - They appear as `{{sip_header_x-five9callid}}` and so on.
   - Map `x-five9callid` with `external_id: true` so Five9 can fetch the call: `GET /v1/calls?external_id=<five9 call id>`.
5. **Hand back to Five9.**
   - Five9 doesn't accept REFER from Bland.
   - With AI Agent Connect, Bland ends its leg and the Five9 script continues, fetching context from the Bland API.
   - With a plain BYO trunk, transfer with a new call to a Five9 number or skill and send context in mapped headers or UUI. Five9 must add the **UUI / transfer option** to your order, or the transfer is ignored.
6. **481 errors:** Bland's IPs are on more than one Five9 trunk for your domain. Ask Five9 to move you to a separate SBC.

### Genesys Cloud (BYOC Cloud)

Already allowed for US West 2 (`usw2`). For any other Genesys region, look up that region's BYOC Cloud **media tier** IPs (Genesys publishes them per region; that's where Genesys SIP comes from) and email them to support@bland.ai ([Step 1](setup.md#step-1-firewalls-both-sides)).

1. Use a **BYOC Cloud** trunk (not Genesys Cloud Voice). External trunk → SIP servers: `<sip_server>`, port 5061, TLS, SRTP on.
2. On the trunk's **SIP access control** list, add Bland's 2 signaling and 4 media IPs.
3. **Bland trunk:**
   - `sip_endpoint: "sip:<org>.byoc.<region>.pure.cloud"`, copied from the trunk's settings in Genesys. The region part varies, for example `usw2` or `use1`.
   - `options.secure_media: true`
   - `direction: "both"`
   - No `egress_mode` or credentials, unless Bland places outbound calls into Genesys.
4. **Transfers to Genesys:** use a **blind REFER**. Enable SIP REFER on the agent's Transfer step, and allow it on the BYOC trunk ("Take Back and Transfer").
   - Target a Genesys number or flow on that trunk, for example `sip:+1…@<org>.byoc.usw2.pure.cloud`.
   - Genesys doesn't support attended transfer with Replaces. It answers 202 and then places a new call.
5. **Headers.**
   - **Inbound:** Genesys sends UUI in an `X-User-to-User` header. Its value arrives as-is (Bland only decodes the standard `User-to-User` header), in the case-insensitive variable `{{sip_header_x-user-to-user}}`. To rename it, map the header, using the header name in exactly the case Genesys sends it (check a SIP trace).
   - **Outbound:** use the standard `User-to-User` header, because some Genesys flows drop `X-User-To-User`. For example `{ "type":"uui", "target":"member_id", "purpose":"<what your flow expects>", "encoding":"ascii" }`, or a custom entry `{ "type":"custom", "key":"member_id", "value":"User-to-User" }` to send the raw value. Agree the format with your Genesys admin and test once.

### NICE CXone

Already allowed (Dallas and LA POPs, plus EU POPs). US2 and EU2 only.

1. Bland has one shared partner trunk on NICE, and your business unit is added to it. You don't build a trunk yourself.
2. **Order it:** your NICE account team or TAM opens an order against Bland's existing technical questionnaire. It needs your business-unit number, concurrent call paths, how many numbers, and routing. NICE quotes 1–2 weeks. Call paths are contracted between you and NICE.
3. NICE assigns **routing numbers** (`+1 999…`). Bland attaches them to your org. Your CXone Studio script routes callers to a routing number, and each routing number maps to one Bland agent.
4. **Timer:** NICE cancels any call not answered within about 5 seconds, and ringing doesn't stop the timer. Ask NICE to raise it to 20–30 seconds.
5. **Hand back:** through the NICE Signal API (for example an intent code and a summary), not a SIP transfer.
6. If NICE's provisioning resets the profile to UDP/5060, calls time out (504). It must stay TLS 5061.

RingCentral Contact Center runs on NICE and follows the same pattern: NICE
provisions the `999` number, and RingCentral's contact or correlation IDs
arrive as SIP headers.

### Talkdesk

Already allowed (Talkdesk's published ranges).

1. Use **Conversation Orchestrator** (bring your own AI) or BYOC. Both are Talkdesk add-ons. Talkdesk sends calls to `sip:<number or name>@<sip_server>:5061;transport=tls` with SRTP.
2. **Escalate back** with REFER:
   - Turn on SIP REFER on the agent's Transfer step.
   - Target a number on your Talkdesk trunk, for example `sip:+1…@us1.sip.a.cpaas.talkdeskapp.com`, not a generic escalation URI.
3. **Context:** Talkdesk reads only parameters inside the Refer-To URI, so put context in `User-to-User` (hex, up to 256 bytes). For example, a passthrough value such as `escalate_to=lang={{language}},rsn={{transfer_reason}},bland_call_id={{call_id}}`. Studio branches on it.
   - Every variable you reference must exist on the call.
4. Keep summaries out of headers. Map Talkdesk's interaction ID header with `external_id: true`, and let Studio fetch the call from the Bland API. Studio actions have a 64 KB response limit, so request only the fields you need.

### Zoom Phone / Zoom Contact Center (BYOC)

Not self-serve. Zoom BYOC accepts calls only from the one SBC address
registered to your tenant, so Bland provisions a **dedicated signaling pool**
for you, with its own hostname (for example `zoomN.us2.sip.bland.ai`) and its
own IPs. Email support@bland.ai to request one before starting.

1. Ask **Zoom support** to enable SIP trunking. Zoom Phone and Zoom Contact Center are enabled separately, and only Zoom support can do it. This can take weeks, so start early.
2. In Zoom: register Bland's pool IPs as SBCs, create a **Route Group** (Zoom says up to 48 hours), create a **SIP Group**, then assign numbers.
3. **Transfers:** Zoom BYOC doesn't accept REFER (403). Transfers must be dialed from your pool, or sent to a PSTN number.

### RingCentral (RingCentral Phone)

RingCentral only allows SIP trunking through certified partners. Options:
- Port the numbers to Bland.
- Put a certified SBC between RingCentral and Bland, and treat the SBC as **Any other SBC or PBX**.
- Use RingCentral Contact Center (NICE pattern above).

Notes:
- RingCentral trunks often cap concurrent calls (for example at 20).
- A transfer to "number + extension" shows Bland's number to the agent. Give each extension its own DID if caller ID matters.

### Microsoft Teams

Teams Direct Routing only works through a **Microsoft-certified SBC**, and
Bland isn't on that list.
- Connect Bland to a certified SBC (AudioCodes, Ribbon and so on) and the SBC to Teams. Configure the SBC with **Any other SBC or PBX**.
- With Microsoft Calling Plans, use a separate number for Bland.

### Call tracking (Retreaver, Ringba and similar)

1. Send calls to `sip:<number>@<sip_server>:5061;transport=tls` with SRTP. The platform must support TLS; there's no 5060.
2. Email support@bland.ai the platform's SIP source IPs ([Step 1](setup.md#step-1-firewalls-both-sides)).
3. Tracking data sent as `X-` headers becomes variables (`{{sip_header_x-...}}`), or map them.
4. **Transferring to a buyer:**
   - With REFER on, the tracker places the call, so the buyer sees the tracker's IPs and gets headers only if the tracker copies them.
   - With REFER off, Bland dials the buyer from Bland's signaling IPs and sends your mapped headers. Map each header in and out (see [passing a header on](headers.md#passing-an-inbound-header-on-to-a-transfer)).

## Self-hosted PBXs and SBCs

These always need their public IP added by Bland support ([Step 1](setup.md#step-1-firewalls-both-sides)). Use a static IP.

### 3CX

1. **Add a SIP trunk** (generic):
   - Registrar/server `<sip_server>`, port 5061, **TLS**
   - Authentication: IP-based, no registration
   - Set a **main trunk number**
2. **Trunk options:**
   - Encrypt calls / SRTP: **Mandatory** (some installs work with *Enabled*)
   - **Public IP set explicitly**, not STUN. A wrong public IP is the usual cause of one-way audio.
   - Direct media / media bypass **off**
   - G.711 first (PCMA if your carrier uses it)
   - **Caller ID control:** `OriginatorCallerID`
3. **Firewall:** allow TCP 5061 and UDP 16384–32768 from all six Bland IPs. Email your 3CX public IP to support@bland.ai.
4. **Source identification:** set the Bland trunk to identify calls by Bland's **two signaling IPs**. Match IP only, because the TLS source port changes. Without this, Bland's transfers show as "Unidentified Incoming Call" (event 30051) and get 407, then 403.
5. **Bland trunk:**
   - `sip_endpoint`: `sip:<your-fqdn>.3cx.us` (Admin → General → FQDN). Add a port only if it isn't 5061.
   - `direction: "both"`
6. **Routing calls to Bland:** in 3CX, send the number to the Bland trunk with the DID as the destination, either with an outbound rule or by forwarding the DID's inbound rule to the trunk. Attach that number on Bland in the exact form 3CX sends it (with or without `+`).
7. **Transfers** (see [transfers](transfers.md)):
   - Cold: method A. Turn on SIP REFER on the Transfer step and **Allow carrier-side transfers (SIP REFER)** on the 3CX trunk. Target the extension (`8000`, not `+8000`).
   - Warm: method B. Target `5200`, or `sip:5200@<your-fqdn>.3cx.us`. Attach `5200` as an outbound number on this trunk. Source identification (step 4) must be right, or 3CX answers 407/403.
8. **One 3CX per site** means one Bland trunk per site, with that site's numbers attached to it.
9. **Caller ID:**
   - Bland copies the caller's identity headers into `X-Original-PAI`, `X-Original-RPID` and `X-Original-Diversion`.
   - A ring group that *forwards* to a mobile loses the caller ID. Use "ring my mobile simultaneously" instead.
10. **Certificates:** 3CX rejects wildcard certificates. Bland's are hostname-specific, but an upstream carrier with a wildcard certificate can still fail.

### Asterisk / FreePBX

1. Use **PJSIP** (chan_sip is end-of-life).
   - A TLS transport on 5061 with a valid certificate, and ISRG Root X1 in the CA bundle.
   - On the endpoint: `media_encryption=sdes`, `dtmf_mode=rfc4733`, `allow=ulaw,alaw,g722,opus` (no G.729).
2. **Identify Bland by IP:** `identify` with `match=` both Bland signaling IPs.
3. **Firewall** (FreePBX: Settings → Asterisk SIP Settings, plus the system firewall). Allow from **each** of the six Bland IPs:
   ```text
   iptables -A INPUT -s <bland signaling IP> -p tcp --dport 5061 -j ACCEPT
   iptables -A INPUT -s <bland media IP> -p udp --dport 16384:32768 -j ACCEPT
   ```
4. **Bland trunk:** `sip_endpoint: "sip:pbx.example.com"`, `options.port: 5061`, `direction: "both"`. Set `egress_mode: "direct"` plus credentials only if Bland will place outbound calls through the PBX. Your PBX must accept Bland's TLS connections both ways; Bland delivers BYEs and transfers on them.
5. **Channel limits:** if the PBX or its carrier caps simultaneous calls, bursts above the cap get 503 (Q.850 cause 34). Raise the cap or pace calls.
6. **Phantom keypresses** (`*`, A–D): turn off inband DTMF detection on the carrier leg and use `rfc4733`.

### FreeSWITCH

- TLS profile on 5061 with `apply-inbound-acl` allowing Bland's signaling IPs.
- `rtp_secure_media=mandatory` (SDES).
- RFC 2833 DTMF; codecs PCMU/PCMA/G722/OPUS.
- Allow UDP 16384–32768 from the Bland media IPs.
- Bland trunk endpoint: your profile's public host on 5061.

### Cisco CUBE / Cisco UCM

1. Add Bland's six IPs as trusted peers (`voice service voip` → `ip address trusted list`) and to the SIP trunk security profile.
2. Dial-peer toward Bland:
   - `session target dns:<sip_server>:5061`
   - `session transport tcp tls`
   - `srtp`
   - G.711 codecs
3. Import ISRG Root X1 into a trustpoint.
4. TLS/SRTP may need a specific IOS-XE release or license. Check before scheduling cutover.
5. Inbound ACL: TCP 5061 and UDP 16384–32768 from Bland. Make sure SIP inspection or ALG isn't blocking OPTIONS.
6. Email the CUBE public IPs (both routers, if redundant) to support@bland.ai. Route a test-only number first.
7. If you renew the CUBE's certificate, re-test transfers from Bland.

### Any other SBC or PBX (AudioCodes, Ribbon, Avaya SBCE, Kamailio, OpenSIPS and so on)

1. Peer: `<sip_server>`, TLS 1.2+ on 5061, ISRG Root X1 trusted, SRTP-SDES, codecs G.711/G.722/Opus, RFC 2833 DTMF.
2. Trust and allow all six Bland IPs (signaling TCP 5061, media UDP 16384–32768). Disable SIP ALG.
3. Email your public signaling IPs to support@bland.ai.
4. Send `INVITE sip:<attached number>@<sip_server>:5061;transport=tls`.
5. Identify Bland's calls to you (outbound and transfers) by its two signaling IPs.
6. If you challenge with 401/407, give Bland credentials and set them on the Bland trunk.
7. For cold transfers, accept REFER, or leave SIP REFER off on the Transfer step.
