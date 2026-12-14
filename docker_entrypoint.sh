#!/bin/sh
# StartOS entrypoint: KasmVNC (X server + websocket streaming client) + the
# real GUI. The GUI embeds the full node, wallet, and miner, so this one
# process is the entire service. RPC stays bound to loopback; the cookie
# lands in the data dir.
#
# Runs as root: StartOS mounts volume roots root-owned, so /data setup must
# happen here; every long-running process drops to the unprivileged `scruple`
# user below so runtime files (wallet, cookie, chain) are owned by that user —
# the same uid the wallet-action subcontainers exec as.
set -eu

: "${SCRUPLE_NETWORK:=mainnet}"
: "${SCRUPLE_MODE:=full}"

# One data dir per network so switching networks keeps both chains.
DATA_DIR="/data/$SCRUPLE_NETWORK"
mkdir -p "$DATA_DIR"

DROP=""
if [ "$(id -u)" = "0" ]; then
  # Non-recursive chowns: contents are created by the scruple user and keep
  # their ownership; only the mount root and network dir need fixing.
  chown scruple:scruple /data "$DATA_DIR"
  DROP="runuser -u scruple --"
fi
# The GUI lists wallets from <data-dir>/wallets and SILENTLY shows an empty
  # list if the dir is missing or unreadable (upstream wallet_store.rs swallows
  # the read_dir error). Guarantee it exists and is owned by the GUI user.
  mkdir -p "$DATA_DIR/wallets"
  [ "$(id -u)" = "0" ] && chown scruple:scruple "$DATA_DIR/wallets"
  # v0.1.3 hygiene (external review 2026-12-13, path corrected by audit):
  # older package versions stored the wallet passphrase in plaintext at the
  # VOLUME ROOT via the (since removed) StartOS wallet actions
  # (fileModel: sdk.volumes.main + './wallet-secrets.json' → /data/…), while
  # the GUI's own data dir is /data/<network>/. Nothing reads it anymore —
  # the passphrase lives only in the GUI session — so a leftover file is
  # dead attack surface. Delete both candidate paths.
  rm -f /data/wallet-secrets.json 2>/dev/null || true
  rm -f "$DATA_DIR/wallet-secrets.json" 2>/dev/null || true

# StartOS re-runs this entrypoint in the SAME container after a daemon crash,
# and the previous attempt's children survive it — stale listeners on
# 5900/6901/18339 then break every restart ("Address already in use"), as does
# a leftover X lock ("Server is already active for display 0").
# NOTE: pkill/procps is NOT in debian:bookworm-slim — scan /proc directly.
for D in /proc/[0-9]*; do
  [ "$(basename "$D")" = "$$" ] && continue
  CMD="$(tr '\0' ' ' < "$D/cmdline" 2>/dev/null)" || continue
  case "$CMD" in
    *Xkasmvnc*|*Xvfb*|*x11vnc*|*websockify*|*kasmvnc*|*scruple-pool-proxy*|*python3*|*scruple-gui*|*openbox*)
      kill "${D#/proc/}" 2>/dev/null || true
      ;;
  esac
done
sleep 1
for D in /proc/[0-9]*; do
  [ "$(basename "$D")" = "$$" ] && continue
  CMD="$(tr '\0' ' ' < "$D/cmdline" 2>/dev/null)" || continue
  case "$CMD" in
    *Xkasmvnc*|*Xvfb*|*x11vnc*|*websockify*|*kasmvnc*|*scruple-pool-proxy*|*python3*|*scruple-gui*|*openbox*)
      kill -9 "${D#/proc/}" 2>/dev/null || true
      ;;
  esac
done

# Xvfb only auto-creates /tmp/.X11-unix as root; an unprivileged Xvfb (ours)
# needs it to pre-exist with permissive perms. Clear any stale lock/socket too.
rm -f /tmp/.X0-lock /tmp/.X1-lock /tmp/.X11-unix/X0 /tmp/.X11-unix/X1
mkdir -p /tmp/.X11-unix
chmod 1777 /tmp/.X11-unix

# The GUI is a real X11 client — it must look at the virtual display.
export DISPLAY=:0

