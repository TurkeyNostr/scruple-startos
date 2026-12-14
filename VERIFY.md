# Verifying a Scruple release

Anyone can verify a Scruple release from scratch. Three independent checks,
strongest first:

1. **Signature** — proves the s9pk was signed by the release key whose
   fingerprint is anchored out-of-band.
2. **Provenance** — proves which commit and which CI run produced the bytes.
3. **Rebuild** — proves what the source says, independent of our CI.

---

## 0. Get the release key out-of-band

The release key fingerprint is published in places that are NOT this repo or
this release page, so a compromised repo/release can't silently swap the key.
Current fingerprint:

```
U0wJqbPfejCqbaIO3nDkgiJC3E3ZHxTKOrHxb2Q9e4/Jdzry9oRxqWzz   (key ID 6DAA307ADFB3A909)
```

Compare it against the signed anchor note from Turkey's personal Nostr npub
(`npub1s3n9pc7…`) before trusting the copy in this repo. If the repo copy and
the anchor disagree, treat the release as hostile and see RECOVERY.md.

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
