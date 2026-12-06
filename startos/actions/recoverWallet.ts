import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { walletSecrets } from '../fileModels/walletSecrets.json'
import { runScruple, walletPath } from '../utils'

const { InputSpec, Value } = sdk

export const recoverWallet = sdk.Action.withInput(
  'recover-wallet',

  async ({ effects }) => {
    const network = (await storeJson.read((s) => s.network).once()) ?? 'mainnet'
    return {
      name: i18n('Recover Wallet'),
      description: i18n(
        'Recreate the default wallet for {network} from its 24-word recovery phrase, encrypted at rest with a passphrase you choose.',
      ).replace('{network}', network),
      warning: null,
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  InputSpec.of({
    mnemonic: Value.text({
      name: i18n('Recovery Phrase (24 words)'),
      description: i18n(
        'Your 24-word BIP-39 recovery phrase, words separated by spaces.',
      ),
      required: true,
      masked: true,
      default: null,
      placeholder: 'word01 word02 … word24',
      minLength: 24,
    }),
    passphrase: Value.text({
      name: i18n('Wallet Passphrase'),
      description: i18n(
        'Encrypts the recovered wallet at rest. StartOS stores it so wallet actions work without retyping it, and it is never included in backups. Use a unique passphrase you do not use anywhere else.',
      ),
      required: true,
      masked: true,
      default: null,
      generate: { charset: 'a-z,A-Z,0-9', len: 32 },
    }),
    gapLimit: Value.number({
      name: i18n('Address Gap Limit'),
      description: i18n(
        'How many unused addresses to pre-derive from the recovery phrase. Raise it only if the wallet had long runs of unused addresses.',
      ),
      required: false,
      default: 20,
      min: 1,
      max: 1000,
      step: 1,
      integer: true,
    }),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    const network = (await storeJson.read((s) => s.network).once()) ?? 'mainnet'
    const path = walletPath(network)

    // Upstream refuses to overwrite an existing wallet file; check first so
    // the error is a clear action message instead of raw CLI output.
    let exists = false
    try {
      await runScruple(effects, ['test', '-f', path])
      exists = true
    } catch {
      exists = false
    }
    if (exists) {
      throw new Error(
        i18n(
          'A wallet already exists for this network. This package manages one default wallet per network — use the streamed GUI for extra wallets.',
        ),
      )
    }

    const words = input.mnemonic.trim().split(/\s+/)
    if (words.length !== 24) {
      throw new Error(i18n('The recovery phrase must be exactly 24 words.'))
    }

    await runScruple(effects, ['mkdir', '-p', path.slice(0, path.lastIndexOf('/'))])

    // The phrase goes in over stdin, never argv, keeping it out of process
    // lists. Upstream prompts for it when --mnemonic is omitted.
    await runScruple(
      effects,
      [
        'scruple',
        'wallet',
        'recover',
        '--encrypt',
        '--wallet',
        path,
        '--gap-limit',
        String(input.gapLimit ?? 20),
      ],
      {
        env: { SCRUPLE_PASSPHRASE: input.passphrase },
        input: `${input.mnemonic.trim()}\n`,
        timeout: 300000,
      },
    )

    await walletSecrets.merge(effects, { [network]: input.passphrase })

    return {
      version: '1',
      title: i18n('Wallet Recovered'),
      message: i18n(
        'The wallet was recovered and encrypted with your passphrase. Run Wallet Balance once the node is synced to see its funds.',
      ),
      result: null,
    }
  },
)
