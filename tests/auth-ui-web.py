"""Offline login UI regression for both builds. No real auth or email requests."""
import http.server
import json
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
API = "http://127.0.0.1:54321"

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if not Path(self.translate_path(self.path)).is_file():
            self.path = "/index.html"
        super().do_GET()
    def log_message(self, *_):
        pass

def start(port, directory):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), lambda *a, **k: Handler(*a, directory=str(directory), **k))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server

def mock(route, host, calls):
    req = route.request
    if req.url.startswith(host + "/"):
        return route.continue_()
    if not req.url.startswith(API + "/"):
        return route.abort()
    headers = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "content-type": "application/json"}
    if req.method == "OPTIONS":
        return route.fulfill(status=204, headers=headers)
    calls.append((req.method, req.url, req.post_data))
    route.fulfill(status=200, headers=headers, body="{}")

servers = [start(4201, ROOT / "dist"), start(4202, ROOT / "apps/academy/dist")]
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"), args=["--no-sandbox"])
        for product, port in [("studio", 4201), ("academy", 4202)]:
            host = f"http://127.0.0.1:{port}"
            for width, height in [(320, 640), (390, 844), (1000, 650), (1440, 900)]:
                context = browser.new_context(viewport={"width": width, "height": height}, service_workers="block")
                calls, errors = [], []
                context.route("**/*", lambda r: mock(r, host, calls))
                page = context.new_page()
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.goto(host + "/login")
                page.get_by_text("Lanjutkan dengan Google", exact=True).wait_for(timeout=20000)
                heading = page.get_by_role("heading", name="Masuk ke Academy" if product == "academy" else "Masuk ke STUDIO 8")
                heading.wait_for()
                original = heading.evaluate("(el) => getComputedStyle(el).color")
                page.get_by_role("button", name="Ganti tema", exact=True).click()
                page.wait_for_function("(original) => getComputedStyle(document.querySelector('[role=heading]')).color !== original", arg=original)
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
                if product == "studio" and width >= 1000:
                    page.get_by_text("Masuk dengan email", exact=True).click()
                email = page.get_by_label("Email" if product == "academy" else "Alamat email", exact=True)
                email.fill("fixture@example.test")
                password = page.get_by_label("Kata sandi", exact=True)
                password.fill("Fixture123")
                assert password.get_attribute("type") == "password"
                page.get_by_role("button", name="Tampilkan kata sandi", exact=True).click()
                assert password.get_attribute("type") != "password"
                page.get_by_role("button", name="Sembunyikan kata sandi", exact=True).click()
                assert password.get_attribute("type") == "password"
                if product == "studio":
                    page.get_by_text("Daftar sekarang", exact=True).click()
                    page.get_by_label("Nama Anda / usaha", exact=True).wait_for()
                    page.get_by_text("Kembali masuk", exact=True).click()
                    page.get_by_text("Lupa kata sandi?", exact=True).click()
                    page.get_by_text("Kirim tautan reset", exact=True).click()
                    page.get_by_text("Link reset sudah dikirim.", exact=False).wait_for()
                else:
                    page.get_by_text("Reset kata sandi", exact=True).click()
                    page.get_by_text("Jika akun terdaftar, tautan pemulihan akan dikirim.", exact=True).wait_for()
                recover = [x for x in calls if x[0] == "POST" and "/auth/v1/recover" in x[1]]
                assert len(recover) == 1, recover
                assert json.loads(recover[0][2])["email"] == "fixture@example.test"
                page.goto(host + "/sandi")
                page.get_by_text("Buat password baru", exact=True).wait_for()
                page.get_by_label("Password baru", exact=True).fill("Fixture123")
                assert page.get_by_text("Simpan password", exact=True).locator("..").is_disabled()
                page.get_by_role("button", name="Tampilkan kata sandi", exact=True).click()
                assert page.get_by_label("Password baru", exact=True).get_attribute("type") != "password"
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
                assert not errors, errors
                context.close()
                print(f"PASS {product} {width} theme, password visibility, recovery, responsive", flush=True)
        browser.close()
finally:
    for server in servers:
        server.shutdown()
