<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./scruple-logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./scruple-logo.svg" />
    <img alt="Scruple (XSL / ℈) on StartOS" src="./scruple-logo.svg" width="320" />
  </picture>
</p>

<p align="center">
  <strong>Self-hosted Scruple full node, encrypted wallet, and browser-streamed desktop GUI — as a StartOS service package.</strong>
</p>

<p align="center">
  <a href="https://github.com/TurkeyNostr/scruple-startos/actions/workflows/build.yml"><img src="https://github.com/TurkeyNostr/scruple-startos/actions/workflows/build.yml/badge.svg?branch=master" alt="Build Status" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" /></a>
  <a href="https://github.com/scruple-money/scruple"><img src="https://img.shields.io/badge/upstream-pinned%20commit-78A47B.svg" alt="Pinned upstream" /></a>
  <img src="https://img.shields.io/badge/arch-x86__64%20%7C%20aarch64-informational.svg" alt="Dual architecture" />
</p>

<p align="center">
  <a href="https://github.com/scruple-money/scruple">Upstream</a> ·
  <a href="https://scruple.money">Website</a> ·
  <a href="https://scruple.money/whitepaper/">Whitepaper</a> ·
  <a href="https://start9.com">StartOS</a> ·
  <a href="#lan-mining">LAN Mining</a>
</p>

---

