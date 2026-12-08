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

# StartOS re-runs this entrypoint in the SAME container after a daemon crash,
# and the previous attempt's children survive it — stale listeners on
# 5900/6901/18339 then break every restart ("Address already in use"), as does
# a leftover X lock ("Server is already active for display 0").
# NOTE: pkill/procps is NOT in debian:bookworm-slim — scan /proc directly.
for D in /proc/[0-9]*; do
  [ "$(basename "$D")" = "$$" ] && continue
  CMD="$(tr '\0' ' ' < "$D/cmdline" 2>/dev/null)" || continue
  case "$CMD" in
    *Xkasmvnc*|*Xvfb*|*x11vnc*|*websockify*|*kasmvnc*|*scruple-pool-proxy*|*python3*)
      kill "${D#/proc/}" 2>/dev/null || true
      ;;
  esac
done
sleep 1
for D in /proc/[0-9]*; do
  [ "$(basename "$D")" = "$$" ] && continue
  CMD="$(tr '\0' ' ' < "$D/cmdline" 2>/dev/null)" || continue
  case "$CMD" in
    *Xkasmvnc*|*Xvfb*|*x11vnc*|*websockify*|*kasmvnc*|*scruple-pool-proxy*|*python3*)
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

# Web UI credentials (KasmVNC login). Priority:
#   1. A password set in the Config tab (env) wins and is persisted — so the
#      login the user chose survives re-syncs and image upgrades.
#   2. Otherwise the credential file on the persistent volume keeps the
#      existing login stable.
#   3. On a fresh volume, a 16-char password is generated once.
# The [diag] block below surfaces the login in the StartOS service log.
CRED_FILE="$DATA_DIR/webui-credentials.txt"
WEBUI_USER="${SCRUPLE_WEBUI_USER:-scruple}"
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
  {
    printf 'Scruple web UI login (KasmVNC)\n'
    printf 'user: %s\n' "$WEBUI_USER"
    printf 'password: '
    tr -dc 'A-Za-z0-9' </dev/urandom | head -c 16
    printf '\n'
  } > "$CRED_FILE"
fi
[ "$(id -u)" = "0" ] && chown scruple:scruple "$CRED_FILE"
WEBUI_PASS="$(sed -n 's/^password: //p' "$CRED_FILE")"
# kasmvncpasswd prompts Password/Verify on the tty; with a pipe on stdin it
# reads both from stdin, so this stays fully non-interactive. Re-provisioned
# every start: the hash lives in the container home dir, which an image
# upgrade replaces — the cred file on the volume is the source of truth.
# -r -w -o are PERMISSION flags (read/write/owner), not "write password":
# a password-only `-w` entry is a non-owner, and every /api/ call from a
# non-owner gets a bare 401 — the web client breaks right after login.
printf '%s\n%s\n' "$WEBUI_PASS" "$WEBUI_PASS" \
  | $DROP kasmvncpasswd -u "$WEBUI_USER" -r -w -o
echo "[diag] kasmpasswd: $(ls -l /home/scruple/.kasmpasswd 2>&1 | awk '{print $5, $6, $7, $8, $9}')"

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
$DROP Xkasmvnc :0 -geometry 1280x800 -depth 24 \
  -websocketPort 6901 -interface 0.0.0.0 -UseIPv6 0 -SendPrimary 1 \
  -nolisten tcp -xkbdir /usr/share/X11/xkb \
  -httpd /usr/share/kasmvnc/www &
sleep 1

# [diag] one-shot state, readable in the StartOS service log.
echo "[diag] xkbcomp: $(command -v xkbcomp || echo MISSING)"
echo "[diag] keymap: $DROP setxkbmap -print 2>&1 | head -4"
$DROP setxkbmap -print 2>&1 | head -4 || true
echo "[diag] webui login: user=$WEBUI_USER password=$WEBUI_PASS (file: $CRED_FILE)"
echo "[diag] wallets dir:"
ls -la "$DATA_DIR/wallets" 2>&1 || true

# Window manager: X11 delivers keyboard input only to the window with INPUT
# FOCUS, and assigning focus is a WM's job. Without one, clicks work (pointer
# events need no focus) but every keystroke is lost — regardless of XKB state.
# openbox auto-focuses the single GUI window. No config needed for a kiosk.
$DROP openbox &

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

$DROP scruple-gui "$@" &
GUI_PID=$!
wait "$GUI_PID" || exit $?
