import { i18n } from './i18n'
import { sdk } from './sdk'
import { uiPort } from './utils'
import { storeJson } from './fileModels/store.json'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Scruple!'))

  // Read node options reactively: saving the Configure Node action restarts
  // the daemon with the new flags. Storage mode translates to entrypoint flags.
  const options = (await storeJson
    .read((s) => ({ network: s.network, mode: s.mode }))
    .const(effects)) ?? {
    network: 'mainnet' as const,
    mode: { selection: 'full' as const },
  }

  return sdk.Daemons.of(effects).addDaemon('gui', {
    subcontainer: sdk.SubContainer.of(
      effects,
      { imageId: 'main' },
      sdk.Mounts.of().mountVolume({
        volumeId: 'main',
        subpath: null,
        mountpoint: '/data',
        readonly: false,
      }),
      'scruple-gui',
    ),
    exec: {
      command: ['/usr/local/bin/entrypoint.sh'],
      env: {
        SCRUPLE_NETWORK: options.network,
        SCRUPLE_MODE: options.mode.selection,
        SCRUPLE_PRUNE_BLOCKS: String(
          options.mode.selection === 'prune' ? options.mode.blocks : '',
        ),
      },
    },
    // The daemon serves the noVNC web client on uiPort; if the port answers,
    // Xvfb, x11vnc, websockify, and scruple-gui are all up.
    ready: {
      display: i18n('Web Interface'),
      fn: () =>
        sdk.healthCheck.checkPortListening(effects, uiPort, {
          successMessage: i18n('The web interface is ready'),
          errorMessage: i18n('The web interface is not ready'),
        }),
    },
    requires: [],
  })
})
