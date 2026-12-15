import { sdk } from './sdk'

// uiPort is the port the daemon serves the KasmVNC web client on: main.ts
// health-checks it, and interfaces.ts binds it to the LAN.
export const uiPort = 6901

// lanPoolPort is the LAN mining gateway (allowlisted RPC proxy for the
// upstream headless miner). Fixed port so the StartOS interface can bind it.
export const lanPoolPort = 18339