- **Package:** `scruple.s9pk` · `x86_64` + `aarch64` (native cross-compile, no QEMU)
- **Upstream:** [scruple-money/scruple](https://github.com/scruple-money/scruple) built from a **pinned commit** (`ARG SCRUPLE_REF`) — never a moving HEAD; bumps reviewed per-diff and automated daily
- **Networks:** `mainnet` / `testnet` / `devnet`, per-network data directories
- **Wallet:** always encrypted (Argon2id + ChaCha20-Poly1305) — the package refuses unencrypted wallet creation

---

## Architecture

A single container image built from the upstream source, running:

1. `scruple-gui` under KasmVNC + openbox — the real desktop wallet GUI (embedded full node + wallet + RandomX miner with per-block rotating payout addresses), streamed to your browser through StartOS's LAN interface. The web session is password-protected (login is printed to the service log on every start, under `[diag]`, on platforms without an action UI — on StartOS use the "Show web UI credentials" action) and syncs the clipboard in both directions — highlight text in the GUI and it lands in your browser clipboard.
2. The `scruple` CLI — available inside the container (the GUI embeds the same engine)
3. A **LAN mining gateway** (`:18339`) — an allowlisted JSON-RPC proxy so other machines on your network can mine against this node with the stock upstream headless miner (see [LAN Mining](#lan-mining))

Node RPC stays cookie-authenticated on loopback (`127.0.0.1:18332`); the cookie and the encrypted wallet live on the package volume and never leave the server.

ARM64 requires a native cross-compile of the RandomX C++ and SQIsign bindings (Debian aarch64 GNU toolchain); QEMU-emulated builds are not viable — `rustc` segfaults.

## Installation & First Run

```bash
# Sideload the package (or use Start9 > Sideload in the UI)
start-cli -H <your-server> package install -s ./scruple_x86_64.s9pk
```

1. Pick the network (mainnet default) and storage mode — full archive (default), `--prune <N>`, or `--txindex` — via **Configure Node**; saving restarts the node with the new flags
2. Open the **web interface** and use the GUI: *Create New Wallet* (shows the 24-word recovery phrase exactly once — write it down) or *Import 24-Word Phrase*, then set a passphrase to encrypt it at rest
3. Wallet management lives entirely in the streamed GUI (create / recover / send / balance / addresses); the StartOS Actions tab is only for **Configure Node** and **LAN Mining**

CI artifacts (`scruple_x86_64.s9pk` / `scruple_aarch64.s9pk`) are attached to every [build run](https://github.com/TurkeyNostr/scruple-startos/actions/workflows/build.yml).

## LAN Mining

Turn every idle machine on your LAN into a miner pointed at your Start9 box — fully local, no shares, no fees, no third party, no patched binaries:

```bash
# 1. On the Start9 dashboard: Services > Scruple > Actions > LAN Mining (one-time)
# 2. On any machine on your network (stock upstream CLI):
scruple mine \
  --continuous \
  --rpc <start9-ip>:18339 \
  --to <xsl1-address> \
  --threads 8 \
  --full-mem
```

The gateway is an **allowlist proxy**: LAN miners may only call `info`, `get_block_template`, and `submit_block`. The node's `.cookie` is injected server-side and never handed out. Each miner pulls its own block template (its own coinbase — miners never collide) and found blocks pay out **straight to the `--to` address you give each machine**. Full-memory mode needs ~2 GB RAM per mining machine; drop `--full-mem` on small devices (~256 MB).

## Health Checks

The service reports ready when both the KasmVNC web interface (`:6901`) and the LAN mining gateway (`:18339`) answer. The web UI login is provisioned automatically at install: a strong random password is generated on first start (view it any time under **Show Web UI Credentials**, replace it under **Set Web UI Login** or **Configure Node**). It is stored at `webui-credentials.txt` on the package volume. The web interface is password-protected from its very first boot — there is no unauthenticated setup window. On Umbrel or plain docker, the generated login is printed to the service log, or set your own via the `SCRUPLE_WEBUI_PASS` environment variable.

## Backups & Restore

Package backups include the node data and the encrypted wallet, but deliberately **exclude** the stored wallet passphrase and the web UI login (`webui-credentials.txt`) — a backup that could decrypt the wallet would defeat its at-rest encryption, and one containing the GUI password would let anyone holding the archive open the desktop. **The mnemonic is the only real backup.** After a restore the service generates a fresh random web UI login on first start and prints it to the service log (also visible under **Show Web UI Credentials**); the wallet itself is recovered with the mnemonic.

## Security Notes

Read this before putting real funds on the box:

- **Treat the box like a hot wallet.** The wallet is encrypted at rest, but the GUI unlocks it in a live desktop session and the node talks to the network. Any compromise of the StartOS host or its admin session is game over for the funds — exactly like any always-online wallet. Keep life-changing amounts in cold storage; this box is for a working balance and mining payouts.
- **The web UI login is generated, not chosen, on first boot** (Wasabi StartOS-package style). A strong random password is provisioned at install so the interface is never exposed unauthenticated — an attacker on the LAN cannot race you to a "choose your password" form because no such form exists. Read the generated password under **Show Web UI Credentials**; replace it under **Set Web UI Login** if you prefer your own. The wallet passphrase remains always user-chosen in the GUI.
- **The web UI speaks plain HTTP on your LAN** (port 6901, VNC password included). StartOS's own dashboard connection is encrypted; the hop from the StartOS gateway to your browser over the LAN is not. This is acceptable on a home LAN you control; **do not port-forward 6901 or expose it publicly.** A native HTTPS mode for the streamed GUI is on the roadmap.
- **The miner competes for CPU.** RandomX wants every core it can get; the embedded GUI miner and the LAN miners are yours to thread-limit, and an unbounded choice starves every other service on a shared StartOS box. Set `--threads` deliberately on LAN miners (the guide's examples use a modest count for this reason) and keep the GUI miner's thread count honest too — watch the box's CPU graph the first time you mine.

## Limitations & Differences

- Scruple is brand-new, unaudited alpha software. The crypto-critical dependencies (`sqisign-rs`, `randomx-rs`) have no known audits; SQIsign is a NIST Round-3 candidate, not a finalized standard. One DNS seed, one author, near-zero peer network.
- Treat it as experimental. Coffee-money amounts only.
- The GUI is streamed (a desktop in a browser tab), not a native web app — expect VNC-like feel and bandwidth usage.
- Wallets are created and managed in the streamed GUI only; there are no wallet actions in the StartOS Actions tab.

## Acknowledgements

This package stands on the work of others — thank you:

- **[Scruple](https://github.com/scruple-money/scruple)** — the coin, the node, the CLI, and the desktop GUI this package wraps. All heavy lifting is theirs.
- **[RandomX](https://github.com/tevador/RandomX)** (tevador) — the proof-of-work; used via `randomx-rs` bindings over its C++ implementation.
- **[SQIsign](https://github.com/PQClean/sqisign)** — the NIST post-quantum signature scheme; used via the `sqisign-rs` bindings.
- **[KasmVNC](https://github.com/kasmtech/KasmVNC)** — the X server and websocket streaming client that put the GUI in your browser (clipboard sync, session auth).
- **[Start9](https://start9.com)** — the StartOS platform, [`@start9labs/start-sdk`](https://github.com/Start9Labs/start-technologies), and the shared packaging CI workflows this package's scaffold and pipeline are built from.
- **[Debian](https://www.debian.org/)** and the **Rust** ecosystem — the base image and toolchain.

## License

[MIT](./LICENSE), matching upstream Scruple — © 2026 Scruple Developers. This package only adds the StartOS packaging layer.

## Verifying a release

Every release carries a detached minisign signature (`scruple_x86_64.s9pk.minisig`). Public key: `release.minisign.pub`, fingerprint anchored out-of-band (signed note from Turkey's personal Nostr npub). See [VERIFY.md](VERIFY.md) for the exact steps and [RECOVERY.md](RECOVERY.md) for the key-loss drill.
