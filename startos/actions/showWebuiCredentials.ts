import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { webuiCredentialsFile } from '../fileModels/webuiCredentials.txt'

const { InputSpec, Value } = sdk

// Show the provisioned web UI login (Wasabi-style, user decision
// 2026-12-13): the password is generated at install time, so this action is
// how the user learns it — same pattern as remcoros/wasabi-webtop-startos'
// "Show UI Credentials". Masked but copyable; nothing is sent anywhere.
export const showWebuiCredentials = sdk.Action.withoutInput(
  'show-webui-credentials',
  async () => ({
    name: i18n('Show Web UI Credentials'),
    description: i18n(
      'Show the username and password for the streamed desktop web UI.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  async ({ effects }) => {
    // Read from the credential FILE, not the store — audit pass 1 moved the
    // plaintext password out of store.json (backup leak), so the file is
    // the single source of truth. On a brand-new volume the file appears
    // when the service first starts.
    const raw = await webuiCredentialsFile.read().once()
    const user = /^user: (.*)$/m.exec(raw ?? '')?.[1]?.trim() || 'scruple'
    const pass = /^password: (.*)$/m.exec(raw ?? '')?.[1]?.trim() || ''
    return {
      version: '1',
      title: i18n('Web UI Credentials'),
      message: pass
        ? null
        : i18n('Generated on first service start — start the service once, then check here.'),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Web UI username'),
            description: i18n(
              'The name you log into the streamed desktop with. Only affects the web UI, not your StartOS.',
            ),
            value: s.webuiUser || 'scruple',
            copyable: true,
            masked: false,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Web UI password'),
            description: i18n(
              'Generated at install. Replace it under Set Web UI Login.',
            ),
            value: pass,
            copyable: true,
            masked: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)
