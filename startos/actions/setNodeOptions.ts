import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'

const { InputSpec, Value, Variants } = sdk

export const inputSpec = InputSpec.of({
  // A union so the prune-blocks field only appears when Prune is selected.
  mode: Value.union({
    name: i18n('Storage mode'),
    description: i18n(
      '- Full archive: keep the entire chain history. The chain is small (~100 MB/year), so this is the safe default.\n- Prune: keep only the most recent N full blocks (minimum 288, roughly the last day). Saves disk, but no historical queries.\n- Transaction index: keep a searchable txid index for get_tx lookups. Mutually exclusive with pruning upstream.',
    ),
    default: 'full',
    variants: Variants.of({
      full: {
        name: i18n('Full archive'),
        spec: InputSpec.of({}),
      },
      prune: {
        name: i18n('Prune'),
        spec: InputSpec.of({
          blocks: Value.number({
            name: i18n('Blocks to keep'),
            description: i18n(
              'Keep only the most recent N full blocks (minimum 288). Default 2016 ≈ one week.',
            ),
            default: 2016,
            required: true,
            integer: true,
            min: 288,
          }),
        }),
      },
      txindex: {
        name: i18n('Transaction index'),
        spec: InputSpec.of({}),
      },
    }),
  }),
  network: Value.select({
    name: i18n('Network'),
    description: i18n(
      'Chain network. Switching re-syncs from scratch; the old chain data stays on disk. Devnet is for local experimentation.',
    ),
    default: 'mainnet',
    values: { mainnet: 'mainnet', testnet: 'testnet', devnet: 'devnet' },
  }),
})

export const setNodeOptions = sdk.Action.withInput(
  'set-node-options',
  async () => ({
    name: i18n('Configure Node'),
    description: i18n(
      'Set the chain network and storage mode. Saving restarts the node with the new flags.',
    ),
    warning: i18n('Changing the network triggers a full re-sync.'),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async ({ effects }) => {
    const s = (await storeJson.read().const(effects)) ?? {
      network: 'mainnet' as const,
      mode: { selection: 'full' as const },
    }
    return { mode: s.mode, network: s.network }
  },
  async ({ effects, input }) => {
    return storeJson.merge(effects, {
      network: input.network,
      mode: input.mode,
    })
  },
)
