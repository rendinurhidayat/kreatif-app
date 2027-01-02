"""Run against an Expo web export with a dummy Supabase URL.
Requires Python Playwright + Chromium. Never points at production.
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 EXPO_PUBLIC_SUPABASE_KEY=local-test-public-key
"""
import base64
import json
import os
import time
from datetime import date, timedelta
from playwright.sync_api import sync_playwright, expect

HOST = "http://127.0.0.1:4173"
API = "http://127.0.0.1:54321"
UID = "11111111-1111-4111-8111-111111111111"
TEAM = "22222222-2222-4222-8222-222222222222"
PID = "33333333-3333-4333-8333-333333333333"
PORTAL_TOKEN = "55555555-5555-4555-8555-555555555555"
MISSING_TOKEN = "66666666-6666-4666-8666-666666666666"
USER = {"id": UID, "aud": "authenticated", "role": "authenticated", "email": "qa@example.test",
        "user_metadata": {"full_name": "Rendy QA"}, "app_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
EXP = int(time.time()) + 86400
def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")
SESSION = {"access_token": b64({"alg": "HS256", "typ": "JWT"}) + "." + b64({"sub": UID, "aud": "authenticated", "role": "authenticated", "exp": EXP}) + ".fixture",
           "refresh_token": "fixture", "expires_at": EXP, "expires_in": 86400, "token_type": "bearer", "user": USER}
PROJECT = {"id": PID, "team_id": TEAM, "title": "QA Job Studio", "client": "Klien QA", "kind": "video", "status": "shooting",
           "shoot_date": str(date.today() + timedelta(days=1)), "deadline": str(date.today() + timedelta(days=5)),
           "shoot_until": None, "shoot_time": "09:00", "shoot_end": "12:00", "job_type": "Company profile",
           "location": "Studio QA", "links": None, "notes": None, "client_phone": None, "maps_url": None,
           "project_crew": [], "portal_token": None, "created_by": UID}
def mock(route, pkl=False):
    req = route.request
    url = req.url
    if url.startswith(HOST + "/"):
        return route.continue_()
    if not url.startswith(API + "/"):
        return route.abort()
    headers = {"access-control-allow-origin": "*", "access-control-allow-headers": "*",
               "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS, HEAD",
               "content-type": "application/json", "content-range": "0-0/0"}
    single = "vnd.pgrst.object" in req.headers.get("accept", "")
    if req.method == "OPTIONS":
        return route.fulfill(status=204, headers=headers)
    if "/auth/v1/user" in url:
        data = USER
    elif "/rest/v1/teams?" in url:
        item = {"id": TEAM, "name": "STUDIO 8 QA", "owner_id": "44444444-4444-4444-8444-444444444444" if pkl else UID, "created_at": "2026-01-01"}
        data = item if single else [item]
    elif pkl and "/rest/v1/team_members?" in url and "select=role" in url:
        data = {"role": "pkl"} if single else [{"role": "pkl"}]
    elif "/rest/v1/projects?" in url:
        data = PROJECT if single else [PROJECT]
    elif "/functions/v1/asisten" in url:
        data = {"reply": "Berikut draf job. Tinjau dulu.", "draft": {"title": "Job Draf QA", "client": "Klien Uji", "shoot_date": "2027-01-10", "kind": "foto"}}
    elif "/rest/v1/rpc/client_portal" in url:
        data = {**PROJECT, "team": "STUDIO 8 QA"} if req.post_data_json.get("token") == PORTAL_TOKEN else None
    elif "/rest/v1/rpc/" in url:
        data = None
    elif "/rest/v1/" in url:
        data = None if single else []
    else:
        data = {}
    return route.fulfill(status=200, headers=headers, body=json.dumps(data))

def visible(page, label):
    page.get_by_text(label, exact=False).first.wait_for(state="visible", timeout=12000)

def run():
    with sync_playwright() as p:
        executable = os.environ.get("CHROMIUM_PATH")
        browser = p.chromium.launch(executable_path=executable, headless=True, args=["--no-sandbox"])
        for width, height in ([] if os.environ.get("SMOKE_ACCESS_ONLY") else [(390, 844), (1440, 900)]):
            context = browser.new_context(viewport={"width": width, "height": height}, service_workers="block")
            # Playwright passes a Request as the optional second handler argument.
            # Wrap mock to prevent it from being interpreted as the PKL flag.
            context.route("**/*", lambda route: mock(route))
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(HOST + "/login")
            visible(page, "Lanjutkan dengan Google")
            if width >= 1000:
                page.get_by_text("Masuk dengan email", exact=True).click()
            page.get_by_label("Alamat email", exact=True).wait_for()
            page.get_by_label("Kata sandi", exact=True).fill("fixture123")
            page.get_by_label("Tampilkan kata sandi").click()
            assert page.get_by_label("Kata sandi", exact=True).get_attribute("type") != "password"
            page.get_by_text("Lupa kata sandi?", exact=True).click()
            visible(page, "Reset kata sandi.")
            print("PASS login controls", width, flush=True)
            context.add_init_script(script="localStorage.setItem('sb-127-auth-token'," + json.dumps(json.dumps(SESSION)) + ");")
            routes = [
                ("/", "Halo, Rendy"), ("/proyek", "QA Job Studio"), ("/keuangan", "Belum ada transaksi"),
                ("/invoice", "Semua invoice sudah lunas"), ("/akun", "Tema STUDIO 8"), ("/klien", "Direktori klien"),
                ("/tim", "Tim & Akses PKL"), ("/laporan", "Analisis keuangan"), ("/hutang", "Hutang dan Piutang"),
                ("/hutang/form", "Hutang / Piutang baru"), ("/invoice/form", "Invoice baru"),
                ("/proyek/form?team=" + TEAM, "Job baru"), ("/proyek/impor?team=" + TEAM, "Impor job"),
                ("/proyek/tugas?project=" + PID, "Tugas baru"), ("/proyek/" + PID, "QA Job Studio"),
                ("/transaksi/form", "Transaksi baru"), ("/profil", "Profil dan Usaha"), ("/sandi", "Buat password baru"),
                ("/paket", "Paket"), ("/akun/absensi", "Absensi"), ("/asisten", "Asisten AI"),
                ("/portal/" + PORTAL_TOKEN, "QA Job Studio"), ("/portal/invalid", "Link tidak aktif"), ("/portal/" + MISSING_TOKEN, "Link tidak aktif")]
            for path,label in routes:
                start = len(errors)
                page.goto(HOST + path, wait_until="domcontentloaded")
                visible(page, label)
                assert page.url.split("?")[0] == HOST + path.split("?")[0], (path, page.url)
                assert len(errors) == start, errors[start:]
                if width >= 1000 and path in ("/laporan", "/profil", "/invoice/form"):
                    nav_label = {"/laporan": "Keuangan", "/profil": "Pengaturan", "/invoice/form": "Tagihan"}[path]
                    expect(page.get_by_role("button", name=nav_label, exact=True)).to_have_attribute("aria-current", "page")
                if path.startswith("/portal/"):
                    assert page.get_by_label("Aktifkan mode terang").count() == 0
                if path == "/akun":
                    page.get_by_text("Terang", exact=True).click()
                    page.reload()
                    visible(page, "Tema STUDIO 8")
                    assert page.evaluate("localStorage.getItem('studio8:appearance')") == "light"
                    page.get_by_text("Gelap", exact=True).click()
                if path == "/":
                    page.screenshot(path=f"/tmp/studio8-final-dashboard-{width}.png")
                    if width >= 1000:
                        collapse = page.get_by_role("button", name="Ringkas sidebar", exact=True)
                        collapse.click()
                        page.get_by_role("button", name="Perluas sidebar", exact=True).wait_for()
                        page.get_by_role("button", name="Produksi", exact=True).click()
                        visible(page, "QA Job Studio")
                        expect(page).to_have_url(HOST + "/proyek")
                        expect(page.get_by_role("button", name="Produksi", exact=True)).to_have_attribute("aria-current", "page")
                        page.get_by_role("button", name="Studio", exact=True).click()
                        visible(page, "Halo, Rendy")
                        page.get_by_role("button", name="Perluas sidebar", exact=True).click()
                        assert page.get_by_role("button", name="Booking", exact=True).count() == 1
                        assert page.get_by_role("button", name="Academy", exact=True).count() == 1
                        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2")
                        print("PASS Work desktop rail navigation and selected state", flush=True)
                print("PASS", width, path, flush=True)
            # AI UI flow uses fixture only: a suggestion must not write to projects before Save.
            writes = []
            page.on("request", lambda req: writes.append(req.url) if req.method == "POST" and "/rest/v1/projects" in req.url else None)
            page.goto(HOST + "/asisten")
            page.get_by_placeholder("Tulis pertanyaan atau tempel chat WA...").fill("Buat draf job QA")
            page.get_by_label("Kirim pesan").click()
            visible(page, "Draf job · belum disimpan")
            page.get_by_text("Tinjau formulir job", exact=True).click()
            page.get_by_placeholder("Misal: Prewedding Andi dan Sari").wait_for()
            assert page.get_by_placeholder("Misal: Prewedding Andi dan Sari").input_value() == "Job Draf QA"
            assert not writes, writes
            print("PASS AI draft review without insert", width, flush=True)
            context.close()
        # Fresh context: public links can render without a session, and finance
        # routes redirect PKL users to their own portal instead of loading finance.
        public = browser.new_context(service_workers="block")
        public.route("**/*", lambda route: mock(route))
        page = public.new_page()
        page.goto(HOST + "/portal/" + PORTAL_TOKEN)
        visible(page, "QA Job Studio")
        public.close()
        print("PASS public portal without session", flush=True)
        trainee = browser.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        trainee.route("**/*", lambda route: mock(route, pkl=True))
        trainee.add_init_script(script="localStorage.setItem('sb-127-auth-token'," + json.dumps(json.dumps(SESSION)) + ");")
        page = trainee.new_page()
        page.goto(HOST + "/keuangan")
        visible(page, "STUDIO 8 Academy")
        assert page.url == HOST + "/absensi-pkl", page.url
        assert page.get_by_role("button",name="Buka Academy",exact=True).is_visible()
        print("PASS PKL finance route guard and Academy portal render", flush=True)
        page.get_by_text("Absen",exact=True).click()
        page.get_by_label("Periksa lokasi GPS").wait_for(state="visible",timeout=12000)
        print("PASS explicit GPS control", flush=True)
        trainee.close()
        browser.close()
if __name__ == "__main__":
    run()
