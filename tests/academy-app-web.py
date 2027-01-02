"""Offline-only test: local dummy backend and isolated browser sessions."""
import json, time, os, threading, http.server
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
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
def sample_snapshot():
 return {
  'mentor':False,'programs':[{'id':'p1','name':'DKV · PKL 2027','description':'Program DKV','sequential':True,'template_key':None}],
  'modules':[
   {'id':'m1','program_id':'p1','position':1,'title':'Dasar desain','published':True,'version':1,'content':{
    'id':'m1','published':True,'lesson':{'week':1,'title':'Dasar desain','dates':'Januari','category':'Fondasi','goal':'Kenali desain','topics':['Grid','Warna','Tipografi'],'assignment':'Buat poster'},
    'sources':[],'material':{'reading':['Belajar grid','Belajar warna','Belajar tipografi'],'practice':['Buat poster','Cek hasil','Kumpulkan','Refleksi'],'evidence':['Hasil','Proses','Catatan'],'technique':['A','B','C'],'brief':['A','B','C'],'process':['A','B','C'],'professional':['A','B','C'],'quiz':{'question':'Apa grid?','choices':['A','B','C'],'correct':0,'explanation':'Tata letak'}}
   }},
   {'id':'m2','program_id':'p1','position':2,'title':'Komposisi lanjut','published':True,'version':1,'content':None}
  ],'enrollments':[{'id':'e1','program_id':'p1','label':'Peserta QA','cohort':'2027','active':True}],
  'attempts':[],'activities':[],'members':[]
 }
def mock(route,role):
 req=route.request;url=req.url
 if url.startswith(HOST):return route.continue_()
 if not url.startswith(API):return route.abort()
 headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'}
 if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
 if '/auth/v1/user' in url:data=user
 elif 'academy_app_contexts' in url:data=[] if role=='none' else [{'team_id':T,'team_name':'Studio QA','role':'pkl' if role=='pkl-live' else 'owner' if role=='owner-live' else role}]
 elif 'academy_lms_snapshot' in url:data={**sample_snapshot(),'mentor':role=='owner-live'} if role in ('pkl-live','owner-live') else {'mentor':role=='owner','programs':[],'modules':[],'enrollments':[],'attempts':[],'activities':[],'members':[]}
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
  for width in [320,390,1440]:
   ctx=browser.new_context(viewport={'width':width,'height':844});ctx.route('**/*',lambda r:mock(r,'pkl-live'));ctx.add_init_script("localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(session))+");")
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(HOST+'/academy-live?team='+T);page.get_by_text('Halo, Peserta!',exact=True).wait_for(timeout=20000)
   page.get_by_text('Perjalanan kompetensi',exact=True).wait_for()
   expect(page.get_by_role('progressbar',name='Progres kompetensi',exact=True)).to_have_attribute('aria-valuenow','0')
   page.get_by_text('Status kelas',exact=True).wait_for()
   assert page.get_by_text('Siap dipelajari',exact=True).locator('..').inner_text().endswith('1')
   assert page.get_by_text('Terkunci',exact=True).locator('..').inner_text().endswith('1')
   assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
   if os.environ.get('DASH_SCREENSHOTS'):page.screenshot(path=f'/tmp/dash-academy-pkl-{width}.png')
   page.get_by_role('button',name='Lanjutkan belajar',exact=True).click()
   page.get_by_text('Belajar grid',exact=True).wait_for()
   if width>=1000:
    page.get_by_role('button',name='Ringkas sidebar',exact=True).click()
    page.get_by_role('button',name='Perluas sidebar',exact=True).wait_for()
   page.get_by_role('button',name='Kelas',exact=True).click()
   expect(page.get_by_role('button',name='Kelas',exact=True)).to_have_attribute('aria-current','page')
   if width>=1000:page.get_by_role('button',name='Perluas sidebar',exact=True).click()
   page.get_by_role('button',name='Komposisi lanjut terkunci',exact=True).wait_for()
   assert page.get_by_role('button',name='Komposisi lanjut terkunci',exact=True).is_disabled()
   page.get_by_role('button',name='Progres',exact=True).click()
   page.get_by_text('Progres belajar',exact=True).wait_for()
   assert page.get_by_role('progressbar',name='Progres 0 persen',exact=True).get_attribute('aria-valuenow')=='0'
   page.get_by_role('button',name='Ganti tema',exact=True).click()
   assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
   page.get_by_role('button',name='Karya',exact=True).click()
   page.get_by_text('Belum ada karya yang dinilai kompeten.',exact=True).wait_for()
   assert page.get_by_role('button',name='Penilaian',exact=True).count()==0
   page.get_by_role('button',name='Beranda',exact=True).click()
   page.get_by_role('button',name='Buka portal PKL',exact=True).wait_for()
   assert not errors,errors
   print('PASS Academy pastel learner dashboard, module lock, progress, theme, role, navigation',width,flush=True);ctx.close()
  for width in [320,1440]:
   ctx=browser.new_context(viewport={'width':width,'height':844});ctx.route('**/*',lambda r:mock(r,'owner-live'));ctx.add_init_script("localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(session))+");")
   page=ctx.new_page();page.goto(HOST+'/academy-live?team='+T)
   page.get_by_role('button',name='Ringkasan',exact=True).wait_for(timeout=20000)
   page.get_by_text('Ringkasan program',exact=True).wait_for()
   assert '2' in page.get_by_text('Modul terbit',exact=True).locator('..').inner_text().splitlines()
   assert '0' in page.get_by_text('Menunggu review',exact=True).locator('..').inner_text().splitlines()
   if os.environ.get('DASH_SCREENSHOTS'):page.screenshot(path=f'/tmp/dash-academy-mentor-{width}.png')
   page.get_by_role('button',name='Buka penilaian',exact=True).click()
   expect(page.get_by_role('button',name='Penilaian',exact=True)).to_have_attribute('aria-current','page')
   page.get_by_role('button',name='Ringkasan',exact=True).click()
   if width>=1000:page.get_by_role('button',name='Ringkas sidebar',exact=True).click()
   for label in ['Program','Kurikulum','Peserta','Penilaian','AI Tutor','Ringkasan']:
    button=page.get_by_role('button',name=label,exact=True)
    button.click()
    expect(button).to_have_attribute('aria-current','page')
   if width>=1000:page.get_by_role('button',name='Perluas sidebar',exact=True).click()
   assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
   assert page.get_by_role('button',name='Kelas',exact=True).count()==0
   print('PASS Academy mentor navigation role and selected state',width,flush=True);ctx.close()
  browser.close()
finally:server.shutdown()
