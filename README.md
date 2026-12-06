<p align="center">
  <img src="scruple-logo.svg" alt="Scruple Logo" width="35%">
  <img src="scruple-logo-dark.svg" alt="Scruple Logo (dark)" width="35%">
</p>

# Scruple on StartOS

StartOS service package for [Scruple (XSL)](https://github.com/scruple-money/scruple) — a minimalist, post-quantum, CPU-mineable UTXO cryptocurrency.

> **Status: work in progress.** The service image builds (x86_64); CI produces a downloadable `scruple_x86_64.s9pk` artifact on every run. Wallet actions and the arm64 cross-compile are next.

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Limitations and Differences](#limitations-and-differences)
- [Acknowledgements](#acknowledgements)

## Image and Container Runtime

A single container image built from the upstream Scruple source at a pinned commit, running:

1. `scruple-gui` under Xvfb + noVNC/websockify — the real desktop wallet GUI (embedded full node + wallet + miner), streamed to your browser via StartOS's LAN interface
2. The `scruple` CLI — the engine for the wallet actions (create / recover / send)
3. Storage mode: full archive (default), prune, or transaction index — configurable via the **Configure Node** action; network mainnet/testnet/devnet with per-network data directories

ARM64 support requires a native cross-compile of the RandomX C++ and SQIsign bindings; QEMU-emulated builds are not viable (rustc segfaults). Planned as a dedicated pass.

## Volume and Data Layout

One volume holding the per-network node directories (chain state, `.cookie`) and `store.json` (package settings). Wallet files will live in the same volume, **always encrypted** — the package refuses unencrypted wallet creation; the passphrase lives only in the StartOS vault and never in config files or backups.

## File Models

`store.json` — node options (network, storage mode), edited via the Configure Node action.

## Dependencies

None.

## Network Access and Interfaces

One LAN interface serving the noVNC web client (the GUI); P2P port for chain sync; RPC kept internal (cookie-auth, loopback-bound).

## Installation and First-Run Flow

First run initializes the node on mainnet (config-selectable testnet/devnet). The wallet will be created via a package action that shows the 24-word mnemonic exactly once. (Wallet actions not yet implemented.)

## Actions

- **Configure Node** — set chain network and storage mode (full archive / prune / txindex). Saving restarts the node with the new flags.

**Planned:** `create-wallet` (mnemonic shown once, encrypted at rest), `recover-wallet`, `get-address`, `balance`, `send`.

## Tasks

None yet.

## Health Checks

Web interface reachability (the noVNC port). RPC + sync-progress checks planned.

## Backups and Restore

Package backups include the node data and (once implemented) the encrypted `wallet.json`. **The mnemonic is the only real backup** — a backup without a remembered passphrase cannot recover an encrypted wallet.

## Limitations and Differences

- Scruple is brand-new, unaudited alpha software (protocol v0.0.2). The crypto-critical dependencies (`sqisign-rs`, `randomx-rs`) have no known audits; SQIsign is a NIST Round-3 candidate, not a finalized standard. One DNS seed, one author, near-zero peer network.
- Treat it as experimental. Coffee-money amounts only.
- The GUI is streamed (a desktop in a browser tab), not a native web app — expect VNC-like feel and bandwidth usage.
- x86_64 only for now.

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
