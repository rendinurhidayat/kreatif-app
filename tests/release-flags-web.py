"""Local browser regression: independent feature flags off preserve production shell/PKL."""
import importlib.util,json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
spec=importlib.util.spec_from_file_location('smoke',Path(__file__).with_name('web-smoke.py'));smoke=importlib.util.module_from_spec(spec);spec.loader.exec_module(smoke)
def run():
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox'])
  for pkl in [False,True]:
   ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
   ctx.add_init_script("localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
   requests=[]
   ctx.route('**/*',lambda r:smoke.mock(r,pkl=pkl))
   page=ctx.new_page();page.on('request',lambda r:requests.append(r.url))
   for route in ['/academy-live','/academy-mentor','/academy-preview','/command-center']:
    page.goto(smoke.HOST+route,wait_until='domcontentloaded')
    if pkl:
     smoke.visible(page,'Portal magang');page.get_by_label('Periksa lokasi GPS').wait_for(timeout=12000)
     assert page.get_by_text('Belajar',exact=True).count()==0
    else:
     page.wait_for_url(smoke.HOST+'/',timeout=15000)
     assert page.get_by_text('PREVIEW · Data demo',exact=True).count()==0
   assert not [u for u in requests if '/rpc/academy_lms_' in u or '/rpc/kanae_' in u],requests
   print('PASS feature-off direct routes and legacy portal',pkl,flush=True);ctx.close()
  browser.close()
if __name__=='__main__':run()
