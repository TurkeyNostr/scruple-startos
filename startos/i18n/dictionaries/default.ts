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
  // actions/recoverWallet.ts
  'Recover Wallet': 27,
  // actions/sendXSL.ts
  // actions/walletBalance.ts
  // actions/listAddresses.ts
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
  'Mine command (per machine)': 75,
  'The LAN mining gateway is ready': 76,
  'The LAN mining gateway is not ready': 77,
  'Web UI username': 78,
  'The name you log into the streamed desktop with. Only affects the web UI, not your StartOS.': 79,
  'Web UI password': 80,
  'Leave empty to keep the current password. Minimum 6 characters. Stored on the package volume.': 81,
  'Set Web UI Login': 82,
  'Choose the login for the streamed desktop web UI. This password-protects your wallet GUI. You can change it later under Configure Node.': 83,
  'The web UI stays locked until you set this. At least 6 characters. Stored on the package volume.': 84,
  'Set your web UI login to unlock the wallet GUI': 85,
  'A strong random password is pre-filled — keep it or replace it. Minimum 6 characters. Stored on the package volume.': 86,
  'Show Web UI Credentials': 87,
  'Show the username and password for the streamed desktop web UI.': 88,
  'Web UI Credentials': 89,
  'Generated at install. Replace it under Set Web UI Login.': 90,
  'Generated on first service start — start the service once, then check here.': 91,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
