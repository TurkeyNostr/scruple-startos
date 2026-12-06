import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { walletSecrets } from '../fileModels/walletSecrets.json'
import { dataPath, runScruple, walletPath } from '../utils'

const { InputSpec, Value } = sdk

export const sendXSL = sdk.Action.withInput(
  'send-xsl',

  async () => ({
    name: i18n('Send XSL'),
    description: i18n(
      'Build, sign, and broadcast a transaction from the default wallet of the selected network. The passphrase is decrypted from the StartOS secrets store — nothing is typed or logged. Requires a running node.',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),

  InputSpec.of({
    to: Value.text({
      name: i18n('Recipient Address'),
      description: i18n('The Bech32m address of the recipient, e.g. xsl1….'),
      required: true,
      default: null,
      placeholder: 'xsl1…',
      minLength: 20,
    }),
    amount: Value.text({
      name: i18n('Amount (XSL)'),
      description: i18n(
        'Amount to send in Scruples, up to 8 decimals. Leave empty when Send Max is enabled.',
      ),
      required: false,
      default: null,
      placeholder: '0.00',
      patterns: [
        {
          regex: '^[0-9]+(\\.[0-9]{1,8})?$',
          description: i18n('Must be a decimal amount, up to 8 decimal places.'),
        },
      ],
    }),
    sendMax: Value.toggle({
      name: i18n('Send Max'),
      description: i18n(
        'Sweep all spendable funds, minus fees, into a single output. Overrides the amount field.',
      ),
      default: false,
    }),
    fastFluff: Value.toggle({
      name: i18n('Fast Broadcast (skip Dandelion++)'),
      description: i18n(
        'Broadcast immediately instead of the default privacy-preserving stem delay. Use when the recipient needs the transaction at once, e.g. zero-confirmation commerce.',
      ),
      default: false,
    }),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    if (!input.sendMax && !input.amount) {
      throw new Error(
        i18n('Enter an amount or enable Send Max.'),
      )
    }
    if (input.sendMax && input.amount) {
      throw new Error(
        i18n('Enable Send Max or enter an amount, not both.'),
      )
    }

    const network = (await storeJson.read((s) => s.network).once()) ?? 'mainnet'
    const path = walletPath(network)
    const passphrase = await walletSecrets
      .read((s) => s[network])
      .once()
    if (!passphrase) {
      throw new Error(
        i18n(
          'No stored passphrase for this network. Use Create Wallet or Recover Wallet first.',
        ),
      )
    }

    const args = [
      'scruple',
      'send',
      '--wallet',
      path,
      '--data-dir',
      dataPath(network),
      '--network',
      network,
      '--to',
      input.to.trim(),
    ]
    if (input.sendMax) args.push('--send-max')
    else args.push('--amount', input.amount!)
    if (input.fastFluff) args.push('--fast-fluff')

    await runScruple(effects, args, {
      env: { SCRUPLE_PASSPHRASE: passphrase },
      timeout: 300000,
    })

    return {
      version: '1',
      title: i18n('Transaction Sent'),
      message: i18n(
        'The transaction was broadcast. It becomes visible to explorers and wallets as it propagates (immediately with Fast Broadcast, otherwise after the Dandelion++ stem).',
      ),
      result: null,
    }
  },
)
