import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { lanPoolPort } from '../utils'

export const lanMiningGuide = sdk.Action.withoutInput(
  'lan-mining-guide',

  async () => ({
    name: i18n('LAN Mining Guide'),
    description: i18n(
      'How to mine against this node from other machines on your network: enable LAN Mining, install the upstream Scruple CLI on the mining machine, and run its headless miner.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  async () => ({
    version: '1',
    title: i18n('LAN Mining Guide'),
    message: [
      i18n(
        '1. Enable LAN Mining (see the LAN Mining action). The gateway then proxies only chain-data methods — info, block templates, and block submission — and keeps the node RPC cookie on this server.',
      ),
      i18n(
        '2. On any LAN machine, install the upstream Scruple CLI: download a release binary from the Scruple GitHub releases page, or build from source with cargo.',
      ),
      i18n(
        '3. Run the headless miner below. Each machine mines full blocks straight to the address you give it — no shares, no pool fee, no third party. Expect lumpy rewards: with 1 XSL per 5 minutes network-wide, solo luck is random.',
      ),
      i18n(
        'Full-Memory mode needs ~2 GB RAM per machine; drop --full-mem on small devices (uses ~256 MB).',
      ),
      i18n(
        'Prefer pooled rewards? A community pool (Argonpool, 1% fee) exists — but it requires their patched miner binary and trusting their accounting. This gateway is the trust-minimized alternative.',
      ),
    ].join('\n\n'),
    result: {
      type: 'single',
      name: i18n('Mine command (per machine)'),
      description: null,
      value:
        'scruple mine --continuous --rpc http://<server-ip>:' +
        lanPoolPort +
        ' --to <your xsl1 address> --threads 4 --full-mem',
      masked: false,
      copyable: true,
      qr: false,
      launchable: false,
    },
  }),
)
