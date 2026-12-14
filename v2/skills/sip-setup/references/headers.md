# SIP headers and variables

A header mapping is stored per number and per direction. A trunk can hold a
default mapping for one direction (normally outbound) that bound numbers
inherit. Each mapping has up to 15 entries.

Where to set it:
- On attach: `directions[].headers`, as an **object**, `{ "direction": "inbound", "headers": [ ... ] }`. Never a bare list; the `direction` must match the direction's `type`. See the attach example in [Step 3](setup.md#step-3-attach-numbers).
- Afterwards: `POST /v1/sip/update` with `{"phone_number": "...", "updates": {"type": "inbound", "headers": {"direction": "inbound", "headers": [ ... ]}}}`. An empty `headers` list clears the mapping.
- The JSON blocks below are that object.
- Trunk default: `headers` on `POST/PATCH /v1/sip/trunks`. Saving copies it to
  every number bound to the trunk at that moment. A number attached later with
  no mapping for that direction inherits it. A direction attached with its own
  mapping (even an empty one) keeps its own. This is per direction: an inbound
  mapping doesn't stop the outbound side inheriting.

## Inbound: headers become variables

### Automatic

Every custom `X-` header on an inbound call becomes a variable named
`sip_header_` plus the header name in lowercase:

| Sent | Use in agent prompts and steps |
|---|---|
| `X-Member-Id: MBR-99381` | `{{sip_header_x-member-id}}` |
| `X-Campaign: spring` | `{{sip_header_x-campaign}}` |

Use these names to check that a header arrives before you build mappings.

### Mapped

```json
{
  "direction": "inbound",
  "headers": [
    { "type": "custom", "key": "X-Member-Id", "value": "member_id", "external_id": true },
    { "type": "custom", "key": "X-Case-Id",   "value": "case_id" },
    { "type": "custom", "key": "lead_source", "value": "partner_a", "passthrough": true }
  ]
}
```

- `key` = header name, **exact name and case** as sent (check a SIP trace).
  `value` = the variable name, so the first entry above makes `{{member_id}}`.
  If you're unsure of the case, use the automatic `{{sip_header_x-...}}`
  variable, which doesn't depend on case.
- `passthrough: true` flips the meaning: `key` is the variable and `value` is a
  fixed value set on every call (`{{lead_source}}` = `partner_a`). No header is
  read.
- Reserved names (`call_id`, `phone_number`, `from_number`, `user_id` and other
  system fields) are ignored as targets.
- Only `X-` headers and `User-to-User` are carried to Bland.

### External ID

Mark one inbound entry `"external_id": true`. Its value (up to 256 characters)
becomes the call's external ID:

- `GET /v1/calls?external_id=MBR-99381`

The variable stays available to the agent.

### User-to-User (UUI)

- `purpose=bland` with a `key=value` payload sets that variable. For example,
  `User-to-User: 636173655f69643d313233;encoding=hex;purpose=bland` (hex of
  `case_id=123`) gives `{{case_id}}` = `123`.
- Any other purpose with `;content=<name>` sets variable `<name>` to the decoded
  payload.
- `encoding` is `hex` (default) or `ascii`.

## Outbound: variables become headers

```json
{
  "direction": "outbound",
  "headers": [
    { "type": "custom", "key": "member_id", "value": "X-Member-Id" },
    { "type": "custom", "key": "X-Source",  "value": "bland", "passthrough": true },
    { "type": "uui", "target": "case_id", "purpose": "bland", "encoding": "hex" }
  ]
}
```

- `custom`: `key` = **variable**, `value` = **header**. This is the reverse of
  inbound.
- `passthrough: true`: a fixed header (`key` = header, `value` = literal).
- `uui`: the value of variable `target` goes into `User-to-User` as
  `<data>;encoding=<encoding>;purpose=<purpose>`. **`target`, `purpose` and
  `encoding` are all required**; `content` is optional. Use the purpose the
  receiving system expects (`bland` if it's another Bland setup).
- Header names get `X-` added if missing (`member_id` becomes `X-member_id`;
  `x_dest` becomes `X-dest`). Four standard headers are sent exactly as
  written: `User-to-User`, `Remote-Party-ID`, `P-Preferred-Identity`,
  `P-Called-Party-ID`. Nothing else is carried.
- Variables come from the call's `request_data` (top-level keys, or
  `request_data.sip_variables`, which wins on a clash). Built-ins:
  `call_id`, `destination_number`, `caller_id`. Nested values can be referenced
  as `{{customer.id}}`.
- Values must be text, numbers or booleans. An empty or missing variable sends
  no header.
- Headers go only to the trunk's own host. They ride outbound INVITEs (direct
  and managed), dialed transfers, and the Refer-To URI of a SIP REFER.

## Passing an inbound header on to a transfer

Headers are not forwarded automatically. To carry `X-Lead-Id` from the inbound
call to the transfer target:

1. Inbound mapping: `{ "type":"custom", "key":"X-Lead-Id", "value":"lead_id" }`
2. Outbound mapping on the trunk: `{ "type":"custom", "key":"lead_id", "value":"X-Lead-Id" }`

With REFER, the header rides the Refer-To URI, and the customer's system has to
copy it onto the INVITE it places.
