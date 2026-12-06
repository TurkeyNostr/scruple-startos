import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { lanPoolPort } from '../utils'

const { InputSpec, Value } = sdk

export const toggleLanPool = sdk.Action.withInput(
  'toggle-lan-pool',

  async () => ({
    name: i18n('LAN Mining'),
    description: i18n(
      'Expose an allowlisted mining gateway on your LAN so other machines can mine against this node with the stock upstream miner. The node RPC cookie never leaves this server; LAN miners can only fetch block templates, submit found blocks, and read chain info. Saving restarts the service.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  InputSpec.of({
    enabled: Value.toggle({
      name: i18n('Enable LAN Mining'),
      description: i18n(
        'Starts a read-only mining gateway on port {port}. Off by default; see the LAN Mining Guide action for client setup.',
      ).replace('{port}', String(lanPoolPort)),
      default: false,
    }),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    await storeJson.merge(effects, { lanPool: input.enabled })

    return {
      version: '1',
      title: input.enabled
        ? i18n('LAN Mining Enabled')
        : i18n('LAN Mining Disabled'),
      message: input.enabled
        ? i18n(
            'The gateway is starting. Point the upstream miner at port {port} — see the LAN Mining Guide action.',
          ).replace('{port}', String(lanPoolPort))
        : i18n(
            'LAN miners will lose access once the service restarts with the new setting.',
          ),
      result: null,
    }
  },
)
