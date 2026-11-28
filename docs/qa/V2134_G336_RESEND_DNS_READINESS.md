# V2134 G336 — Resend DNS readiness

Date: 2026-11-28
Domain: `pronline.org`
Resend account inspected: no
DNS modified: no

Public DNS was read with `dig`. A published record is not the same as a verified domain inside the Resend account.

## What is published

| Name | Type | Published value | Meaning for Resend |
| --- | --- | --- | --- |
| `pronline.org` | TXT | `v=spf1 include:_spf.mail.hostinger.com ~all` | Hostinger mail. Leave this record unchanged. |
| `pronline.org` | MX | `5 mx1.hostinger.com`, `10 mx2.hostinger.com` | Hostinger inbound mail. Leave unchanged. |
| `_dmarc.pronline.org` | TXT | `v=DMARC1; p=none` | Monitoring policy. Not proof of Resend verification. |
| `resend._domainkey.pronline.org` | TXT | DKIM public key present (`p=MIGf…`) | Selector exists. The dashboard must still show this exact key as verified. |
| `send.pronline.org` | CNAME | `send.forge.rmta.net` | Existing Forge/RMTA path. |
| `send.pronline.org` | MX | `10 feedback.forge.rmta.net` | Existing Forge/RMTA path. |
| `send.pronline.org` | TXT | `v=spf1 ip4:52.3.252.119 ip4:44.222.39.36 ip4:199.249.231.0/24 ~all` | Existing Forge/RMTA SPF. |
| `notify.pronline.org`, `bounce.pronline.org`, `resend.pronline.org` | TXT/MX | no records | Not a Resend return path. |

`send.pronline.org` does not point at Amazon SES. Do not treat it as the Resend return-path.

## Records the operator must copy from the Resend dashboard

Open the Resend domain page for `pronline.org` and copy the values it shows. Do not invent them and do not merge them into the apex SPF.

1. Domain status. Record whether the dashboard says the domain is verified.
2. DKIM hostname and TXT value. Compare it with `resend._domainkey.pronline.org`. If they differ, the published key belongs to a different setup.
3. Return-path hostname. Resend assigns this name. If it is `send.pronline.org`, that name is already used by Forge/RMTA. Stop and choose a different hostname in the dashboard, or get a separate owner decision before replacing the Forge records.
4. Return-path MX. Copy the hostname and priority exactly.
5. Return-path SPF TXT. Copy it exactly. It belongs on the return-path hostname, not on `pronline.org`.
6. Sender status for `qa-blessboard@pronline.org` and `qa-activeclinic@pronline.org`. Catalog presence is not sender verification.

## Current decision

| Item | Result |
| --- | --- |
| Root SPF | Hostinger only. Unchanged. |
| DKIM published | Yes |
| DKIM matches the current Resend account | Unknown |
| Resend return-path SPF | Not identified |
| Domain verified in Resend | No |
| Sender verified in Resend | No |
