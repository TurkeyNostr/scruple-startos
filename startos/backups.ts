import { sdk } from './sdk'

// 'main' volume = node chainstate + .cookie + encrypted wallet.json. Backups
// include the wallet because it is encrypted at rest; the mnemonic remains the
// only real recovery path.
//
// wallet-secrets.json (the passphrase StartOS stores so wallet actions work
// without retyping it) is EXCLUDED: a backup that could decrypt wallet.json
// would make the wallet's at-rest encryption pointless. A restored backup has
// the wallet file but not its passphrase — recover with the mnemonic.
export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) =>
    sdk.Backups.ofVolumes('main').setOptions({
      exclude: ['wallet-secrets.json'],
    }),
)
