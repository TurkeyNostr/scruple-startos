import { FileHelper } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

// Single source of truth for the KasmVNC web UI login, on the main volume at
// /data/webui-credentials.txt. EXCLUDED from backups (see backups.ts) — and
// with the plaintext copy gone from store.json (audit pass 1, MEDIUM: a
// backup carrying the GUI password defeats the credential-file exclusion),
// this file is the only place the login exists in plaintext. The entrypoint
// parses the `user:` / `password:` lines at every boot and feeds
// kasmvncpasswd from them; this file is written by the migration below and
// by the Set Web UI Login action.
//
// Newlines and carriage returns are stripped by credFileText(): the format
// is line-based, so a password containing them would corrupt it (original
// audit finding 5). The generate spec only produces a-z0-9 anyway.
export const webuiCredentialsFile = FileHelper.string({
  base: sdk.volumes.main,
  subpath: './webui-credentials.txt',
})

export const credFileText = (user: string, pass: string) =>
  `Scruple web UI login (KasmVNC)\nuser: ${user.replace(/[\r\n]/g, '')}\npassword: ${pass.replace(/[\r\n]/g, '')}\n`
