"""Academy browser E2E with synthetic auth, mocked API and dummy web export only."""
import importlib.util
import json
import os
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

spec = importlib.util.spec_from_file_location("smoke", Path(__file__).with_name("web-smoke.py"))
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)
OTHER = "77777777-7777-4777-8777-777777777777"
HEADERS = {"access-control-allow-origin":"*", "access-control-allow-headers":"*", "access-control-allow-methods":"GET,POST,PATCH,DELETE,OPTIONS", "content-type":"application/json"}

def response(route, data, status=200):
    return route.fulfill(status=status, headers=HEADERS, body=json.dumps(data) if data is not None else "")

def scenario(browser, width, pkl=True, assigned=True, fail=False, light=False):
    state = {"track":"fotografi" if assigned else None, "checks":set(), "writes":[]}
    uid = smoke.UID if pkl else OTHER
    context = browser.new_context(viewport={"width":width,"height":900 if width>=1000 else 844}, service_workers="block")
    context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
    if light: context.add_init_script("localStorage.setItem('studio8:appearance','light');")
    def mock(route):
        req=route.request
        if not req.url.startswith(smoke.API+"/"):
            return smoke.mock(route,pkl=pkl)
        pars=parse_qs(urlparse(req.url).query)
        single="vnd.pgrst.object" in req.headers.get("accept","")
        if req.method=="OPTIONS": return response(route,None,204)
        if "/rest/v1/academy_enrollments" in req.url:
            if fail: return response(route,{"code":"PGRST205","message":"Missing fixture table"},404)
            if req.method in ("POST","PATCH"):
                data=req.post_data_json
                assert not pkl
                assert data["track"] in ["dkv","multimedia","fotografi","videografi"]
                state["track"]=data["track"]
                state["writes"].append(("plan",data))
                return response(route,{"student_id":uid} if single else [{"student_id":uid}],201 if req.method=="POST" else 200)
            rows=[{"student_id":uid,"track":state["track"]}] if state["track"] else []
            return response(route,(rows[0] if rows else None) if single else rows)
        if "/rest/v1/academy_progress" in req.url:
            if req.method=="POST":
                data=req.post_data_json
                assert pkl and data["team_id"]==smoke.TEAM and data["student_id"]==uid
                assert data["track"]==state["track"] and data["edition"]=="2027.1"
                state["checks"].add((data["track"],data["slot"]))
                state["writes"].append(("mark",data))
                return response(route,None,201)
            if req.method=="DELETE":
                slot=int(pars["slot"][0].removeprefix("eq."))
                assert pars["student_id"]==["eq."+uid] and pars["team_id"]==["eq."+smoke.TEAM]
                track=pars["track"][0].removeprefix("eq.")
                state["checks"].remove((track,slot))
                return response(route,[{"slot":slot}])
            return response(route,[{"student_id":uid,"track":track,"slot":slot} for track,slot in state["checks"]])
        if not pkl and "/rest/v1/team_members" in req.url:
            if "profiles" in pars.get("select",[""])[0]:
                return response(route,[{"user_id":smoke.UID,"profiles":{"full_name":"Owner QA","avatar_url":None}},{"user_id":OTHER,"profiles":{"full_name":"Peserta QA","avatar_url":None}}])
            return response(route,[{"user_id":smoke.UID,"role":"member"},{"user_id":OTHER,"role":"pkl"}])
        return smoke.mock(route,pkl=pkl)
    context.route("**/*",mock)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(smoke.HOST+("/absensi-pkl" if pkl else "/tim"))
    if pkl:
        smoke.visible(page,"Portal magang")
        page.get_by_text("Belajar",exact=True).click()
        smoke.visible(page,"Ruang belajar PKL")
        if fail:
            smoke.visible(page,"Progres Academy belum bisa dimuat")
            page.get_by_text("Komposisi & layout",exact=True).click()
            smoke.visible(page,"Cek pemahaman")
            assert not page.get_by_text("Saya sudah membaca & berlatih",exact=True).count()
        elif not assigned:
            smoke.visible(page,"Mentor belum menetapkan jalur")
            page.get_by_text("Videografi",exact=True).first.click()
            page.get_by_text("Kamera video & framing",exact=True).click()
            smoke.visible(page,"Cek pemahaman")
            assert not page.get_by_text("Saya sudah membaca & berlatih",exact=True).count()
        else:
            smoke.visible(page,"Jalur dari mentor: Fotografi")
            smoke.visible(page,"0/18 modul latihan ditandai")
            if os.environ.get("ACADEMY_SCREEN_DIR"):
                page.screenshot(path=f'{os.environ["ACADEMY_SCREEN_DIR"]}/top-{width}-{"light" if light else "dark"}.png')
            page.get_by_text("Dasar kamera & exposure",exact=True).click()
            smoke.visible(page,"Cek pemahaman")
            page.get_by_text("Saya sudah membaca & berlatih",exact=True).click()
            smoke.visible(page,"1/18 modul latihan ditandai")
            assert state["checks"]=={("fotografi",3)}
            if os.environ.get("ACADEMY_SCREEN_DIR"):
                page.screenshot(path=f'{os.environ["ACADEMY_SCREEN_DIR"]}/student-{width}.png',full_page=True)
            # Switching to a preview cannot mark another track.
            page.get_by_text("Videografi",exact=True).first.click()
            page.get_by_text("Kamera video & framing",exact=True).click()
            assert not page.get_by_text("Saya sudah membaca & berlatih",exact=True).count()
            # Reload and preserve the assigned track and completion through the API.
            page.reload()
            smoke.visible(page,"Portal magang")
            page.get_by_text("Belajar",exact=True).click()
            smoke.visible(page,"1/18 modul latihan ditandai")
            page.get_by_text("Dasar kamera & exposure",exact=True).click()
            page.get_by_text("Batalkan tanda latihan",exact=True).click()
            smoke.visible(page,"0/18 modul latihan ditandai")
            assert not state["checks"]
            page.get_by_text("Lihat tugas & jadwal",exact=True).click()
            smoke.visible(page,"Tugas untukmu")
            page.get_by_text("Belajar",exact=True).click()
            smoke.visible(page,"Ruang belajar PKL")
            page.get_by_text("Buka logbook harian",exact=True).click()
            smoke.visible(page,"Logbook hari ini")
    else:
        smoke.visible(page,"STUDIO 8 Academy")
        smoke.visible(page,"Belum ditetapkan")
        page.get_by_text("Tetapkan peminatan",exact=True).click()
        page.get_by_text("Videografi",exact=True).click()
        page.get_by_text("Simpan peminatan",exact=True).click()
        smoke.visible(page,"0/18 modul latihan ditandai")
        assert state["track"]=="videografi"
        if os.environ.get("ACADEMY_SCREEN_DIR"):
            page.screenshot(path=f'{os.environ["ACADEMY_SCREEN_DIR"]}/owner-{width}.png',full_page=True)
        assert state["writes"][0][1]["student_id"]==OTHER
    assert not errors,errors
    print("PASS",width,"PKL" if pkl else "owner", "unavailable" if fail else "assigned" if assigned else "unassigned", "light" if light else "dark",flush=True)
    context.close()

if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=["--no-sandbox"])
        for width in [390,1440]:
            scenario(browser,width)
            scenario(browser,width,pkl=False,assigned=False)
        scenario(browser,1440,light=True)
        scenario(browser,390,light=True)
        scenario(browser,390,assigned=False)
        scenario(browser,390,fail=True)
        browser.close()