# Web UI credentials (KasmVNC login). SINGLE SOURCE OF TRUTH:
#   /data/webui-credentials.txt — the volume ROOT, the same path the
#   Set Web UI Login / Show Web UI Credentials actions and the init
#   migration read and write (fileModel: sdk.volumes.main +
#   './webui-credentials.txt'). Issue #1 (2026-12-14): this entrypoint used
#   to keep its copy in the NETWORK SUBDIR (/data/<network>/), so the
#   action's new login was written where the entrypoint never looked — the
#   change never survived a restart and "Show" displayed a password KasmVNC
#   rejected. Both now use the root path; the subdir copy is migrated up on
#   first boot so existing installs keep their login.
#   Priority:
#   1. The credential file itself (written by the actions, by the migration
#      below from a pre-fix install, or by SCRUPLE_WEBUI_PASS on
#      Umbrel/plain docker — see below).
#   2. On a fresh volume with no file at all, a strong RANDOM login is
#      generated and printed to the service log (Wasabi StartOS-style
#      provisioning, user decision 2026-12-13). The web UI is
#      password-protected from its very first boot — there is no
#      unauthenticated setup window for a LAN attacker to race. StartOS
#      users view/replace the login via the package actions (Show Web UI
#      Credentials / Set Web UI Login); on Umbrel/plain docker it lives in
#      this log line and SCRUPLE_WEBUI_PASS in the compose file.
# The [diag] block below surfaces the login state in the service log.
CRED_FILE="/data/webui-credentials.txt"
LEGACY_CRED_FILE="$DATA_DIR/webui-credentials.txt"
# One-time migration up from the pre-fix network-subdir location.
if [ ! -f "$CRED_FILE" ] && [ -f "$LEGACY_CRED_FILE" ]; then
  mv "$LEGACY_CRED_FILE" "$CRED_FILE"
  echo "[setup] migrated web UI credentials from $LEGACY_CRED_FILE to $CRED_FILE"
fi
# Audit re-run 2026-12-15: when BOTH copies exist (the exact state issue #1
# created — an action wrote the root file while the pre-fix entrypoint kept
# the subdir copy), the root file is authoritative. Delete the stale subdir
# copy so no plaintext credential survives outside the single source of
# truth. (if-form: a bare `cond && rm` under set -e would abort the
# entrypoint on volumes where the root file is somehow absent.)
if [ -f "$CRED_FILE" ]; then
  rm -f "$LEGACY_CRED_FILE" 2>/dev/null || true
fi
WEBUI_USER="${SCRUPLE_WEBUI_USER:-scruple}"
# Default-empty under `set -u`: with no platform-configured pass (Umbrel)
# the bare read below would abort the entrypoint (dash: "parameter not set").
: "${SCRUPLE_WEBUI_PASS:=}"
# Defensive: the username goes into a passwd file and a shell-free printf,
# but keep it to a sane charset anyway.
case "$WEBUI_USER" in
  '' | *[!A-Za-z0-9._-]*) WEBUI_USER=scruple ;;
esac
if [ -n "$SCRUPLE_WEBUI_PASS" ]; then
  if [ "${#SCRUPLE_WEBUI_PASS}" -ge 6 ]; then
    WEBUI_PASS="$SCRUPLE_WEBUI_PASS"
    {
      printf 'Scruple web UI login (KasmVNC)\n'
      printf 'user: %s\n' "$WEBUI_USER"
      printf 'password: %s\n' "$WEBUI_PASS"
    } > "$CRED_FILE"
  else
    echo "[warn] web UI password from config shorter than 6 chars; keeping existing login"
  fi
fi
if [ ! -f "$CRED_FILE" ]; then
  # No env password and no cred file = fresh volume (Umbrel/plain docker).
  # StartOS sets the login through the action UI (setWebuiLogin writes the
  # root credential file directly); SCRUPLE_WEBUI_PASS from config is no
  # longer used on StartOS (main.ts passes only webuiUser). Generate a
  # strong random login and print it to the service log — the retrieval
  # surface on platforms without action UIs. 20 chars of a-z0-9 ≈ 119 bits.
  WEBUI_PASS="$(head -c 64 /dev/urandom | tr -dc 'a-z0-9' | head -c 20)"
  while [ "${#WEBUI_PASS}" -lt 20 ]; do
    # tr can theoretically under-deliver on a short read; keep drawing.
    WEBUI_PASS="$WEBUI_PASS$(head -c 64 /dev/urandom | tr -dc 'a-z0-9' | head -c 20)"
    WEBUI_PASS="$(printf '%s' "$WEBUI_PASS" | head -c 20)"
  done
  {
    printf 'Scruple web UI login (KasmVNC)\n'
    printf 'user: %s\n' "$WEBUI_USER"
    printf 'password: %s\n' "$WEBUI_PASS"
  } > "$CRED_FILE"
  echo "[setup] generated web UI login — user: $WEBUI_USER  password: $WEBUI_PASS"
  echo "[setup] (change it via SCRUPLE_WEBUI_PASS or the Set Web UI Login action)"
  GATED=0
else
  GATED=0
