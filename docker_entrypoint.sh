#!/bin/sh
# StartOS entrypoint: virtual X display + noVNC web client + the real GUI.
# The GUI embeds the full node, wallet, and miner, so this one process is the
# entire service. RPC stays bound to loopback; the cookie lands in /data/.
set -eu

: "${SCRUPLE_NETWORK:=mainnet}"

# Virtual display. Software GL only — there is no GPU on a Start9 box.
Xvfb :0 -screen 0 1280x800x24 -nolisten tcp &
sleep 1

# VNC server on the virtual display, then a websocket bridge for the browser.
x11vnc -display :0 -forever -shared -nopw -quiet -xkb &
websockify --web /usr/share/novnc 6901 localhost:5900 &

# Hand the foreground PID to the supervisor: if the GUI dies, the container
# restarts and the x11vnc/websockify children with it.
export LIBGL_ALWAYS_SOFTWARE=1
exec scruple-gui \
  --network "$SCRUPLE_NETWORK" \
  --data-dir /data \
  --rpc 127.0.0.1:18332 \
  "$@"
