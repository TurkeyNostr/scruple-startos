import { sdk } from './sdk'

// 'main' volume = node chainstate + .cookie + encrypted wallet.json. Backups
// include the wallet because it is encrypted at rest; the mnemonic remains the
// only real recovery path.
//
// wallet-secrets.json (the passphrase StartOS stores so wallet actions work
// without retyping it) is EXCLUDED: a backup that could decrypt wallet.json
// would make the wallet's at-rest encryption pointless. A restored backup has
// the wallet file but not its passphrase — recover with the mnemonic.
//
// webui-credentials.txt (the KasmVNC web UI login) is EXCLUDED for the same
// reason — a backup containing the GUI password would let anyone with the
// backup archive open the desktop on the network. It is the ONLY place the
// login exists in plaintext: the store.json copy was removed (audit pass 1,
// MEDIUM — webuiLoginTask migrates old volumes), so this exclusion actually
// holds. A restored backup (user decision 2026-12-13: "Just re-prompt for a
// fresh login") re-generates a fresh random login on first boot and it is
// printed to the service log; view it under Show Web UI Credentials. The
// wallet passphrase still guards the funds — the GUI login alone is not a
// key to anything.
export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) =>
    sdk.Backups.ofVolumes('main').setOptions({
      exclude: ['wallet-secrets.json', 'webui-credentials.txt'],
    }),
)
