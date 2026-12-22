# RECOVERY.md — key-loss / compromise drill

What happens if the release signing key (or a registry account) is lost,
compromised, or used to publish something we didn't build.

## Current key facts

| What | Value |
|---|---|
| Scruple release signer (minisign) | `U0yxattVjiCXH9xyqLbtl5cYli50dNapQKFSn+Tp5Ugu6Hkl8YjqZVun` (ID `1F97208E55DB6AB1`, rotated 2026-12-22) |
| Where the private key lives | GitHub Actions secrets (`MINISIGN_SECRET_KEY` / `MINISIGN_PASSPHRASE`) on `TurkeyNostr/scruple-startos` — write-only, not on any build machine |
| Out-of-band anchor | Signed Nostr note from Turkey's **personal** npub `npub1s3n9pc7…` — **LIVE** (see below) |
| Committed public key | `release.minisign.pub` |
| Infans APK signing key | `infans-release.jks` (rotation/off-box move: planned 2026-12-15) |
| Infans anchor | APK certificate SHA-256, same Nostr anchor note |

## Why this file exists

Everyone downstream trusts exactly one chain: the key that signs releases.
If that key is ever used by someone else, every client that auto-updates
takes the hostile bytes without asking. The only defense is a **second
place** to compare against that isn't controlled by the same account. That
second place is the signed Nostr anchor note.

## What each client sees if a bad update ships

- **Scruple (GitHub Releases, sideload):** nothing — no client-side
  verification exists unless the person checks the minisign signature
  themselves (VERIFY.md §1). This gap is exactly why the detached signature
  + anchor note exist; until people check them, sideload trust = "I clicked
  a link someone I know shared".
- **Scruple (Umbrel/StartOS):** the store/index will serve whatever the
  compromised account publishes. Same gap; signature check applies.
- **Infans (Zapstore):** Zapstore verifies the APK against the pinned
  certificate. A key change = update refuses with a signature mismatch.
  Rotation must go through a planned handoff (below), never a surprise.

## The rotation drill (Scruple)

**Trigger:** current key compromised, lost, or deliberately retired.

1. **Draft, don't rush.** Regenerate a successor minisign key. Do NOT
   immediately publish under the new key — publishing first is how a
   takeover looks legitimate.
2. **Anchor first.** Turkey signs a Nostr event from the personal npub
   stating: old key ID, successor key fingerprint, effective release, and
   the reason (one sentence). Post the event id (and its text) as an issue
   in the repo so both places agree.
3. **Update the repo.** Replace `release.minisign.pub` with the successor
   key in the same commit that updates this table; release notes for the
   first successor-signed release repeat the new fingerprint and link the
   anchor event.
4. **Sign.** Put the successor secret into Actions secrets; remove the old
   one.
5. **Shout.** Post the rotation in any channel where releases were shared
   (Nostr, community threads). People who verified under the old key need
   the pointer to the new anchor.

A verifier's rule: a new key fingerprint is valid only if it appears BOTH in
the repo AND in the signed anchor event from the personal npub. If they
disagree, stop and ask publicly.

### The live anchor event

```
event id: 000000363ba28887283eb493063304f7e5192694f2eb8d5f4c84d3893e9f4372
author:   659a74f6cfbc7c252c58d93452b9d9575e36c464aa6544c6375227c9166a6ed9
kind:     1, pinned, posted 2026-12-14 (Schnorr sig verified)
nevent:   nevent1qqsqqqqqxca69zy89qltfycxxvz00egey62096udtaxgf5uf8605xusprpmhxue69uhhyetvv9ujumn0wd68ytnzw45kcep0qgsxtxn57m8mclp993vdjdzjh8v4wh3kc3j25e2yccm4yf7fze4xakgrqsqqqqqp4a40sq
```

It pins all three fingerprints (Infans APK cert, Scruple s9pk signer for
v0.1.4+, minisign key) and pre-commits the "sign a new note from THIS npub
first" rule. Any key rotation updates the anchor FIRST (step 2 above), then
the release ships.

## Successor keys (pre-committed escape hatch)

Not yet done. Plan: generate the successor minisign key while nothing is
wrong, publish current + successor fingerprints together in the anchor
note, hold the successor off-box. Rotation then reduces to publishing a
successor signature and comparing against the pre-committed fingerprint —
no trust decision required mid-incident.

## Infans (Android / Zapstore)

- The APK signing key certificate (SHA-256) is what Zapstore clients pin.
- If `infans-release.jks` is compromised: a new upload signed by a
  different cert is **rejected by every client** (Android upgrade-path
  rule) — users must uninstall/reinstall manually. Publish the drill:
  1. Anchor event from the personal npub naming the new cert SHA-256 and
     the reason.
  2. Release notes carry the new fingerprint + explicit
     "uninstall, then reinstall" instruction (data loss scope documented).
  3. Zapstore listing updated; announcement repeats the fingerprint.
- Pre-committed successor: same pattern as Scruple — publish the successor
  cert fingerprint in the anchor note before it's ever needed.

## Who vouches

- Primary: Turkey (personal npub, the anchor note).
- Ideal but not required: a second operator countersigning rotations. Until
  one exists, the personal-npub anchor is the single second place — which
  is precisely why it must never be posted by automation (Turkbot never
  publishes the anchor; owner posts it personally).
