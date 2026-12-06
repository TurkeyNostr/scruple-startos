import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { walletSecrets } from '../fileModels/walletSecrets.json'
import { dataPath, runScruple, walletPath, type Network } from '../utils'

async function getPassphrase(
  effects: Parameters<typeof runScruple>[0],
): Promise<{ network: Network; passphrase: string }> {
  const network =
    (await storeJson.read((s) => s.network).once()) ?? ('mainnet' as Network)
  const passphrase = await walletSecrets.read((s) => s[network]).once()
  if (!passphrase) {
    throw new Error(
      i18n(
        'No stored passphrase for this network. Use Create Wallet or Recover Wallet first.',
      ),
    )
  }
  return { network, passphrase }
}

export const walletBalance = sdk.Action.withoutInput(
  'wallet-balance',

  async () => ({
    name: i18n('Wallet Balance'),
    description: i18n(
      'Show the mature, immature, and pending outgoing balances of the default wallet of the selected network. Requires a running, synced node.',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    const { network, passphrase } = await getPassphrase(effects)
    const stdout = await runScruple(
      effects,
      [
        'scruple',
        'balance',
        '--wallet',
        walletPath(network),
        '--data-dir',
        dataPath(network),
        '--network',
        network,
      ],
      { env: { SCRUPLE_PASSPHRASE: passphrase }, timeout: 300000 },
    )

    return {
      version: '1',
      title: i18n('Balances'),
      message: null,
      result: {
        type: 'multiline',
        value: stdout.trim(),
        copyable: true,
        qr: false,
        masked: false,
        filename: null,
      },
    }
  },
)