fi
[ "$(id -u)" = "0" ] && chown scruple:scruple "$CRED_FILE" 2>/dev/null || true
# 0600: the plaintext GUI login must not be world-readable inside the
# container (audit pass 2, INFO). Owner (scruple after chown) can read it.
chmod 600 "$CRED_FILE" 2>/dev/null || true
# `|| true`: on a fresh volume the file may not exist yet (checked below);
# without it the failed sed's exit status kills the script under `set -e`
# right after the locked diag — restart loop, form never starts.
WEBUI_PASS="$(sed -n 's/^password: //p' "$CRED_FILE" 2>/dev/null || true)"
# The cred file is the source of truth for BOTH fields: it may carry a
# username chosen under Set Web UI Login, while SCRUPLE_WEBUI_USER only
# carries the platform config value. Parse-and-override so the login
# provisioned for KasmVNC matches what's actually in the file — otherwise a
# user who picked their own username can never log in with it.
WEBUI_USER_FILE="$(sed -n 's/^user: //p' "$CRED_FILE" 2>/dev/null || true)"
case "$WEBUI_USER_FILE" in
  [A-Za-z0-9._-]*) WEBUI_USER="$WEBUI_USER_FILE" ;;
esac
# kasmvncpasswd prompts Password/Verify on the tty; with a pipe on stdin it
# reads both from stdin, so this stays fully non-interactive. Re-provisioned
# every start: the hash lives in the container home dir, which an image
# upgrade replaces — the cred file on the volume is the source of truth.
# -r -w -o are PERMISSION flags (read/write/owner), not "write password":
# a password-only `-w` entry is a non-owner, and every /api/ call from a
# non-owner gets a bare 401 — the web client breaks right after login.
if [ "$GATED" = 0 ]; then
  # `|| rc=$?` keeps `set -e` from aborting the whole entrypoint if
  # provisioning fails — that must degrade to the locked placeholder, not
  # to a crash loop.
  KASMPASSWD_RC=0
  printf '%s\n%s\n' "$WEBUI_PASS" "$WEBUI_PASS" \
    | $DROP kasmvncpasswd -u "$WEBUI_USER" -r -w -o || KASMPASSWD_RC=$?
  echo "[diag] kasmpasswd rc=$KASMPASSWD_RC: $(ls -l /home/scruple/.kasmpasswd 2>&1 | awk '{print $5, $6, $7, $8, $9}')"
  # Defense in depth: if provisioning failed for any reason, fall back to
  # the locked placeholder instead of starting a GUI whose BasicAuth can
  # never succeed (no .kasmpasswd = every login rejected, and the client
  # shows a bare auth-failure banner). The node and LAN gateway below are
  # unaffected either way.
  if [ "$KASMPASSWD_RC" != "0" ] || ! runuser -u scruple -- test -f /home/scruple/.kasmpasswd; then
    echo "[warn] kasmvncpasswd provisioning failed — keeping the web UI locked (complete the 'Set Web UI Login' task or use Configure Node)"
    GATED=1
  fi
fi

# Storage mode -> node flags. Prune and txindex are mutually exclusive
# upstream; full is the default.
set -- --network "$SCRUPLE_NETWORK" --data-dir "$DATA_DIR" --rpc 127.0.0.1:18332
case "$SCRUPLE_MODE" in
  prune)
    : "${SCRUPLE_PRUNE_BLOCKS:=2016}"
    set -- "$@" --prune "$SCRUPLE_PRUNE_BLOCKS"
    ;;
  txindex)
    set -- "$@" --txindex
    ;;
esac

# KasmVNC: this IS the X server (Xvnc fork) — no separate Xvfb, x11vnc or
# websockify. It serves its own streaming web client with two-way clipboard
# sync and a login prompt. Every non-default setting is a CLI flag because
# Xvnc does not read kasmvnc.yaml (that's the perl wrapper's job):
#   -UseIPv6 0       MANDATORY: KasmVNC 1.5.2 gives each WebsocketListener an
#                    abstract unix socket named "KasmVNCSock<PID>"; with both
#                    families bound, the second listener's bind collides and
#                    the server dies with "failed to bind socket: Address
#                    already in use" — on any machine, even with defaults.
#   -SendPrimary 1   highlight-to-copy: the X PRIMARY selection (mouse
#                    selection) is pushed to the browser clipboard panel too.
#   -httpd <dir>     MANDATORY: serves the web client. Without it the
#                    compiled-in default (/usr/local/share/kasmvnc/www) does
#                    not exist in the deb image, and every page GET after a
#                    SUCCESSFUL login closes the connection with 0 bytes —
#                    the browser shows ERR_EMPTY_RESPONSE ("This page isn't
#                    working"), looking exactly like a rejected password.
#   -interface/-websocketPort: serve the LAN on the StartOS UI port 6901.
# -xkbdir pins the keymap source (same reason as the old Xvfb flags).
if [ "$GATED" = 1 ]; then
  # GUI locked: this now only happens if kasmvncpasswd provisioning failed
  # above (defense in depth) — a fresh volume ALWAYS has a generated login.
  # Static placeholder points the user at the recovery paths.
  mkdir -p /tmp/webui-gate
  cat > /tmp/webui-gate/index.html <<'HTML'
