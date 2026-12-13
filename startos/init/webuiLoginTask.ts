import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { credFileText, webuiCredentialsFile } from '../fileModels/webuiCredentials.txt'
import { randomBytes } from 'crypto'

// Wasabi-style first-run credential provisioning (user decision 2026-12-13,
// "Let's do option b because that is how other start9 packages work"):
//
// The streamed desktop is password-protected from its very first boot — the
// setup form on port 6901, an unauthenticated window a LAN attacker could
// win by racing the owner (external audit finding 6), is gone entirely. On
// StartOS the credential file is written by the Set Web UI Login action or
// migrated here from pre-Option-B volumes; on a completely fresh volume the
// ENTRYPOINT generates the login (and prints it to the service log), so
// init does not need to generate anything. The user sees the password via
// the "Show Web UI Credentials" action and can replace it under "Set Web UI
// Login". This deliberately relaxes the old "nothing is ever auto-generated"
// rule for THIS field only; the wallet passphrase is always user-chosen.
//
// Why no task is raised anymore: with a generated password a "Set Web UI
// Login" task would nag forever about something that is already done. We
// only sweep stale task copies left behind by older builds.
//
// Replay ids to sweep: tasks created without an explicit replayId get the
// DEFAULT id `${packageId}:${actionId}` = 'scruple:set-webui-login' (that
// is the id the old broken build's task carries), and one intermediate
// build used 'webui-login-task'. Clear both; never create new ones.
const STALE_TASK_IDS = ['scruple:set-webui-login', 'webui-login-task']

// a-z0-9, 20 chars ≈ 119 bits — the same strength as the Wasabi package's
// generate spec and comfortably above kasmvncpasswd's 6-char minimum.
export const generatePassword = (len = 20) => {
  // Rejection sampling: 256 % 36 = 4, so plain `b % 36` makes 4 of the 36
  // charset chars ~1.4% more likely (audit pass 2, INFO). Only draw bytes
  // below 252 = 7 * 36 so every char is exactly equally likely.
  const max = 256 - (256 % 36)
  let out = ''
  while (out.length < len) {
    for (const b of randomBytes(len * 2)) {
      if (b < max) out += 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]
      if (out.length === len) break
    }
  }
  return out
}

export const webuiLoginTask = sdk.setupOnInit(async (effects) => {
  // Sweep any stale task copies left behind by older builds (idempotent).
  try {
    await sdk.action.clearTask(effects, ...STALE_TASK_IDS)
  } catch {
    // No task exists (the normal case on fresh volumes) — nothing to do.
  }

  // Migration from pre-Option-B volumes: the login used to live in
  // store.json — plaintext, and store.json ships in package backups (audit
  // pass 1, MEDIUM). Move it to the EXCLUDED credential file, then strip it
  // from the store so no backup can ever carry the GUI password again.
  const cred = await webuiCredentialsFile.read().once()
  if (cred) return
  const legacy = await storeJson.read().once()
  const rec = (legacy ?? {}) as Record<string, unknown>
  const legacyPass = rec.webuiPass
  if (typeof legacyPass === 'string' && legacyPass.length >= 6) {
    const legacyUser = rec.webuiUser
    await webuiCredentialsFile.write(
      effects,
      credFileText(
        typeof legacyUser === 'string' && legacyUser ? legacyUser : 'scruple',
        legacyPass,
      ),
    )
  }
  // Strip the legacy plaintext key even when it held no usable password.
  await storeJson
    .update(effects, (s) => {
      if (s && 'webuiPass' in s) {
        delete s.webuiPass
        return s
      }
      return null
    })
    .catch(() => null)
})
