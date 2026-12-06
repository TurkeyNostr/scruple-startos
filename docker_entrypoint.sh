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

if [ "$(id -u)" = "0" ]; then
  # Non-recursive chowns: contents are created by the scruple user and keep
  # their ownership; only the mount root and network dir need fixing.
  chown scruple:scruple /data "$DATA_DIR"
  DROP="runuser -u scruple --"
else
  # Fallback if the image ever runs unprivileged again.
  DROP=""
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

# Hand the foreground PID to the supervisor: if the GUI dies, the container
# restarts and the x11vnc/websockify children with it.
export LIBGL_ALWAYS_SOFTWARE=1
exec $DROP scruple-gui "$@"
