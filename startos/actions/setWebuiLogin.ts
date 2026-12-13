import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { credFileText, webuiCredentialsFile } from '../fileModels/webuiCredentials.txt'

const { InputSpec, Value } = sdk

// Focused first-install action: only the web UI login. Since Option B the
// login is auto-provisioned, so this is now purely optional customization —
// keep the pre-filled random value or type your own.
//
// The password is written straight to webui-credentials.txt (EXCLUDED from
// backups) and NEVER to store.json (audit pass 1, MEDIUM: store.json ships
// in backups, so persisting the plaintext password there defeated the
// credential-file exclusion). Bumping webuiLoginRev makes main.ts re-render
// the daemon, which restarts the container and lets the entrypoint apply
// the new login via kasmvncpasswd.
export const inputSpec = InputSpec.of({
  webuiUser: Value.text({
    name: i18n('Web UI username'),
    description: i18n(
      'The name you log into the streamed desktop with. Only affects the web UI, not your StartOS.',
    ),
    default: 'scruple',
    required: true,
    maxLength: 32,
  }),
  webuiPass: Value.text({
    name: i18n('Web UI password'),
    description: i18n(
      'A strong random password is pre-filled — keep it or replace it. Minimum 6 characters. Stored on the package volume.',
    ),
    default: { charset: 'a-z,0-9', len: 20 },
    generate: { charset: 'a-z,0-9', len: 20 },
    required: true,
    masked: true,
    minLength: 6,
    maxLength: 128,
  }),
})

export const setWebuiLogin = sdk.Action.withInput(
  'set-webui-login',
  async () => ({
    name: i18n('Set Web UI Login'),
    description: i18n(
      'Choose the login for the streamed desktop web UI. This password-protects your wallet GUI. You can change it later under Configure Node.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async ({ effects }) => {
    // Pre-fill the username from the credential file, not the store — the
    // file is the single source of truth.
    const raw = await webuiCredentialsFile.read().once()
    const user = /^user: (.*)$/m.exec(raw ?? '')?.[1]?.trim()
    return { webuiUser: user || 'scruple' }
  },
  async ({ effects, input }) => {
    const user = (input.webuiUser || 'scruple').trim() || 'scruple'
    await webuiCredentialsFile.write(effects, credFileText(user, input.webuiPass))
    const cur = await storeJson.read().once()
    return storeJson.merge(effects, {
      webuiUser: user,
      webuiLoginRev: ((cur?.webuiLoginRev ?? 0) as number) + 1,
    })
  },
)
