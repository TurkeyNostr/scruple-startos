<p align="center">
  <img src="icon.svg" alt="Scruple Logo" width="21%">
</p>

# Scruple on StartOS

StartOS service package for [Scruple (XSL)](https://github.com/scruple-money/scruple) — a minimalist, post-quantum, CPU-mineable UTXO cryptocurrency.

> **Status: work in progress.** Scaffolding and CI are in place; the service image (Scruple node + KasmVNC-streamed desktop GUI) is the next milestone. CI builds will fail until the image lands.

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Limitations and Differences](#limitations-and-differences)

## Image and Container Runtime

**Planned:** a single container image built from the upstream Scruple source at a pinned commit (both `x86_64` and `aarch64`), running:

1. `scruple node` — full validating node (RandomX light mode, SQIsign, redb, cookie-auth JSON-RPC)
2. `scruple-gui` under Xvfb + KasmVNC — the real desktop wallet GUI, streamed to the browser via StartOS's LAN interface
3. Optional LAN mining pool server behind a config toggle

## Volume and Data Layout

**Planned:** one volume holding the node's `data/` directory (chain state, `.cookie`) and the encrypted `wallet.json`. The wallet is **always** created encrypted — the package refuses unencrypted wallet creation; the passphrase lives only in the StartOS vault and never in config files or backups.

## File Models

None yet.

## Dependencies

None.

## Network Access and Interfaces

**Planned:** one LAN interface serving the KasmVNC web client (the GUI); P2P port for chain sync; RPC kept internal (cookie-auth, exposed via StartOS credentials when needed).

## Installation and First-Run Flow

**Planned:** first run initializes the node on mainnet (config-selectable testnet/devnet); the wallet is created via a package action that shows the 24-word mnemonic exactly once.

## Actions

**Planned:** `create-wallet` (mnemonic shown once, encrypted at rest), `recover-wallet`, `get-address`, `balance`, `send`. None implemented yet.

## Tasks

None yet.

## Health Checks

**Planned:** RPC reachability + chain sync progress. None implemented yet.

## Backups and Restore

**Planned:** package backups include the encrypted `wallet.json` and chain data. **The mnemonic is the only real backup** — a backup without a remembered passphrase cannot recover an encrypted wallet.

## Limitations and Differences

- Scruple is brand-new, unaudited alpha software (protocol v0.0.2). The crypto-critical dependencies (`sqisign-rs`, `randomx-rs`) have no known audits; SQIsign is a NIST Round-3 candidate, not a finalized standard. One DNS seed, one author, near-zero peer network.
- Treat it as experimental. Coffee-money amounts only.
- The GUI is streamed (a desktop in a browser tab), not a native web app — expect VNC-like feel and bandwidth usage.

---

## Quick Reference for AI Consumers

```yaml
package_id: 'scruple'
image: planned (from upstream source, pinned)
architectures: [x86_64, aarch64] # planned
subcontainers: []
volumes: {}
file_models: []
startos_managed_env_vars: []
dependencies: []
interfaces: {} # planned: LAN KasmVNC web UI
actions: [] # planned: wallet actions
tasks: []
health_checks: []
```
