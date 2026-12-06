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
  'Set the chain network and storage mode. Saving restarts the node with the new flags.': 16,
  'Changing the network triggers a full re-sync.': 17,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
