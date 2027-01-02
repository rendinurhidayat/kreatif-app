"""Offline Work navigation checks. Reuse the existing fixture backend, never production."""
import http.server
import json
import os
import runpy
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

fixture = runpy.run_path(str(Path(__file__).with_name("web-smoke.py")))
HOST, SESSION = fixture["HOST"], fixture["SESSION"]
ROOT = Path(__file__).resolve().parents[1] / "dist"

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)
    def do_GET(self):
        if not Path(self.translate_path(self.path)).is_file():
            self.path = "/index.html"
        super().do_GET()
    def log_message(self, *_):
        pass

def mock(route, role):
    req = route.request
    if role == "member" and req.method != "OPTIONS" and "/rest/v1/team_members?" in req.url and "select=role" in req.url:
        single = "vnd.pgrst.object" in req.headers.get("accept", "")
        return route.fulfill(status=200, headers={"access-control-allow-origin":"*", "content-type":"application/json"}, body=json.dumps({"role":"member"} if single else [{"role":"member"}]))
    return fixture["mock"](route, pkl=role != "owner")

server = http.server.ThreadingHTTPServer(("127.0.0.1", 4173), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"), args=["--no-sandbox"])
        for role, width in [("owner",320), ("owner",390), ("owner",1440), ("member",1440), ("pkl",1440)]:
            ctx=browser.new_context(viewport={"width":width,"height":844},service_workers="block")
            ctx.route("**/*",lambda r:mock(r,role))
            ctx.add_init_script("localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(SESSION))+");")
            page=ctx.new_page()
            page.goto(HOST + ("/keuangan" if role=="pkl" else "/"))
            if role=="pkl":
                page.get_by_role("button",name="Absensi PKL",exact=True).wait_for()
                assert page.url==HOST+"/absensi-pkl"
                assert page.get_by_role("button",name="Keuangan",exact=True).count()==0
                assert page.get_by_role("button",name="Booking",exact=True).count()==0
            else:
                fixture["visible"](page,"Halo, Rendy")
                page.get_by_text("Agenda 7 hari",exact=True).wait_for()
                assert "2" in page.get_by_text("Agenda 7 hari",exact=True).locator("..").inner_text().splitlines()
                assert "1" in page.get_by_text("Job aktif",exact=True).locator("..").inner_text().splitlines()
                assert page.get_by_role("button",name="Booking klien",exact=True).count()==(1 if role=="owner" else 0)
                fixture["visible"](page,"Pendapatan 6 bulan")
                fixture["visible"](page,"Belum ada transaksi.")
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
                if os.environ.get("DASH_SCREENSHOTS"):page.screenshot(path=f"/tmp/dash-work-{role}-{width}.png")
                page.get_by_role("button",name="Job baru",exact=True).click()
                expect(page).to_have_url(HOST+"/proyek/form?team="+fixture["TEAM"])
                page.goto(HOST+"/")
                fixture["visible"](page,"Halo, Rendy")
                if width<1000:
                    for label,path in [("Produksi","/proyek"),("Keuangan","/keuangan"),("Tagihan","/invoice"),("Akun","/akun"),("Studio","/")]:
                        page.get_by_label("Navigasi "+label,exact=True).click()
                        expect(page).to_have_url(HOST+path)
                else:
                    assert page.get_by_role("button",name="Booking",exact=True).count()==(1 if role=="owner" else 0)
                    assert page.get_by_role("button",name="Academy",exact=True).count()==(1 if role=="owner" else 0)
                    page.get_by_role("button",name="Ringkas sidebar",exact=True).click()
                    page.get_by_role("button",name="Perluas sidebar",exact=True).wait_for()
                    page.get_by_role("button",name="Produksi",exact=True).click()
                    expect(page).to_have_url(HOST+"/proyek")
                    expect(page.get_by_role("button",name="Produksi",exact=True)).to_have_attribute("aria-current","page")
                    page.get_by_role("button",name="Perluas sidebar",exact=True).click()
                    page.get_by_role("button",name="Aktifkan mode terang",exact=True).click()
                    page.get_by_role("button",name="Aktifkan mode gelap",exact=True).wait_for()
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
            print(f"PASS Work {role} {width}: role-aware navigation, responsive and selection", flush=True)
            ctx.close()
        browser.close()
finally:
    server.shutdown()
