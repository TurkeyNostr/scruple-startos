import { FileHelper, z } from '@start9labs/start-sdk';
import { sdk } from '../sdk';
// Per-network wallet passphrase, chosen in the Create/Recover Wallet actions
// and stored so the other wallet actions (send, balance, list) work without
// retyping it. This file is EXCLUDED from backups (see backups.ts) so a
// leaked backup can never decrypt wallet.json — the mnemonic is the real
// recovery path. It is never surfaced in any action result.
const shape = z.looseObject({
    mainnet: z.string().optional(),
    testnet: z.string().optional(),
    devnet: z.string().optional(),
});
export const walletSecrets = FileHelper.json({ base: sdk.volumes.main, subpath: './wallet-secrets.json' }, shape);
