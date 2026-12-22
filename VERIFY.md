# Verifying a Scruple release

Anyone can verify a Scruple release from scratch. Three independent checks,
strongest first:

1. **Signature** — proves the s9pk was signed by the release key whose
   fingerprint is anchored out-of-band.
2. **Provenance** — proves which commit and which CI run produced the bytes.
3. **Rebuild** — proves what the source says, independent of our CI.

---

## 0. Get the release key out-of-band

### The s9pk signer (what StartOS's trust prompt shows)

StartOS verifies each s9pk's signature at install/update time and shows the
signer key fingerprint. History:

| Releases | s9pk signer (SPKI SHA-256) |
|---|---|
| v0.1.0 | `yiWWwKB8WMI/hXyEtloPJ/kyoJq11nWYMWs1QPxj/4Q` |
| v0.1.1 | `hvsxJNuqkYFDOZW5BGUPxvEqlQLALh/LZVCUYUcYSZ8` |
| v0.1.2 | `hB0bybnlgpbrOXPbn8tfA0rNEA9FR0fl1mEg7BvjJMU` |
| v0.1.3 | `PgbRzhw6UWZlDbapxX71OGx5iMSS/ddv8JbqUXfDi3c` |
| v0.1.4+ | `jgORQHRCxu5//SFixiUw3m1gxTSk8ywgxDRLHu2CFF8` |

The per-release keys above were a build-infrastructure flaw (issue #2):
CI generated a throwaway signing key per run. From v0.1.4 one persistent
key is used. **The v0.1.4 upgrade is the last time you should see a NEW
signer** — the release notes and the out-of-band anchor note (below) state
its fingerprint. After that, any change of signer is a red flag.

### The minisign key (detached file signatures)

The release key fingerprint is published in places that are NOT this repo or
this release page, so a compromised repo/release can't silently swap the key.
Current fingerprint:

```
U0yxattVjiCXH9xyqLbtl5cYli50dNapQKFSn+Tp5Ugu6Hkl8YjqZVun   (key ID 1F97208E55DB6AB1, rotated 2026-12-22)
```

Compare it against the signed anchor note from Turkey's personal Nostr npub
(`npub1s3n9pc7…`) before trusting the copy in this repo. If the repo copy and
the anchor disagree, treat the release as hostile and see RECOVERY.md.

### The anchor note (live)

Posted and pinned 2026-12-14 from Turkey's personal npub
(`npub1s3n9pc7…`), kind 1, Schnorr signature verified. It pins all three
fingerprints (Infans APK cert, Scruple s9pk signer, minisign key) and
commits to signing a new note from that npub before any key change.

```
event id: 000000363ba28887283eb493063304f7e5192694f2eb8d5f4c84d3893e9f4372
author:   659a74f6cfbc7c252c58d93452b9d9575e36c464aa6544c6375227c9166a6ed9
kind:     1
nevent:   nevent1qqsqqqqqxca69zy89qltfycxxvz00egey62096udtaxgf5uf8605xusprpmhxue69uhhyetvv9ujumn0wd68ytnzw45kcep0qgsxtxn57m8mclp993vdjdzjh8v4wh3kc3j25e2yccm4yf7fze4xakgrqsqqqqqp4a40sq
relay:    wss://relay.nostr.build/
```

If a release's fingerprints don't match the latest note signed by that
npub, the release is not ours.

## 1. Check the signature

```sh
# minisign 2.x: https://github.com/jedisct1/minisign/releases
curl -fsSL -O https://github.com/TurkeyNostr/scruple-startos/releases/download/v0.1.3/scruple_x86_64.s9pk
curl -fsSL -O https://github.com/TurkeyNostr/scruple-startos/releases/download/v0.1.3/scruple_x86_64.s9pk.minisig
curl -fsSL -O https://raw.githubusercontent.com/TurkeyNostr/scruple-startos/master/release.minisign.pub

minisign -V -p release.minisign.pub -x scruple_x86_64.s9pk.minisig -m scruple_x86_64.s9pk
# => "Signature and comment signature verified"

# (Note: releases tagged before this repo had signing — v0.1.3 and earlier
# ship without a .minisig. Signatures exist from the first tag that follows
# commit 3ed244c.)
```

## 2. Check the provenance

Every release notes body states:

- the git tag → commit it points at,
- the GitHub Actions run ids that built and published the image,
- the sha256 and exact byte size of each s9pk,
- the GHCR image digest.

```sh
sha256sum scruple_x86_64.s9pk   # must match the release notes
```

The commit's tree is the ground truth for what the build consumed —
`git checkout <commit>` and read it. (Known incident, 2026-12-13: v0.1.3's
first asset was built from stale compiled `.js` files — commit `01821d8`
removed them and the asset was rebuilt. If you grabbed a copy before
2026-12-13 19:20 UTC, delete it and re-download.)

## 3. Rebuild it yourself

Full byte-reproducibility is NOT achieved yet: container layer timestamps
differ between builds, so your rebuild won't hash-match the published s9pk.
Signatures (step 1) are the trust anchor until then. What you *can* rebuild
and functionally verify:

```sh
git clone https://github.com/TurkeyNostr/scruple-startos
cd scruple-startos
git checkout v0.1.3

# pinned toolchain: Dockerfile pins ARG RUST_VERSION (1.100.1 at v0.1.3);
# KasmVNC downloads are sha256-pinned; workflows pinned by commit SHA.
docker build -t scruple .

# run it and verify the security-relevant behavior:
docker run --rm -d --name scruple-test -p 6901:6901 scruple
# - first boot must generate a random web login (never a default password)
# - the login is NOT stored in store.json or the daemon environment
# - the node RPC binds loopback-only
docker logs scruple-test | grep -i credential
```

To be notified of independent-verification gaps: the build workflow
(`.github/workflows/build.yml`) is what produces releases; it is dispatch-only
on tags and consumes the pinned Start9 reusable workflow.
