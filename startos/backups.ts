import { sdk } from './sdk'

// 'main' volume = node chainstate + .cookie + encrypted wallet.json. Backups
// include the wallet because it is encrypted at rest; the mnemonic remains the
// only real recovery path.
export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) => sdk.Backups.ofVolumes('main'),
)
