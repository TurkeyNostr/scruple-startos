import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { randomBytes } from 'crypto'

// Wasabi-style first-run credential provisioning (user decision 2026-12-13,
// "Let's do option b because that is how other start9 packages work"):
//
// A strong random web UI password is generated HERE, at init time, so the
// streamed desktop is password-protected from its very first boot and the
// setup form on port 6901 — an unauthenticated window a LAN attacker could
// win by racing the owner (external audit finding 6) — is gone entirely.
// The user sees the password via the "Show Web UI Credentials" action and
// can replace it under "Set Web UI Login" (that form pre-fills a fresh
// random value too). This deliberately relaxes the old "nothing is ever
// auto-generated" rule for THIS field only; the wallet passphrase is still
// always user-chosen in the GUI.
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
const CHARSET = 'abcdefghijklmnopqrstuvwxyz0123456789'

const generatePassword = (len = 20) =>
  Array.from(randomBytes(len))
    .map((b) => CHARSET[b % CHARSET.length])
    .join('')

export const webuiLoginTask = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().const(effects)
  if ((store?.webuiPass ?? '').length >= 6) {
    // Login already provisioned (install-time generation or a user-chosen
    // one from an older build) — sweep any stale task copy.
    await sdk.action.clearTask(effects, ...STALE_TASK_IDS)
    return
  }
  await storeJson.merge(effects, { webuiPass: generatePassword() })
  await sdk.action.clearTask(effects, ...STALE_TASK_IDS)
})
