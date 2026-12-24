"""Chromium fixture test: no production API or customer data."""
import json
from datetime import date,timedelta
from playwright.sync_api import sync_playwright
import importlib.util
from pathlib import Path
spec=importlib.util.spec_from_file_location('smoke',Path(__file__).with_name('web-smoke.py')); smoke=importlib.util.module_from_spec(spec);spec.loader.exec_module(smoke)
HOST,API=smoke.HOST,smoke.API
TOKEN='a1111111-1111-4111-8111-111111111111'; RECEIPT='a2222222-2222-4222-8222-222222222222'; PKG='b1111111-1111-4111-8111-111111111111'; BID='c1111111-1111-4111-8111-111111111111'
DAY=str(date.today()+timedelta(days=7))
PACKAGE={'id':PKG,'name':'Wedding QA','job_type':'Wedding','price':1500000,'description':'Dokumentasi acara'}
SETTINGS={'team_id':smoke.TEAM,'token':TOKEN,'enabled':True,'display_name':'Studio QA','package_ids':[PKG],'dp_percent':30,'blocked_dates':[],'terms':'Ketentuan uji','question':'Tema acara?'}
CTX={'display_name':'Studio QA','dp_percent':30,'terms':SETTINGS['terms'],'question':SETTINGS['question'],'version':'test-version','packages':[PACKAGE]}
BOOKING={'id':BID,'team_id':smoke.TEAM,'receipt':RECEIPT,'client_name':'Klien QA','phone':'6281234567890','email':'qa@example.test','job_type':'Wedding','kind':'foto','package_name':'Wedding QA','package_price':1500000,'dp_amount':450000,'shoot_date':DAY,'shoot_until':DAY,'shoot_time':'09:00:00','shoot_end':'12:00:00','location':'Venue QA','notes':'QA','answer':'Garden','reference_url':'','question_snapshot':'Tema acara?','status':'pending','project_id':None,'invoice_id':None,'created_at':'2026-12-24'}
def fixture(route,state,role='owner'):
    req=route.request; u=req.url
    if req.method=='OPTIONS':return smoke.mock(route)
    if not u.startswith(API+'/'):return smoke.mock(route)
    headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET, POST, PATCH, DELETE, OPTIONS, HEAD','content-type':'application/json','content-range':'0-0/1'}
    data=None
    if '/rpc/booking_context' in u:data=CTX if req.post_data_json['p_token']==TOKEN else None
    elif '/rpc/booking_check' in u:data=state['slot']
    elif '/rpc/booking_submit' in u:
        body=req.post_data_json
        assert body['p_details']['consent'] is True;assert body['p_details']['package_id']==PKG
        assert body['p_details']['name']=='Klien QA';state['submits']+=1
        data={'receipt':RECEIPT,'status':'pending'}
    elif '/rpc/booking_status' in u:data={'status':state['status'],'dp_amount':450000,'portal_token':smoke.PORTAL_TOKEN if state['status']=='confirmed' else None} if req.post_data_json['p_receipt']==RECEIPT else None
    elif '/rest/v1/booking_settings?' in u:data=SETTINGS
    elif '/rest/v1/packages?' in u:data=[PACKAGE]
    elif '/rest/v1/booking_requests?' in u:
        b={**BOOKING,'status':state['status'],'project_id':smoke.PID if state['status']!='pending' else None,'invoice_id':'d1111111-1111-4111-8111-111111111111' if state['status']!='pending' else None}
        data=[b] if ('status=eq.' not in u or 'status=eq.'+state['status'] in u) else []
    elif '/rpc/review_booking' in u:
        action=req.post_data_json['p_action'];state['actions'].append(action)
        state['status']={'approve':'awaiting_dp','confirm_dp':'confirmed','reject':'rejected','cancel':'cancelled'}[action]
        data=[{**BOOKING,'status':state['status'],'project_id':smoke.PID,'invoice_id':'d1111111-1111-4111-8111-111111111111'}]
    elif '/rpc/save_booking_settings' in u:
        state['saves']+=1;data=[{**SETTINGS,'enabled':req.post_data_json['p_enabled'],'dp_percent':req.post_data_json['p_dp']}]
    elif role=='crew' and '/rest/v1/teams?' in u:data=[{'id':smoke.TEAM,'name':'QA','owner_id':'44444444-4444-4444-8444-444444444444'}]
    elif role=='crew' and '/rest/v1/team_members?' in u:data={'role':'member'}
    else:return smoke.mock(route)
    return route.fulfill(status=200,headers=headers,body=json.dumps(data))
