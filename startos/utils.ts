import { sdk } from './sdk'

// uiPort is the port the daemon serves the KasmVNC web client on: main.ts
// health-checks it, and interfaces.ts binds it to the LAN.
export const uiPort = 6901

// lanPoolPort is the LAN mining gateway (allowlisted RPC proxy for the
// upstream headless miner). Fixed port so the StartOS interface can bind it.
export const lanPoolPort = 18339

// ---- path + exec helpers shared by the wallet actions ----------------------

export const networks = ['mainnet', 'testnet', 'devnet'] as const
export type Network = (typeof networks)[number]

// Per-network node data dir; the entrypoint derives --data-dir from this too.
export const dataPath = (network: Network) => `/data/${network}`

// The package's one managed wallet per network. It lives in the GUI's
// wallets/ directory (a "default" entry in the GUI's wallet list) so the GUI
// and the StartOS actions always operate on the same wallet file.
export const walletPath = (network: Network) =>
  `${dataPath(network)}/wallets/default.json`

// Run the scruple CLI in a one-shot subcontainer with the main volume mounted
// at /data. Secrets are passed via env (never argv, so they stay out of
// process lists); the recovery phrase can be passed via stdin. Throws with
// the CLI's stderr when the command fails.
export async function runScruple(
  effects: Parameters<typeof sdk.SubContainer.withTemp>[0],
  args: string[],
  opts: { env?: Record<string, string>; input?: string; timeout?: number } = {},
): Promise<string> {
  const res = await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'main' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes.main,
      subpath: null,
      mountpoint: '/data',
      readonly: false,
    }),
    args.join(' '),
    async (sub) =>
      sub.exec(args, {
        env: opts.env,
        input: opts.input,
        timeout: opts.timeout ?? 120000,
        user: 'scruple',
      }),
  )
  if (res.exitCode || res.exitSignal) {
    const err = String(res.stderr).trim()
    throw new Error(
      err || `scruple exited with code ${res.exitCode || res.exitSignal}`,
    )
  }
  return String(res.stdout)
}
