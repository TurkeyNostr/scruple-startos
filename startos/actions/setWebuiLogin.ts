import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'

const { InputSpec, Value } = sdk

// Focused first-install action: only the web UI login. The first-install task
// (init/webuiLoginTask.ts) points here, so its semantics are deliberately
// stricter than Configure Node's — the password is REQUIRED here, because
// completing this form is what clears the task.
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
    const s = (await storeJson.read().const(effects)) ?? {
      webuiUser: 'scruple',
    }
    return { webuiUser: s.webuiUser || 'scruple' }
  },
  async ({ effects, input }) => {
    return storeJson.merge(effects, {
      webuiUser: (input.webuiUser || 'scruple').trim() || 'scruple',
      webuiPass: input.webuiPass,
    })
  },
)