def exact(page,text):return page.get_by_text(text,exact=True).first
def visible(page,text):smoke.visible(page,text)
def run():
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
        for width,height in [(390,844),(1440,900)]:
            state={'status':'pending','slot':False,'submits':0,'actions':[],'saves':0}
            context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
            context.route('**/*',lambda r:fixture(r,state))
            page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(HOST+'/booking')
            visible(page,'Form booking tidak tersedia')
            page.goto(HOST+'/booking?studio='+TOKEN)
            visible(page,'Rencanakan momen Anda.')
            assert page.get_by_text('Pengaturan',exact=True).count()==0
            page.get_by_role('button',name='Aktifkan mode terang').click()
            assert page.evaluate("localStorage.getItem('studio8:appearance')")=='light'
            page.get_by_role('button',name='Aktifkan mode gelap').click()
            exact(page,'Wedding').click();page.get_by_label('Pilih paket Wedding QA').click()
            visible(page,'450.000')
            page.locator('input[type=date]').nth(0).fill(DAY)
            page.locator('input[type=time]').nth(0).fill('09:00')
            page.locator('input[type=time]').nth(1).fill('12:00')
            exact(page,'Cek ketersediaan jadwal').click();visible(page,'Jadwal tidak tersedia.')
            state['slot']=True;exact(page,'Cek ketersediaan jadwal').click();visible(page,'Jadwal tersedia untuk diajukan.')
            page.get_by_label('Lokasi acara',exact=True).fill('Venue QA')
            page.get_by_label('Nama lengkap',exact=True).fill('Klien QA')
            page.get_by_label('Nomor WhatsApp',exact=True).fill('081234567890')
            page.get_by_label('Email (opsional)',exact=True).fill('qa@example.test')
            page.get_by_label('Tema acara?',exact=True).fill('Garden')
            exact(page,'Kirim permintaan booking').click();visible(page,'Setujui pengiriman data booking')
            assert state['submits']==0
            page.get_by_role('checkbox').click()
            assert not page.get_by_text('Setujui pengiriman data booking terlebih dahulu.',exact=True).is_visible()
            page.screenshot(path=f'/tmp/booking-form-{width}.png',full_page=True)
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            exact(page,'Kirim permintaan booking').click();visible(page,'Status booking');visible(page,'Menunggu review')
            assert state['submits']==1 and 'receipt='+RECEIPT in page.url
            state['status']='awaiting_dp';exact(page,'Perbarui status').click();visible(page,'Menunggu DP')
            state['status']='confirmed';exact(page,'Perbarui status').click();visible(page,'Buka portal klien')
            assert not errors,errors
            print('PASS public booking validation, slot check, submission, receipt, theme, viewport',width,flush=True)
            context.close()
            # Separate authenticated owner fixture.
            state['status']='pending'
            context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
            context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
            context.route('**/*',lambda r:fixture(r,state))
            page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(HOST+'/booking-admin');visible(page,'Antrean booking');visible(page,'Klien QA')
            page.get_by_label('Detail booking Klien QA').click();visible(page,'Hubungi via WhatsApp')
            page.screenshot(path=f'/tmp/booking-admin-{width}.png',full_page=True)
            exact(page,'Setujui & buat job + invoice').click();exact(page,'Lanjutkan').click()
            visible(page,'Status: Menunggu DP')
            exact(page,'DP').click();visible(page,'Klien QA');page.get_by_label('Detail booking Klien QA').click() if not exact(page,'Konfirmasi DP').is_visible() else None
            exact(page,'Konfirmasi DP').click();exact(page,'Lanjutkan').click();visible(page,'Status: Terkonfirmasi')
            assert state['actions']==['approve','confirm_dp']
            page.get_by_text('Pengaturan',exact=True).last.click();visible(page,'Publikasi form')
            page.get_by_label('DP (%)',exact=True).fill('40')
            exact(page,'Simpan pengaturan').click();visible(page,'Form aktif. Tautan publik siap dibagikan.')
            assert state['saves']==1
            assert not errors,errors
            print('PASS owner booking inbox, approval, DP, package settings',width,flush=True)
            context.close()
        context=browser.new_context(service_workers='block')
        context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
        context.route('**/*',lambda r:fixture(r,state,'crew'))
        page=context.new_page();page.goto(HOST+'/booking-admin');visible(page,'Hanya pemilik studio')
        print('PASS direct route crew guard',flush=True);context.close();browser.close()
if __name__=='__main__':run()
