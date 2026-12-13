import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// Package settings, persisted on the main volume and read reactively in
// main.ts — changing any of them restarts the daemon with new flags.
const shape = z.looseObject({
  // Chain network preset. Switching networks re-syncs from scratch (the
  // entrypoint points --data-dir at /data/<network> so both chains coexist).
  network: z.enum(['mainnet', 'testnet', 'devnet']).catch('mainnet'),
  // Storage mode. 'prune' keeps only the most recent N full blocks (>= 288);
  // 'txindex' maintains a persistent txid index (mutually exclusive with
  // prune upstream); 'full' keeps the entire history (default).
  mode: z.union([
    z.object({ selection: z.literal('full') }),
    z.object({
      selection: z.literal('prune'),
      blocks: z.number().int().min(288).catch(2016),
    }),
    z.object({ selection: z.literal('txindex') }),
  ]).catch({ selection: 'full' }),
  // LAN mining gateway (allowlisted RPC proxy for upstream's headless
  // miner). Off by default; toggling restarts the daemon via main.ts env.
  lanPool: z.boolean().catch(false),
  // KasmVNC web UI username (not secret). The PASSWORD lives only in
  // webui-credentials.txt (excluded from backups) — it used to be persisted
  // here, which leaked it into every backup (audit pass 1, MEDIUM);
  // webuiLoginTask migrates old volumes. Bump webuiLoginRev to make main.ts
  // re-render the daemon (restart) after writing the credential file.
  webuiUser: z.string().catch('scruple'),
  webuiLoginRev: z.number().int().catch(0),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: './store.json' },
  shape,
)
