export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Scruple!': 0,
  'Web Interface': 1,
  'The web interface is ready': 2,
  'The web interface is not ready': 3,
  'Scruple GUI': 4,
  'The Scruple desktop wallet GUI, streamed to your browser': 5,
  // actions/setNodeOptions.ts
  'Storage mode': 6,
  '- Full archive: keep the entire chain history. The chain is small (~100 MB/year), so this is the safe default.\n- Prune: keep only the most recent N full blocks (minimum 288, roughly the last day). Saves disk, but no historical queries.\n- Transaction index: keep a searchable txid index for get_tx lookups. Mutually exclusive with pruning upstream.': 7,
  'Full archive': 8,
  Prune: 9,
  'Blocks to keep': 10,
  'Keep only the most recent N full blocks (minimum 288). Default 2016 ≈ one week.': 11,
  'Transaction index': 12,
  Network: 13,
  'Chain network. Switching re-syncs from scratch; the old chain data stays on disk. Devnet is for local experimentation.': 14,
  'Configure Node': 15,
  'Set the chain network, storage mode, and web UI login. Saving restarts the service.': 16,
  'Changing the network triggers a full re-sync.': 17,
  // actions/createWallet.ts
  'Create Wallet': 18,
  'Create a new HD wallet for {network}, encrypted at rest (Argon2id + ChaCha20-Poly1305). Encryption is always on — the package refuses to create a wallet without a passphrase.': 19,
  'Wallet Passphrase': 20,
  'Encrypts the wallet at rest. StartOS stores it so wallet actions work without retyping it, and it is never included in backups. Use a unique passphrase you do not use anywhere else.': 21,
  'A wallet already exists for this network. This package manages one default wallet per network — use the streamed GUI for extra wallets.': 22,
  'Wallet Created': 23,
  'Write down the recovery phrase and store it offline. It is the only way to recover this wallet — StartOS backups deliberately exclude the wallet passphrase.': 24,
  'Receive Address': 25,
  'Recovery Phrase (24 words)': 26,
  // actions/recoverWallet.ts
  'Recover Wallet': 27,
  'Recreate the default wallet for {network} from its 24-word recovery phrase, encrypted at rest with a passphrase you choose.': 28,
  'Your 24-word BIP-39 recovery phrase, words separated by spaces.': 29,
  'Encrypts the recovered wallet at rest. StartOS stores it so wallet actions work without retyping it, and it is never included in backups. Use a unique passphrase you do not use anywhere else.': 30,
  'Address Gap Limit': 31,
  'How many unused addresses to pre-derive from the recovery phrase. Raise it only if the wallet had long runs of unused addresses.': 32,
  'The recovery phrase must be exactly 24 words.': 33,
  'Wallet Recovered': 34,
  'The wallet was recovered and encrypted with your passphrase. Run Wallet Balance once the node is synced to see its funds.': 35,
  // actions/sendXSL.ts
  'Send XSL': 36,
  'Build, sign, and broadcast a transaction from the default wallet of the selected network. The passphrase is decrypted from the StartOS secrets store — nothing is typed or logged. Requires a running node.': 37,
  'Recipient Address': 38,
  'The Bech32m address of the recipient, e.g. xsl1….': 39,
  'Amount (XSL)': 40,
  'Amount to send in Scruples, up to 8 decimals. Leave empty when Send Max is enabled.': 41,
  'Must be a decimal amount, up to 8 decimal places.': 42,
  'Send Max': 43,
  'Sweep all spendable funds, minus fees, into a single output. Overrides the amount field.': 44,
  'Fast Broadcast (skip Dandelion++)': 45,
  'Broadcast immediately instead of the default privacy-preserving stem delay. Use when the recipient needs the transaction at once, e.g. zero-confirmation commerce.': 46,
  'Enter an amount or enable Send Max.': 47,
  'Enable Send Max or enter an amount, not both.': 48,
  'Transaction Sent': 49,
  'The transaction was broadcast. It becomes visible to explorers and wallets as it propagates (immediately with Fast Broadcast, otherwise after the Dandelion++ stem).': 50,
  // actions/walletBalance.ts
  'Wallet Balance': 51,
  'Show the mature, immature, and pending outgoing balances of the default wallet of the selected network. Requires a running, synced node.': 52,
  'Balances': 53,
  // actions/listAddresses.ts
  'List Addresses': 54,
  'Show all addresses stored in the default wallet of the selected network. Works while the node is stopped; the wallet stays decrypted only in memory.': 55,
  'Addresses': 56,
  'No stored passphrase for this network. Use Create Wallet or Recover Wallet first.': 57,
  // actions/toggleLanPool.ts + interfaces.ts
  'LAN Mining': 58,
  'Expose an allowlisted mining gateway on your LAN so other machines can mine against this node with the stock upstream miner. The node RPC cookie never leaves this server; LAN miners can only fetch block templates, submit found blocks, and read chain info. Saving restarts the service.': 59,
  'Enable LAN Mining': 60,
  'Starts a read-only mining gateway on port {port}. Off by default; see the LAN Mining Guide action for client setup.': 61,
  'LAN Mining Enabled': 62,
  'LAN Mining Disabled': 63,
  'The gateway is starting. Point the upstream miner at port {port} — see the LAN Mining Guide action.': 64,
  'LAN miners will lose access once the service restarts with the new setting.': 65,
  'LAN Mining Gateway': 66,
  'Mining gateway for other machines on your network. Enable it with the LAN Mining action, then run the upstream headless miner against this address.': 67,
  // actions/lanMiningGuide.ts + main.ts
  'LAN Mining Guide': 68,
  'How to mine against this node from other machines on your network: enable LAN Mining, install the upstream Scruple CLI on the mining machine, and run its headless miner.': 69,
  '1. Enable LAN Mining (see the LAN Mining action). The gateway then proxies only chain-data methods — info, block templates, and block submission — and keeps the node RPC cookie on this server.': 70,
  '2. On any LAN machine, install the upstream Scruple CLI: download a release binary from the Scruple GitHub releases page, or build from source with cargo.': 71,
  '3. Run the headless miner below. Each machine mines full blocks straight to the address you give it — no shares, no pool fee, no third party. Expect lumpy rewards: with 1 XSL per 5 minutes network-wide, solo luck is random.': 72,
  'Full-Memory mode needs ~2 GB RAM per machine; drop --full-mem on small devices (uses ~256 MB).': 73,
  'Prefer pooled rewards? A community pool (Argonpool, 1% fee) exists — but it requires their patched miner binary and trusting their accounting. This gateway is the trust-minimized alternative.': 74,
  'Mine command (per machine)': 75,
  'The LAN mining gateway is ready': 76,
  'The LAN mining gateway is not ready': 77,
  'Web UI username': 78,
  'The name you log into the streamed desktop with. Only affects the web UI, not your StartOS.': 79,
  'Web UI password': 80,
  'Leave empty to keep the current password. Minimum 6 characters. Stored on the package volume; the auto-generated one is only shown once, in the service log under [diag].': 81,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
