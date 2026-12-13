import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { credFileText, webuiCredentialsFile } from '../fileModels/webuiCredentials.txt'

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
      'Leave empty to keep the current password. Minimum 6 characters. Stored on the package volume.',
    ),
    default: null,
    required: false,
    masked: true,
    minLength: 6,
    maxLength: 128,
  }),
})

export const setNodeOptions = sdk.Action.withInput(
  'set-node-options',
  async () => ({
    name: i18n('Configure Node'),
    description: i18n(
      'Set the chain network, storage mode, and web UI login. Saving restarts the service.',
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
      webuiUser: 'scruple',
    }
    return { mode: s.mode, network: s.network, webuiUser: s.webuiUser || 'scruple' }
  },
  async ({ effects, input }) => {
    const user = (input.webuiUser || 'scruple').trim() || 'scruple'
    // An empty password field means "keep the current login" — never
    // blank out or regenerate a working credential by saving the form.
    // A new password goes to the credential FILE (excluded from backups),
    // never the store (audit pass 1, MEDIUM); the revision bump makes
    // main.ts re-render the daemon so the entrypoint applies it.
    if (input.webuiPass) {
      await webuiCredentialsFile.write(effects, credFileText(user, input.webuiPass))
    }
    const cur = await storeJson.read().once()
    return storeJson.merge(effects, {
      network: input.network,
      mode: input.mode,
      webuiUser: user,
      webuiLoginRev: input.webuiPass
        ? ((cur?.webuiLoginRev ?? 0) as number) + 1
        : ((cur?.webuiLoginRev ?? 0) as number),
    })
  },
)
