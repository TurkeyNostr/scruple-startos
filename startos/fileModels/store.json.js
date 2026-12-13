import { FileHelper, z } from '@start9labs/start-sdk';
import { sdk } from '../sdk';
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
    // KasmVNC web UI login. Empty password = "keep whatever login the volume
    // already has". When the volume has no login either, the UI stays locked
    // behind the placeholder page until the first-install task sets one.
    // Min length 6 is what kasmvncpasswd accepts; invalid input falls back to
    // the empty (keep-existing) behaviour.
    webuiUser: z.string().catch('scruple'),
    webuiPass: z
        .string()
        .refine((p) => p === '' || p.length >= 6)
        .catch(''),
});
export const storeJson = FileHelper.json({ base: sdk.volumes.main, subpath: './store.json' }, shape);