<!doctype html><html><head><meta charset="utf-8"><title>Scruple — web UI locked</title>
<style>body{background:#14171c;color:#e6e6e6;font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0}main{max-width:34rem;padding:2rem;text-align:center;line-height:1.5}code{background:#242a33;padding:.2em .5em;border-radius:.3em}</style></head>
<body><main>
<h1>🔒 Scruple web UI is locked</h1>
<p>Something went wrong provisioning the web UI login. Check the service log for the generated login, or set a new one:<br>StartOS → Scruple → <b>Actions</b> → <b>Set Web UI Login</b>.<br>Saving restarts the service and this page becomes the wallet GUI.</p>
<p>Algo falló al configurar el acceso. Consulta el registro del servicio o establece uno nuevo en StartOS → Scruple → <b>Acciones</b> → <b>Set Web UI Login</b>.</p>
</main></body></html>
HTML
  echo "[diag] serving webui-gate placeholder on 6901"
  $DROP python3 -m http.server 6901 --bind 0.0.0.0 --directory /tmp/webui-gate &
  SETUP_PID=$!
else
  $DROP Xkasmvnc :0 -geometry 1280x800 -depth 24 \
    -websocketPort 6901 -interface 0.0.0.0 -UseIPv6 0 -SendPrimary 1 \
    -nolisten tcp -xkbdir /usr/share/X11/xkb \
    -httpd /usr/share/kasmvnc/www \
    -SecurityTypes None &
  # -SecurityTypes None is MANDATORY for direct Xkasmvnc launches: the web
  # client requests VncAuth(2) for the VNC session unless the server offers
  # None, and VncAuth verifies against the classic ~/.vnc/passwd (never
  # created here) — every login then ends in the red banner
  # "Authentication failure: No password configured for VNC Auth" even
  # though the BasicAuth login succeeded. None defers auth to the HTTP
  # BasicAuth layer, which is exactly what kasmvncpasswd provisions.
  # (Reproduced locally against the real 1.5.2 binary: without the flag the
  # client picks VncAuth(2) and fails; with it, None(1) and the session
  # opens. The perl wrapper normally pulls this from kasmvnc_defaults.yaml
  # — a direct launch never reads that file.)
  sleep 1
fi

# [diag] one-shot state, readable in the StartOS service log.
echo "[diag] xkbcomp: $(command -v xkbcomp || echo MISSING)"
if [ "$GATED" = 0 ]; then
  echo "[diag] keymap:"
  $DROP setxkbmap -print 2>&1 | head -4 || true
fi
echo "[diag] webui login: user=$WEBUI_USER (file: $CRED_FILE)"
echo "[diag] wallets dir:"
ls -la "$DATA_DIR/wallets" 2>&1 || true

if [ "$GATED" = 0 ]; then
  # Window manager: X11 delivers keyboard input only to the window with INPUT
  # FOCUS, and assigning focus is a WM's job. Without one, clicks work
  # (pointer events need no focus) but every keystroke is lost — regardless
  # of XKB state. openbox auto-focuses the single GUI window. No config
  # needed for a kiosk.
  $DROP openbox &
fi

# LAN mining gateway: allowlisted RPC proxy (templates/blocks/info only).
# Listens always so the StartOS interface stays reachable; it self-gates on
# SCRUPLE_LAN_POOL and explains itself when disabled. The node's .cookie is
# injected server-side and never handed to LAN miners.
$DROP env SCRUPLE_COOKIE_PATH="$DATA_DIR/.cookie" \
  python3 /usr/local/bin/scruple-pool-proxy.py &

# No exec: the shell stays as supervisor so that when StartOS stops/restarts
# the daemon, the trap tears down the background children too — otherwise
# they orphan and hold their ports on the next start.
export LIBGL_ALWAYS_SOFTWARE=1
cleanup() {
  trap - EXIT INT TERM
  kill $(jobs -p) 2>/dev/null || true
  sleep 1
  kill -9 $(jobs -p) 2>/dev/null || true
}
trap cleanup EXIT INT TERM

if [ "$GATED" = 1 ]; then
  # Supervisor wait on the placeholder server (only reachable when
  # kasmvncpasswd provisioning failed). Completing the Set Web UI Login
  # action on StartOS restarts the daemon, which retries provisioning.
  wait "$SETUP_PID" || exit $?
else
  $DROP scruple-gui "$@" &
  GUI_PID=$!
  wait "$GUI_PID" || exit $?
fi
