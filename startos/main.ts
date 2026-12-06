import { i18n } from './i18n'
import { sdk } from './sdk'
import { uiPort } from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Scruple!'))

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
    exec: { command: ['/usr/local/bin/entrypoint.sh'] },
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
