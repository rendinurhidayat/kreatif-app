"""Local Chromium mock test. Export with the fixture configuration in web-smoke.py."""
import importlib.util
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
spec=importlib.util.spec_from_file_location('smoke',Path(__file__).with_name('web-smoke.py'))
smoke=importlib.util.module_from_spec(spec);spec.loader.exec_module(smoke)
M={'date_wib':'2026-12-28','active_projects':8,'overdue_projects':2,'upcoming_projects':1,'overdue_tasks':1,'overdue_invoices':1}
RUN={'id':'a0000000-0000-4000-8000-000000000001','created_at':'2026-12-28T10:00:00Z','metrics':M}
A={'id':'a0000000-0000-4000-8000-000000000002','run_id':RUN['id'],'agent':'project','action':'review_deadlines','status':'pending','created_at':RUN['created_at'],'expires_at':'2027-01-01T10:00:00Z','decided_at':None,'metrics':M}
def route_request(route,state,role='owner'):
    req=route.request
    if not req.url.startswith(smoke.API+'/') or req.method=='OPTIONS':return smoke.mock(route,pkl=role=='pkl')
    headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, OPTIONS','content-type':'application/json'}
    status=200
    if '/rpc/kanae_dashboard' in req.url:
        assert req.post_data_json['p_team']==smoke.TEAM
        state['loads']+=1
        if state['unavailable']:
            status=404;data={'code':'PGRST202','message':'not found'}
        else:data={'runs':[RUN] if state['ran'] else [],'approvals':[dict(A,status=state['decision'],decided_at=RUN['created_at'] if state['decision']!='pending' else None)] if state['ran'] else []}
    elif '/rpc/kanae_run' in req.url:
        assert req.post_data_json['p_team']==smoke.TEAM
        state['ran']=True;data=RUN
    elif '/rpc/kanae_decide' in req.url:
        assert req.post_data_json['p_id']==A['id'];state['decision']=req.post_data_json['p_decision'];data={'id':A['id'],'status':state['decision']}
    elif '/functions/v1/kanae-summary' in req.url:
        assert req.post_data_json=={'team':smoke.TEAM,'run':RUN['id'],'consent':True};state['ai']+=1;data={'summary':'Prioritas QA: tinjau deadline.'}
    else:return smoke.mock(route,pkl=role=='pkl')
    route.fulfill(status=status,headers=headers,body=json.dumps(data))
def exact(page,text):return page.get_by_text(text,exact=True).first
def run():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
        for width,height in [(390,844),(1440,900)]:
            state={'loads':0,'unavailable':True,'ran':False,'decision':'pending','ai':0}
            context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
            context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
            context.route('**/*',lambda r:route_request(r,state))
            page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(smoke.HOST+'/command-center');smoke.visible(page,'Kanae Core belum dipasang')
            state['unavailable']=False;exact(page,'Muat ulang').click()
            smoke.visible(page,'Belum ada pemeriksaan')
            exact(page,'Jalankan pemeriksaan').click()
            smoke.visible(page,'Tinjau deadline produksi');smoke.visible(page,'2 job terlambat')
            page.screenshot(path='/tmp/kanae-'+str(width)+'.png',full_page=True)
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            exact(page,'Ringkas dengan AI (opsional)').click();smoke.visible(page,'Kirim angka agregat ke OpenAI?')
            exact(page,'Batal').click();assert state['ai']==0
            exact(page,'Ringkas dengan AI (opsional)').click();exact(page,'Setuju & ringkas').click()
            smoke.visible(page,'Prioritas QA');assert state['ai']==1
            exact(page,'Setujui').click();smoke.visible(page,'Setujui rekomendasi?')
            exact(page,'Batal').click();assert state['decision']=='pending'
            exact(page,'Setujui').click();page.get_by_text('Setujui',exact=True).last.click()
            smoke.visible(page,'Disetujui');assert state['decision']=='approved'
            exact(page,'Buka modul terkait').click();page.wait_for_url('**/proyek')
            assert not errors,errors
            print('PASS Kanae owner workflow',width,flush=True);context.close()
        context=browser.new_context(service_workers='block')
        context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
        blocked={'loads':0}
        context.route('**/*',lambda r:route_request(r,blocked,'pkl'))
        page=context.new_page();page.goto(smoke.HOST+'/command-center')
        smoke.visible(page,'hanya tersedia untuk pemilik');assert blocked['loads']==0
        print('PASS PKL deep link blocked before RPC',flush=True);browser.close()
if __name__=='__main__':run()
