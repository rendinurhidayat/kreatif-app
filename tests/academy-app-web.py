"""Offline-only test: local dummy backend and isolated browser sessions."""
import json, time, os, threading, http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
HOST='http://127.0.0.1:4199'; API='http://127.0.0.1:54321'
ROOT=Path(__file__).resolve().parents[1]/'apps/academy/dist'
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def do_GET(self):
  if not (ROOT/self.path.split('?')[0].lstrip('/')).is_file():self.path='/index.html'
  super().do_GET()
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',4199),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
from base64 import urlsafe_b64encode
U='11111111-1111-4111-8111-111111111111'; T='22222222-2222-4222-8222-222222222222'
def b64(x):return urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
user={'id':U,'aud':'authenticated','role':'authenticated','email':'qa@example.test','user_metadata':{},'app_metadata':{}}
session={'user':user,'access_token':b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':U,'aud':'authenticated','exp':int(time.time())+86400})+'.fixture','refresh_token':'fixture','expires_at':int(time.time())+86400,'token_type':'bearer'}
def mock(route,role):
 req=route.request;url=req.url
 if url.startswith(HOST):return route.continue_()
 if not url.startswith(API):return route.abort()
 headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
 if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
 if '/auth/v1/user' in url:data=user
 elif 'academy_app_contexts' in url:data=[] if role=='none' else [{'team_id':T,'team_name':'Studio QA','role':role}]
 elif 'academy_lms_snapshot' in url:data={'mentor':role=='owner','programs':[],'modules':[],'enrollments':[],'attempts':[],'activities':[],'members':[]}
 else:data=[]
 route.fulfill(status=200,headers=headers,body=json.dumps(data))
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
  for width in [390,1440]:
   ctx=browser.new_context(viewport={'width':width,'height':844});ctx.route('**/*',lambda r:mock(r,'none'))
   page=ctx.new_page();page.goto(HOST+'/academy-live?team='+T);page.get_by_text('Lanjutkan dengan Google',exact=True).wait_for(timeout=20000)
   print('PASS unauthenticated direct route',width,flush=True);ctx.close()
   for role in ['owner','pkl','none']:
    ctx=browser.new_context(viewport={'width':width,'height':844});ctx.route('**/*',lambda r:mock(r,role));ctx.add_init_script("localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(session))+");")
    page=ctx.new_page();page.goto(HOST);page.get_by_text('Ruang belajar kamu.',exact=True).wait_for(timeout=20000)
    if role=='none':page.get_by_text('Akun belum terdaftar di Academy.',exact=True).wait_for()
    else:
     page.get_by_text('Studio QA',exact=True).wait_for()
     page.get_by_text('Buka pembelajaran',exact=True).click()
     page.get_by_text('Belum ada program.' if role=='owner' else 'Belum ada enrollment aktif.',exact=True).wait_for(timeout=20000)
    print('PASS role',role,width,flush=True);ctx.close()
  browser.close()
finally:server.shutdown()
