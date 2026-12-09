#!/usr/bin/env python3
"""First-run web UI credential setup (opt-in: SCRUPLE_SETUP_FORM=1).

For platforms without a Tasks UI (Umbrel, plain docker-compose). Serves a
single-page form on the UI port; the user picks their own login — nothing is
ever auto-generated. A valid POST writes the same webui-credentials.txt file
the entrypoint's normal flow consumes, then exits 0 so the container
restart policy brings up the real GUI on the next boot.

Never writes a credential file on GET, on an invalid POST, or on a crash:
an empty/short password or mismatched confirmation leaves the setup form up.
"""
import html
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

CRED_PATH = os.environ["SCRUPLE_SETUP_CRED_PATH"]
LISTEN_PORT = int(os.environ.get("SCRUPLE_SETUP_PORT", "6901"))
DEFAULT_USER = os.environ.get("SCRUPLE_WEBUI_USER", "scruple")
USER_RE = re.compile(r"^[A-Za-z0-9._-]{1,32}$")

# NOTE: rendered with token replacement (.replace), NOT str.format — the CSS
# braces in this template would collide with format()'s syntax.

PAGE = """<!doctype html><html><head><meta charset="utf-8"><title>Scruple — first-time setup</title>
<style>
body{background:#14171c;color:#e6e6e6;font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0}
main{max-width:26rem;padding:2rem;background:#1c2129;border-radius:.75rem;line-height:1.5}
h1{font-size:1.2rem}label{display:block;margin:1rem 0 .3rem;font-size:.9rem;color:#9fb0c3}
input{width:100%;box-sizing:border-box;padding:.5rem;border:1px solid #39414d;border-radius:.4rem;background:#14171c;color:#e6e6e6;font-size:1rem}
button{margin-top:1.4rem;width:100%;padding:.6rem;border:0;border-radius:.4rem;background:#3d7dd8;color:#fff;font-size:1rem;cursor:pointer}
.err{color:#ff6b6b;font-size:.9rem;min-height:1.2em;margin-top:.8rem}
code{background:#242a33;padding:.2em .5em;border-radius:.3em}
</style></head><body><main>
<h1>Scruple — choose your web login</h1>
<p>This login protects the wallet GUI in your browser. Pick anything you like — nothing is generated for you.</p>
<p style="font-size:.85rem;color:#9fb0c3">Elige tu usuario y contraseña — nada se genera automáticamente.</p>
<form method="POST" action="/">
  <label for="u">Username / Usuario</label>
  <input id="u" name="user" value="__DEFAULT_USER__" autocomplete="username" required>
  <label for="p">Password (min 6 chars) / Contraseña (mín. 6)</label>
  <input id="p" name="password" type="password" autocomplete="new-password" required>
  <label for="p2">Repeat password / Repite la contraseña</label>
  <input id="p2" name="confirm" type="password" autocomplete="new-password" required>
  <div class="err">__ERROR__</div>
  <button type="submit">Save &amp; start Scruple</button>
</form>
</main></body></html>"""

DONE = """<!doctype html><html><head><meta charset="utf-8"><title>Scruple — saved</title>
<style>body{background:#14171c;color:#e6e6e6;font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0}
main{max-width:30rem;text-align:center;line-height:1.6}</style></head><body><main>
<h1>✅ Login saved</h1>
<p>Scruple is starting. This page reloads into the wallet GUI in about a minute — if it doesn't, restart the app from the Umbrel dashboard.</p>
<p style="font-size:.85rem;color:#9fb0c3">Scruple se está iniciando. Recarga esta página en un minuto.</p>
</main></body></html>"""


class Handler(BaseHTTPRequestHandler):
    def _send(self, code: int, body: str) -> None:
        data = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _page(self, user: str, error: str) -> str:
        return (
            PAGE
            .replace("__DEFAULT_USER__", html.escape(user, quote=True))
            .replace("__ERROR__", html.escape(error))
        )

    def do_GET(self) -> None:  # noqa: N802
        self._send(200, self._page(DEFAULT_USER, ""))

    def do_POST(self) -> None:  # noqa: N802
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length > 4096:  # a login form never needs more
            self._send(413, self._page(DEFAULT_USER, "Request too large."))
            return
        form = parse_qs(self.rfile.read(length).decode("utf-8", "replace"))
        user = (form.get("user") or [""])[0].strip()
        password = (form.get("password") or [""])[0]
        confirm = (form.get("confirm") or [""])[0]

        error = ""
        if not USER_RE.match(user):
            error = "Username may contain only letters, digits, dot, dash, underscore."
        elif len(password) < 6:
            error = "Password must be at least 6 characters."
        elif password != confirm:
            error = "Passwords do not match."
        if error:
            self._send(400, self._page(user or DEFAULT_USER, error))
            return

        # Same file format the entrypoint parses: "password: <pw>" line.
        tmp = CRED_PATH + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write("Scruple web UI login (KasmVNC)\n")
            f.write(f"user: {user}\n")
            f.write(f"password: {password}\n")
        os.replace(tmp, CRED_PATH)  # atomic: restart never sees a half file
        print(f"[setup] web UI login saved (user={user!r}); exiting so the real GUI starts", flush=True)
        self._send(200, DONE)
        # Give the response a moment to flush, then exit 0. The container
        # restart policy (unless-stopped) re-runs the entrypoint, which now
        # finds the credential file and boots KasmVNC + the GUI.
        self.wfile.flush()
        import threading

        threading.Timer(1.0, lambda: os._exit(0)).start()


def main() -> None:
    server = ThreadingHTTPServer(("0.0.0.0", LISTEN_PORT), Handler)
    print(f"[setup] first-run form listening on port {LISTEN_PORT}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    sys.exit(main())
