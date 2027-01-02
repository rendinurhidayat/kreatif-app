#!/usr/bin/env python3
"""Serve the standalone test export only on loopback; run with the QA SQL harness."""
import http.server
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]/"apps/academy/dist"
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)
    def do_GET(self):
        if not Path(self.translate_path(self.path)).exists():
            self.path="/index.html"
        super().do_GET()
    def log_message(self,*args):
        pass

if __name__=="__main__":
    if not (ROOT/"index.html").is_file():
        raise SystemExit("Build Academy with --local-test first")
    http.server.ThreadingHTTPServer(("127.0.0.1",4191),Handler).serve_forever()
