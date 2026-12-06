import { i18n } from './i18n'
import { sdk } from './sdk'
import { lanPoolPort, uiPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const multi = sdk.MultiHost.of(effects, 'ui')
  const origin = await multi.bindPort(uiPort, {
    protocol: 'http',
    preferredExternalPort: 6901,
  })

  const ui = sdk.createInterface(effects, {
    name: i18n('Scruple GUI'),
    id: 'ui',
    description: i18n(
      'The Scruple desktop wallet GUI, streamed to your browser',
    ),
    type: 'ui',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })

  // LAN mining gateway: an allowlisted RPC proxy for the upstream headless
  // miner. It listens whenever the service runs and refuses politely while
  // the feature is off (see docker/scruple-pool-proxy.py).
  const poolMulti = sdk.MultiHost.of(effects, 'lan-pool')
  const poolOrigin = await poolMulti.bindPort(lanPoolPort, {
    protocol: 'http',
    preferredExternalPort: lanPoolPort,
  })
  const poolUi = sdk.createInterface(effects, {
    name: i18n('LAN Mining Gateway'),
    id: 'lan-pool',
    description: i18n(
      'Mining gateway for other machines on your network. Enable it with the LAN Mining action, then run the upstream headless miner against this address.',
    ),
    type: 'api',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })

  return [await origin.export([ui]), await poolOrigin.export([poolUi])]
})
