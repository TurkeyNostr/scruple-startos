import { i18n } from './i18n'
import { sdk } from './sdk'
import { lanPoolPort, uiPort } from './utils'
import { storeJson } from './fileModels/store.json'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Scruple!'))

  // Read node options reactively: saving the Configure Node action restarts
  // the daemon with the new flags. Storage mode translates to entrypoint flags.
  const options = (await storeJson
    .read((s) => ({
      network: s.network,
      mode: s.mode,
      lanPool: s.lanPool,
      webuiUser: s.webuiUser,
    }))
    .const(effects)) ?? {
    network: 'mainnet' as const,
    mode: { selection: 'full' as const },
    lanPool: false,
    webuiUser: 'scruple',
  }

  return sdk.Daemons.of(effects).addDaemon('gui', {
    subcontainer: sdk.SubContainer.of(
      effects,
      { imageId: 'main' },
      sdk.Mounts.of().mountVolume({
        volume: sdk.volumes.main,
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
        SCRUPLE_LAN_POOL: options.lanPool ? '1' : '0',
        SCRUPLE_WEBUI_USER: options.webuiUser || 'scruple',
        // The password is intentionally NOT passed as env: it lives only in
        // webui-credentials.txt on the volume (audit pass 1 — env in the
        // daemon spec is readable via the StartOS UI, and store.json leaked
        // into backups). The entrypoint reads the file directly.
      },
    },
    // The daemon serves the KasmVNC web client on uiPort, and the LAN mining
    // gateway listens on lanPoolPort (it answers even when disabled, with an
    // explanation). If both ports answer, the whole stack is up.
    ready: {
      display: i18n('Web Interface'),
      fn: () =>
        // Pool gateway first (it must always listen), then the web UI — the
        // UI check's result is the one reported.
        sdk.healthCheck
          .checkPortListening(effects, lanPoolPort, {
            successMessage: i18n('The LAN mining gateway is ready'),
            errorMessage: i18n('The LAN mining gateway is not ready'),
          })
          .then(() =>
            sdk.healthCheck.checkPortListening(effects, uiPort, {
              successMessage: i18n('The web interface is ready'),
              errorMessage: i18n('The web interface is not ready'),
            }),
          ),
    },
    requires: [],
  })
})
