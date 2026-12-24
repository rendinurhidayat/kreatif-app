"""Chromium fixture test: no production API or customer data."""
import json,base64,io
from PIL import Image
import zxingcpp
from datetime import date,timedelta
from playwright.sync_api import sync_playwright
import importlib.util
from pathlib import Path
spec=importlib.util.spec_from_file_location('smoke',Path(__file__).with_name('web-smoke.py')); smoke=importlib.util.module_from_spec(spec);spec.loader.exec_module(smoke)
HOST,API=smoke.HOST,smoke.API
TOKEN='a1111111-1111-4111-8111-111111111111'; RECEIPT='a2222222-2222-4222-8222-222222222222'; PKG='b1111111-1111-4111-8111-111111111111'; BID='c1111111-1111-4111-8111-111111111111'
DAY=str(date.today()+timedelta(days=7)); NEWDAY=str(date.today()+timedelta(days=8))
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR3sAAAAASUVORK5CYII=')
STAMP='2026-12-24T12:00:00.000000+00:00'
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
    resched={**state.get('resched',{}),'reschedule_result':state.get('reschedule_result'), 'reschedule_requested_at':STAMP}
    if '/storage/v1/object/booking-references/' in u and req.method=='POST':
        assert RECEIPT+'/reference' in u
        assert req.headers.get('content-type','').startswith('image/png')
        assert state['submits']==1
        state['uploads']+=1
        if state.get('fail_upload') and state['uploads']==1:
            return route.fulfill(status=400,headers=headers,body=json.dumps({'statusCode':'400','error':'QA upload failure','message':'QA upload failure'}))
        state['photo']=True
        data={'Key':'booking-references/'+RECEIPT+'/reference'}
    elif '/storage/v1/object/sign/booking-references/' in u and req.method=='POST':
        assert req.post_data_json['expiresIn']==300
        data={'signedURL':'/object/sign/booking-references/'+RECEIPT+'/reference?token=qa'}
    elif '/storage/v1/object/sign/booking-references/' in u and req.method=='GET':
        return route.fulfill(status=200,headers={'content-type':'image/png','access-control-allow-origin':'*'},body=PNG)
    elif '/rpc/booking_context' in u:data=CTX if req.post_data_json['p_token']==TOKEN else None
    elif '/rpc/booking_check' in u:data=state['slot']
    elif '/rpc/booking_submit' in u:
        body=req.post_data_json
        assert body['p_details']['consent'] is True;assert body['p_details']['package_id']==PKG
        assert body['p_details']['name']=='Klien QA';state['submits']+=1
        data={'receipt':RECEIPT,'status':'pending'}
    elif '/rpc/booking_status' in u:data={'status':state['status'],'dp_amount':450000,'portal_token':smoke.PORTAL_TOKEN if state['status']=='confirmed' else None,'shoot_date':state.get('day',DAY),'shoot_until':state.get('day',DAY),'shoot_time':'09:00:00','shoot_end':'12:00:00','reference_uploaded':state.get('photo',False),'reference_allowed':state['status']=='pending',**resched} if req.post_data_json['p_receipt']==RECEIPT else None
    elif '/rpc/request_booking_reschedule' in u:
        payload=req.post_data_json;assert payload['p_receipt']==RECEIPT;assert payload['p_day']==NEWDAY
        state['resched']={'reschedule_day':payload['p_day'],'reschedule_until':payload['p_last'],'reschedule_start':payload['p_start'],'reschedule_end':payload['p_end']}
        state['reschedule_result']='pending'
    elif '/rpc/review_booking_reschedule' in u:
        assert req.post_data_json['p_expected']==STAMP
        state['reschedule_result']='approved' if req.post_data_json['p_action']=='approve' else 'rejected'
        if state['reschedule_result']=='approved':state['day']=NEWDAY
        data=[{**BOOKING,'status':state['status'],'shoot_date':state.get('day',DAY),'shoot_until':state.get('day',DAY),**resched,'reschedule_result':state['reschedule_result']}]
    elif '/rest/v1/booking_settings?' in u:data=SETTINGS
    elif '/rest/v1/packages?' in u:data=[PACKAGE]
    elif '/rest/v1/booking_requests?' in u:
        b={**BOOKING,**resched,'status':state['status'],'project_id':smoke.PID if state['status']!='pending' else None,'invoice_id':'d1111111-1111-4111-8111-111111111111' if state['status']!='pending' else None}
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
            state={'status':'pending','slot':False,'submits':0,'actions':[],'saves':0,'uploads':0,'photo':False,'fail_upload':width==390}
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
            with page.expect_file_chooser() as chooser:exact(page,'Pilih foto referensi').click()
            chooser.value.set_files({'name':'reference.png','mimeType':'image/png','buffer':PNG})
            visible(page,'Hapus foto pilihan')
            page.screenshot(path=f'/tmp/booking-form-{width}.png',full_page=True)
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            exact(page,'Kirim permintaan booking').click();visible(page,'Status booking');visible(page,'Menunggu review')
            assert state['submits']==1 and 'receipt='+RECEIPT in page.url
            if width==390:
                visible(page,'Booking diterima, tetapi unggahan foto belum berhasil')
                with page.expect_file_chooser() as chooser:exact(page,'Pilih foto referensi').click()
                chooser.value.set_files({'name':'retry.png','mimeType':'image/png','buffer':PNG})
                exact(page,'Kirim foto referensi').click()
                visible(page,'Foto referensi diterima');assert state['uploads']==2 and state['submits']==1
            else:
                visible(page,'Foto referensi diterima');assert state['uploads']==1
            state['status']='awaiting_dp';exact(page,'Perbarui status').click();visible(page,'Menunggu DP')
            state['status']='confirmed';exact(page,'Perbarui status').click();visible(page,'Buka portal klien')
            exact(page,'Ajukan reschedule').click()
            page.locator('input[type=date]').nth(0).fill(NEWDAY)
            exact(page,'Kirim permintaan reschedule').click()
            visible(page,'Reschedule menunggu review');assert state['reschedule_result']=='pending'
            assert not errors,errors
            print('PASS public booking validation, slot check, submission, photo upload/retry, receipt, reschedule, theme, viewport',width,flush=True)
            context.close()
            # Separate authenticated owner fixture.
            state['status']='pending'
            context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
            context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
            context.route('**/*',lambda r:fixture(r,state))
            page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(HOST+'/booking-admin');visible(page,'Antrean booking');visible(page,'Klien QA')
            exact(page,'Lihat QR Code booking').click()
            code=page.get_by_label('QR Code formulir booking publik')
            code.wait_for()
            decoded=zxingcpp.read_barcode(Image.open(io.BytesIO(code.screenshot())))
            assert decoded is not None and '/booking?studio='+TOKEN in decoded.text, decoded
            with page.expect_download() as download:exact(page,'Unduh QR Code (SVG)').click()
            assert download.value.suggested_filename=='studio8-booking-qr.svg'
            exact(page,'Sembunyikan QR Code').click()
            page.get_by_label('Detail booking Klien QA').click();visible(page,'Hubungi via WhatsApp')
            exact(page,'Lihat foto referensi').click();page.get_by_label('Foto referensi klien',exact=True).wait_for()
            visible(page,'Permintaan reschedule')
            exact(page,'Setujui reschedule').click();exact(page,'Lanjutkan').click();visible(page,'Jadwal booking dan job diperbarui')
            assert state['reschedule_result']=='approved'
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
            print('PASS owner booking inbox, QR decode/download, signed photo, reschedule approval, DP, package settings',width,flush=True)
            context.close()
        context=browser.new_context(service_workers='block')
        context.add_init_script(script="localStorage.setItem('sb-127-auth-token',"+json.dumps(json.dumps(smoke.SESSION))+");")
        context.route('**/*',lambda r:fixture(r,state,'crew'))
        page=context.new_page();page.goto(HOST+'/booking-admin');visible(page,'Hanya pemilik studio')
        print('PASS direct route crew guard',flush=True);context.close();browser.close()
if __name__=='__main__':run()
