#!/bin/sh
# StartOS entrypoint: virtual X display + noVNC web client + the real GUI.
# The GUI embeds the full node, wallet, and miner, so this one process is the
# entire service. RPC stays bound to loopback; the cookie lands in the data dir.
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

# StartOS re-runs this entrypoint in the SAME container after a daemon crash,
# and the previous attempt's children survive it — stale listeners on
# 5900/6901/18339 then break every restart ("Address already in use"), as does
# a leftover X lock ("Server is already active for display 0").
# NOTE: pkill/procps is NOT in debian:bookworm-slim — scan /proc directly.
for D in /proc/[0-9]*; do
  [ "$(basename "$D")" = "$$" ] && continue
  CMD="$(tr '\0' ' ' < "$D/cmdline" 2>/dev/null)" || continue
  case "$CMD" in
    *Xvfb*|*x11vnc*|*websockify*|*scruple-pool-proxy*|*python3*)
      kill "${D#/proc/}" 2>/dev/null || true
      ;;
  esac
done
sleep 1
for D in /proc/[0-9]*; do
  [ "$(basename "$D")" = "$$" ] && continue
  CMD="$(tr '\0' ' ' < "$D/cmdline" 2>/dev/null)" || continue
  case "$CMD" in
    *Xvfb*|*x11vnc*|*websockify*|*scruple-pool-proxy*|*python3*)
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

# Virtual display. Software GL only — there is no GPU on a Start9 box.
$DROP Xvfb :0 -screen 0 1280x800x24 -nolisten tcp &
sleep 1

# VNC server on the virtual display, then a websocket bridge for the browser.
$DROP x11vnc -display :0 -forever -shared -nopw -quiet -xkb &
$DROP websockify --web /usr/share/novnc 6901 localhost:5900 &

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
