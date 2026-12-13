import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'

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
    const s = (await storeJson.read().const(effects)) ?? {
      webuiUser: 'scruple',
      webuiPass: '',
    }
    return {
      version: '1',
      title: i18n('Web UI Credentials'),
      message: null,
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
            value: s.webuiPass || '',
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
