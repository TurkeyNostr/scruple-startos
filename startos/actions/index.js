import { sdk } from '../sdk';
import { lanMiningGuide } from './lanMiningGuide';
import { setNodeOptions } from './setNodeOptions';
import { setWebuiLogin } from './setWebuiLogin';
import { toggleLanPool } from './toggleLanPool';
// The GUI is the primary wallet surface (upstream scruple-gui covers
// create/recover/send/balance/addresses better than CLI wrappers could).
// StartOS actions are for what the GUI can't reach: node config and the
// LAN mining gateway. No wallet actions here — a hidden action that
// duplicates a visible GUI button is just confusion.
export const actions = sdk.Actions.of()
    .addAction(setNodeOptions)
    .addAction(setWebuiLogin)
    .addAction(toggleLanPool)
    .addAction(lanMiningGuide);
