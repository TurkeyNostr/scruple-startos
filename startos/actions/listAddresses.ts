import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { walletSecrets } from '../fileModels/walletSecrets.json'
import { runScruple, walletPath } from '../utils'

export const listAddresses = sdk.Action.withoutInput(
  'list-addresses',

  async () => ({
    name: i18n('List Addresses'),
    description: i18n(
      'Show all addresses stored in the default wallet of the selected network. Works while the node is stopped; the wallet stays decrypted only in memory.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    const network = (await storeJson.read((s) => s.network).once()) ?? 'mainnet'
    const passphrase = await walletSecrets.read((s) => s[network]).once()
    if (!passphrase) {
      throw new Error(
        i18n(
          'No stored passphrase for this network. Use Create Wallet or Recover Wallet first.',
        ),
      )
    }

    const stdout = await runScruple(
      effects,
      ['scruple', 'wallet', 'list', '--network', network, '--wallet', walletPath(network)],
      { env: { SCRUPLE_PASSPHRASE: passphrase } },
    )

    return {
      version: '1',
      title: i18n('Addresses'),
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
