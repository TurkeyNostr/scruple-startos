#!/usr/bin/env python3
"""Scruple LAN mining proxy.

An allowlist JSON-RPC gateway in front of the node's loopback RPC. LAN
miners run the upstream headless miner against this port:

    scruple mine --continuous --rpc <startos-ip>:<port> --to <xsl address> \
        --threads <N> --full-mem

The proxy forwards ONLY chain-data methods (info, get_block_template,
submit_block) and injects the node's .cookie itself, so the RPC credential
never leaves the server and LAN miners can never touch wallet or admin
methods (the node's RPC has no per-method auth — this allowlist is the
boundary). Payout addresses are chosen by each miner in its template
requests; the node fully validates every submitted block regardless of
who sent it.

The server listens always so the StartOS interface health stays
meaningful; when the feature is disabled it answers with a clear JSON
error instead of proxying.
"""

import html
import json
import os
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LISTEN_PORT = int(os.environ.get("SCRUPLE_LAN_POOL_PORT", "18339"))
UPSTREAM = os.environ.get("SCRUPLE_UPSTREAM_RPC", "http://127.0.0.1:18332")
COOKIE_PATH = os.environ.get("SCRUPLE_COOKIE_PATH", "/data/mainnet/.cookie")
LAN_POOL_ENABLED = os.environ.get("SCRUPLE_LAN_POOL", "0") == "1"

ALLOWED = {"info", "get_block_template", "submit_block"}
# submit_block is a 1 MB block in hex = 2 MB of JSON; leave headroom.
MAX_BODY = 4 * 1024 * 1024


def read_cookie():
    try:
        with open(COOKIE_PATH, "r", encoding="utf-8") as f:
            return f.read().strip()
    except OSError:
        return None


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "scruple-lan-pool/1.0"

    def _send(self, code, body, ctype="application/json"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, payload):
        self._send(code, json.dumps(payload).encode())

    def do_GET(self):
        # Human-facing status page: what this port is and how to use it.
        if LAN_POOL_ENABLED:
            state = (
                "LAN mining is <b>enabled</b>. From any machine on your LAN, run:"
                "<pre>scruple mine --continuous \\\n"
                "  --rpc {host}:{port} \\\n"
                "  --to &lt;your xsl1 address&gt; --threads 4 --full-mem</pre>"
            ).format(
                # HTML-escape the client-supplied Host header before it lands
                # in the rendered page (audit pass 2, LOW — reflected content
                # on the LAN-exposed status page).
                host=html.escape(self.headers.get("Host", "<server-ip>").split(":")[0]),
                port=LISTEN_PORT,
            )
        else:
            state = "LAN mining is <b>disabled</b>. Enable it on the StartOS server (LAN Mining action)."
        page = (
            "<html><head><title>Scruple LAN Mining</title></head>"
            "<body style='font-family:sans-serif;max-width:40em;margin:3em auto'>"
            "<h1>Scruple LAN Mining Gateway</h1><p>%s</p>"
            "<p>Allowlisted RPC methods: info, get_block_template, submit_block. "
            "The node RPC cookie never leaves this server.</p>"
            "</body></html>" % state
        ).encode()
        self._send(200, page, "text/html; charset=utf-8")

    def do_POST(self):
        if not LAN_POOL_ENABLED:
            self._json(403, {
                "error": "LAN mining is disabled. Enable it on the StartOS "
                         "server (LAN Mining action), then retry."
            })
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if not 0 < length <= MAX_BODY:
            self._json(400, {"error": "bad request body size"})
            return
        raw = self.rfile.read(length)
        try:
            method = json.loads(raw).get("method")
        except Exception:
            self._json(400, {"error": "request is not valid JSON-RPC"})
            return
        if method not in ALLOWED:
            self._json(403, {
                "error": "method %r is not allowed through the LAN mining "
                         "proxy (allowed: %s)" % (method, ", ".join(sorted(ALLOWED)))
            })
            return
        cookie = read_cookie()
        if not cookie:
            self._json(503, {"error": "node RPC cookie not found; is the node running?"})
            return
        fwd = urllib.request.Request(UPSTREAM + self.path, data=raw, method="POST")
        fwd.add_header("Content-Type", "application/json")
        fwd.add_header("X-Scruple-Cookie", cookie)
        try:
            with urllib.request.urlopen(fwd, timeout=30) as r:
                self._send(r.status, r.read())
        except urllib.error.HTTPError as e:
            # Pass the node's JSON-RPC error through untouched.
            self._send(e.code, e.read())
        except (urllib.error.URLError, OSError) as e:
            self._json(502, {"error": "node RPC unreachable: %s" % e})

    def log_message(self, format, *args):  # noqa: A002 - stdlib signature
        # quiet by default; stderr goes to container logs
        if os.environ.get("SCRUPLE_POOL_VERBOSE") == "1":
            super().log_message(format, *args)


def main():
    server = ThreadingHTTPServer(("0.0.0.0", LISTEN_PORT), Handler)
    server.daemon_threads = True
    print("[pool-proxy] listening on 0.0.0.0:%d -> %s (enabled=%s, cookie=%s)"
          % (LISTEN_PORT, UPSTREAM, LAN_POOL_ENABLED, COOKIE_PATH), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
