"""Fixture-only browser attendance E2E. Requires the dummy export and SPA server."""
import base64
import importlib.util
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

spec = importlib.util.spec_from_file_location("smoke", Path(__file__).with_name("web-smoke.py"))
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)
source = (Path(__file__).parents[1] / "src/lib/attendance-proof.ts").read_text()
lat = float(re.search(r"latitude: (-?\d+\.\d+)", source).group(1))
lng = float(re.search(r"longitude: (-?\d+\.\d+)", source).group(1))
# Tiny synthetic PNG, no real face or personal image.
png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aNioAAAAASUVORK5CYII=")

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=os.environ.get('CHROMIUM_PATH'), args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 390, "height": 844}, geolocation={"latitude":lat + .005,"longitude":lng, "accuracy":15}, permissions=["geolocation"], service_workers="block")
        context.add_init_script(script="localStorage.setItem('sb-127-auth-token'," + json.dumps(json.dumps(smoke.SESSION)) + ");")
        writes = []
        upload = {"fail": True}
        headers = {"access-control-allow-origin":"*", "access-control-allow-headers":"*", "access-control-allow-methods":"GET, POST, PATCH, OPTIONS", "content-type":"application/json"}
        def route_request(route):
            req = route.request
            if req.url.startswith(smoke.API + "/rest/v1/rpc/academy_app_contexts"):
                return route.fulfill(status=200,headers=headers,body=json.dumps([{"team_id":smoke.TEAM,"team_name":"QA Studio","role":"pkl"}]))
            if req.url.startswith(smoke.API + "/storage/v1/object/absen/") and req.method == "POST":
                return route.fulfill(status=400 if upload["fail"] else 200, headers=headers, body=json.dumps({"error":"QA intentional failure"} if upload["fail"] else {"Key":"absen/fixture"}))
            if req.url.startswith(smoke.API + "/rest/v1/attendance") and req.method == "POST":
                writes.append(req.post_data_json)
                return route.fulfill(status=201, headers=headers, body="")
            return smoke.mock(route,pkl=True)
        context.route("**/*", route_request)
        page = context.new_page()
        page.clock.set_fixed_time(datetime(2026,12,24,2,15,tzinfo=timezone.utc))
        page.goto(smoke.HOST + "/absensi-pkl")
        page.get_by_text("Absen",exact=True).wait_for(timeout=12000)
        page.get_by_text("Absen",exact=True).click()
        page.get_by_label("Periksa lokasi GPS").click()
        smoke.visible(page,"Di luar radius studio")
        print("PASS GPS fixture outside radius", flush=True)
        context.set_geolocation({"latitude": lat, "longitude": lng, "accuracy": 15})
        page.get_by_label("Periksa lokasi GPS").click()
        smoke.visible(page,"Dalam radius studio")
        print("PASS GPS fixture inside radius", flush=True)
        with page.expect_file_chooser() as chooser:
            page.get_by_label("Ambil foto selfie").click()
        chooser.value.set_files({"name":"fixture.png", "mimeType":"image/png","buffer":png})
        smoke.visible(page,"Foto siap")
        print("PASS camera/file picker fixture", flush=True)
        page.get_by_text("Absen masuk sekarang", exact=True).click()
        smoke.visible(page,"Foto gagal diunggah")
        assert not writes
        print("PASS failed storage blocks attendance insert", flush=True)
        upload["fail"] = False
        page.get_by_text("Absen masuk sekarang", exact=True).click()
        smoke.visible(page,"Absen masuk berhasil divalidasi")
        assert len(writes) == 1
        assert writes[0]["photo_path"] and writes[0]["lat"] == lat and writes[0]["distance_m"] == 0
        print("PASS attendance insert includes valid fixture evidence", flush=True)
        context.close()
        browser.close()
if __name__ == "__main__":
    run()
