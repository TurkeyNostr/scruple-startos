import { i18n } from '../i18n';
import { sdk } from '../sdk';
import { setWebuiLogin } from '../actions/setWebuiLogin';
// First-install task (the "tasks" checklist other apps use): raise a
// "Set Web UI Login" notification pointing at the dedicated action. The OS
// clears it automatically once that action's saved input exists — a task
// trigger of 'input-not-matches' with an empty match spec (set: {} /
// accept: []) is satisfied by ANY saved input. `once` stops it from
// re-appearing after the user dismisses or completes it. Only raised on
// 'install' — updates/restores keep whatever task state the OS already has.
export const webuiLoginTask = sdk.setupOnInit(async (effects, kind) => {
    if (kind !== 'install')
        return;
    await sdk.action.createOwnTask(effects, setWebuiLogin, 'important', {
        reason: i18n('Set your web UI login to unlock the wallet GUI'),
        when: { once: true, condition: 'input-not-matches' },
        input: { kind: 'partial', accept: [], set: {} },
    });
});
