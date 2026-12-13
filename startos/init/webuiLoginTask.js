import { i18n } from '../i18n';
import { sdk } from '../sdk';
import { storeJson } from '../fileModels/store.json';
import { setWebuiLogin } from '../actions/setWebuiLogin';
// First-install task (the "tasks" checklist other apps use): raise a
// "Set Web UI Login" notification pointing at the dedicated action, for as
// long as no web UI login has been saved.
//
// Why a conditional watcher instead of a self-clearing trigger: the OS has
// no condition that lets a task clear itself — the old implementation used
// condition 'input-not-matches' with an empty match spec, which is
// vacuously unsatisfiable, so the task never went away. The working
// pattern is: init raises the task ONLY while the password is unset.
// Saving the action persists the password and restarts the daemon, the
// next init finds it set and stops raising the task, and clearTask sweeps
// any copy left behind by older builds.
//
// Replay ids to sweep: tasks created without an explicit replayId get the
// DEFAULT id `${packageId}:${actionId}` = 'scruple:set-webui-login' (that
// is the id the old broken build's task carries), and one intermediate
// build used 'webui-login-task'. Clear both; create new tasks WITHOUT a
// custom replayId so they always land on the default id.
const STALE_TASK_IDS = ['scruple:set-webui-login', 'webui-login-task'];
export const webuiLoginTask = sdk.setupOnInit(async (effects) => {
    const store = await storeJson.read().const(effects);
    const pass = store?.webuiPass ?? '';
    if (pass.length >= 6) {
        // Login already chosen — sweep any stale task copy from older builds.
        await sdk.action.clearTask(effects, ...STALE_TASK_IDS);
        return;
    }
    await sdk.action.createOwnTask(effects, setWebuiLogin, 'important', {
        reason: i18n('Set your web UI login to unlock the wallet GUI'),
    });
});
