import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { setWebuiLogin } from '../actions/setWebuiLogin'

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
// next init finds it set and stops raising the task, and the stable
// replayId lets us sweep any stale copy left behind by older builds
// (whose broken trigger could never clear it).
const TASK_REPLAY_ID = 'webui-login-task'

export const webuiLoginTask = sdk.setupOnInit(async (effects) => {
  const store = await storeJson.read().const(effects)
  const pass = store?.webuiPass ?? ''
  if (pass.length >= 6) {
    // Login already chosen — sweep any stale task copy from older builds.
    await sdk.action.clearTask(effects, TASK_REPLAY_ID)
    return
  }
  await sdk.action.createOwnTask(effects, setWebuiLogin, 'important', {
    reason: i18n('Set your web UI login to unlock the wallet GUI'),
    replayId: TASK_REPLAY_ID,
  })
})
