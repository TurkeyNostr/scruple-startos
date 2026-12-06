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

1. `scruple-gui` under Xvfb + x11vnc + websockify/noVNC — the real desktop wallet GUI (embedded full node + wallet + RandomX miner with per-block rotating payout addresses), streamed to your browser through StartOS's LAN interface
2. The `scruple` CLI — the engine behind the wallet actions (create / recover / send / balance / addresses)
3. A **LAN mining gateway** (`:18339`) — an allowlisted JSON-RPC proxy so other machines on your network can mine against this node with the stock upstream headless miner (see [LAN Mining](#lan-mining))

Node RPC stays cookie-authenticated on loopback (`127.0.0.1:18332`); the cookie and the encrypted wallet live on the package volume and never leave the server.

ARM64 requires a native cross-compile of the RandomX C++ and SQIsign bindings (Debian aarch64 GNU toolchain); QEMU-emulated builds are not viable — `rustc` segfaults.

## Installation & First Run

```bash
# Sideload the package (or use Start9 > Sideload in the UI)
start-cli -H <your-server> package install -s ./scruple_x86_64.s9pk
```

1. Pick the network (mainnet default) and storage mode — full archive (default), `--prune <N>`, or `--txindex` — via **Configure Node**; saving restarts the node with the new flags
2. **Create Wallet**: shows the 24-word recovery phrase exactly once, encrypts the wallet at rest, and stores the passphrase in the StartOS vault so the other actions work without retyping it (it is never in argv, config files, or backups). The same wallet appears in the streamed GUI's wallet list as `default`
3. **Send XSL** for payments (fee presets, Send Max, optional fast broadcast), **Wallet Balance** and **List Addresses** for read-outs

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

> **Prefer pooled rewards?** A community pool exists (Argonpool, 1% fee) — it requires their patched miner build. The `scruple mine --pool` protocol is an open upstream PR, not yet in any release; this gateway works with the miner that shipped.

## Health Checks

The service reports ready when both the noVNC web interface (`:6901`) and the LAN mining gateway (`:18339`) answer.

## Backups & Restore

Package backups include the node data and the encrypted wallet, but deliberately **exclude** the stored wallet passphrase — a backup that could decrypt the wallet would defeat its at-rest encryption. **The mnemonic is the only real backup.**

## Limitations & Differences

- Scruple is brand-new, unaudited alpha software. The crypto-critical dependencies (`sqisign-rs`, `randomx-rs`) have no known audits; SQIsign is a NIST Round-3 candidate, not a finalized standard. One DNS seed, one author, near-zero peer network.
- Treat it as experimental. Coffee-money amounts only.
- The GUI is streamed (a desktop in a browser tab), not a native web app — expect VNC-like feel and bandwidth usage.
- The package manages one default wallet per network; the streamed GUI can create additional wallets.

## Acknowledgements

This package stands on the work of others — thank you:

- **[Scruple](https://github.com/scruple-money/scruple)** — the coin, the node, the CLI, and the desktop GUI this package wraps. All heavy lifting is theirs.
- **[RandomX](https://github.com/tevador/RandomX)** (tevador) — the proof-of-work; used via `randomx-rs` bindings over its C++ implementation.
- **[SQIsign](https://github.com/PQClean/sqisign)** — the NIST post-quantum signature scheme; used via the `sqisign-rs` bindings.
- **[noVNC](https://github.com/novnc/noVNC)** + **[websockify](https://github.com/novnc/websockify)** — browser VNC client and websocket bridge that stream the GUI.
- **[x11vnc](https://github.com/LibVNC/x11vnc)** and **[Xvfb](https://x.org/releases/X11R7.6/doc/man/man1/Xvfb.1.xhtml)** — headless X display and VNC server underneath noVNC.
- **[Start9](https://start9.com)** — the StartOS platform, [`@start9labs/start-sdk`](https://github.com/Start9Labs/start-technologies), and the shared packaging CI workflows this package's scaffold and pipeline are built from.
- **[Debian](https://www.debian.org/)** and the **Rust** ecosystem — the base image and toolchain.

## License

[MIT](./LICENSE), matching upstream Scruple — © 2026 Scruple Developers. This package only adds the StartOS packaging layer.
