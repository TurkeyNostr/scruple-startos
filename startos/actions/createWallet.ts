import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { walletSecrets } from '../fileModels/walletSecrets.json'
import { runScruple, walletPath } from '../utils'

const { InputSpec, Value } = sdk

export const createWallet = sdk.Action.withInput(
  'create-wallet',

  async ({ effects }) => {
    const network = (await storeJson.read((s) => s.network).once()) ?? 'mainnet'
    return {
      name: i18n('Create Wallet'),
      description: i18n(
        'Create a new HD wallet for {network}, encrypted at rest (Argon2id + ChaCha20-Poly1305). Encryption is always on — the package refuses to create a wallet without a passphrase.',
      ).replace('{network}', network),
      warning: null,
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  InputSpec.of({
    passphrase: Value.text({
      name: i18n('Wallet Passphrase'),
      description: i18n(
        'Encrypts the wallet at rest. StartOS stores it so wallet actions work without retyping it, and it is never included in backups. Use a unique passphrase you do not use anywhere else.',
      ),
      required: true,
      masked: true,
      default: { charset: 'a-z,A-Z,0-9', len: 32 },
      generate: { charset: 'a-z,A-Z,0-9', len: 32 },
    }),
  }),

  async () => ({}),

  async ({ effects, input }) => {
    const network = (await storeJson.read((s) => s.network).once()) ?? 'mainnet'
    const path = walletPath(network)

    // `wallet new` on an existing file derives an extra address instead of
    // erroring — check first so "create" can never silently touch a wallet.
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

    await runScruple(effects, ['mkdir', '-p', path.slice(0, path.lastIndexOf('/'))])
    const stdout = await runScruple(
      effects,
      ['scruple', 'wallet', 'new', '--encrypt', '--wallet', path],
      { env: { SCRUPLE_PASSPHRASE: input.passphrase } },
    )

    // Persist the passphrase for the other wallet actions. Backups exclude
    // this file; the mnemonic shown below is the real recovery path.
    await walletSecrets.merge(effects, { [network]: input.passphrase })

    const mnemonic = stdout.match(/^\s*Mnemonic:\s*(.+)$/m)?.[1]?.trim()
    const address = stdout.match(/^\s*\[0\]\s+(\S+)$/m)?.[1]

    if (!mnemonic) {
      // Never lose the phrase: fall back to the raw CLI output, masked.
      return {
        version: '1',
        title: i18n('Wallet Created'),
        message: i18n(
          'Write down the recovery phrase and store it offline. It is the only way to recover this wallet — StartOS backups deliberately exclude the wallet passphrase.',
        ),
        result: {
          type: 'multiline',
          value: stdout,
          copyable: true,
          qr: false,
          masked: true,
          filename: null,
        },
      }
    }

    return {
      version: '1',
      title: i18n('Wallet Created'),
      message: i18n(
        'Write down the recovery phrase and store it offline. It is the only way to recover this wallet — StartOS backups deliberately exclude the wallet passphrase.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Receive Address'),
            description: null,
            value: address ?? '',
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'multiline',
            name: i18n('Recovery Phrase (24 words)'),
            description: null,
            value: mnemonic,
            masked: true,
            qr: false,
            copyable: true,
            filename: null,
          },
        ],
      },
    }
  },
)
