"""Stage web E2E against local isolated SQL harness; no Google/AI/production calls."""
import base64,json,time,re,zlib,struct,os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:4191'
API='http://127.0.0.1:54321'
def uid(n):return '00000000-0000-4000-8000-'+str(n).zfill(12)
def b64(v):return base64.urlsafe_b64encode(json.dumps(v).encode()).decode().rstrip('=')
def session(actor):
    exp=int(time.time())+3600
    token=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':actor,'exp':exp,'iat':int(time.time()),'role':'authenticated','aud':'authenticated'})+'.testsig'
    return {'access_token':token,'refresh_token':'local-test-refresh','expires_in':3600,'expires_at':exp,'token_type':'bearer','user':{'id':actor,'email':'test@example.invalid','aud':'authenticated','role':'authenticated','user_metadata':{'full_name':'Mentor Demo' if actor==uid(2) else 'Siswa Demo'},'app_metadata':{'provider':'google'},'created_at':'2027-01-01T00:00:00Z'}}
def png(i):
    def chunk(tag,data):return struct.pack('!I',len(data))+tag+data+struct.pack('!I',zlib.crc32(tag+data)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!IIBBBBB',1,1,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes([0,40*i,80,100])))+chunk(b'IEND',b'')
def click(p,s):p.get_by_role('button',name=s,exact=True).click(timeout=20000)
def student_nav(p,s):click(p,{'Materi':'Kelas','AI Tutor':'Tutor','Portofolio':'Karya'}.get(s,s) if os.getenv('ACADEMY_STANDALONE_QA')=='1' else s)
def fill(p,s,value):p.get_by_role('textbox',name=s,exact=True).fill(value)
def tab(p,s):p.get_by_role('tab',name=s,exact=True).click(timeout=20000)
def wait(p,s):p.get_by_text(s,exact=True).wait_for(timeout=25000)
def page(browser,actor,width,height):
    context=browser.new_context(viewport={'width':width,'height':height})
    session_json=json.dumps(session(actor))
    context.add_init_script("localStorage.setItem('sb-127-auth-token', "+json.dumps(session_json)+");")
    context.add_init_script("""window.google={accounts:{oauth2:{initTokenClient:cfg=>({requestAccessToken:()=>cfg.callback({access_token:'fixture-token',expires_in:3600})}),hasGrantedAllScopes:()=>true}}};""")
    p=context.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg: print('CONSOLE',msg.text[:160],flush=True) if msg.type=='error' else None)
    def route(r):
        url=r.request.url
        if url.startswith(BASE) or url.startswith(API):r.continue_()
        elif url.startswith('https://classroom.googleapis.com/v1/courses?'):
            r.fulfill(json={'courses':[{'id':'demo-course','name':'Classroom Video Demo','courseState':'ACTIVE'}]})
        elif url.startswith('https://classroom.googleapis.com/v1/courses/demo-course/courseWorkMaterials?'):
            r.fulfill(json={'courseWorkMaterial':[{'id':'demo-mat','title':'Materi Classroom Demo','state':'PUBLISHED','alternateLink':'https://classroom.google.com/c/course/m/material/details'}]})
        else:r.abort()
    p.route('**/*',route)
    p.goto(BASE+'/academy-live'+('?team='+uid(1) if os.getenv('ACADEMY_STANDALONE_QA')=='1' else ''),wait_until='domcontentloaded')
    return context,p,errors
def run():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
        ownerctx,mentor,me=page(browser,uid(2),1440,900)
        if os.getenv('ACADEMY_STANDALONE_QA')!='1':click(mentor,'Siapkan kurikulum awal')
        wait(mentor,'Mentor · pemilik tim')
        assert mentor.get_by_role('tab',name='Mode siswa').count()==0
        click(mentor,'Program');click(mentor,'Tambahkan PKL 2027');wait(mentor,'Kurikulum PKL 2027 tersedia.')
        for path in ['Desain Komunikasi Visual','Multimedia','Fotografi','Videografi']:
            assert mentor.get_by_role('button',name=path+' · PKL 2027',exact=True).count()==1
        click(mentor,'Videografi · PKL 2027');click(mentor,'Peserta');click(mentor,'Siswa Demo');fill(mentor,'Angkatan','PKL 2027');click(mentor,'Tambah peserta');wait(mentor,'Peserta PKL terdaftar.')
        click(mentor,'Desain Komunikasi Visual');click(mentor,'Peserta');click(mentor,'Siswa Demo');fill(mentor,'Angkatan','PKL Demo');click(mentor,'Tambah peserta');wait(mentor,'Peserta PKL terdaftar.')
        click(mentor,'Broadcasting & Multimedia');click(mentor,'Siswa Demo');fill(mentor,'Angkatan','PKL Demo');click(mentor,'Tambah peserta');wait(mentor,'Peserta PKL terdaftar.')
        click(mentor,'Kurikulum');click(mentor,'Editing video: alur Premiere');click(mentor,'Edit modul')
        click(mentor,'Hubungkan Google Classroom');click(mentor,'Classroom Video Demo')
        click(mentor,'Tambahkan Materi Classroom Demo');wait(mentor,'Materi Classroom Demo · Google Classroom')
        click(mentor,'Publikasikan modul');wait(mentor,'Modul dipublikasikan.')
        studentctx,student,se=page(browser,uid(3),390,844);wait(student,'Siswa · PKL')
        assert student.get_by_role('tab',name='Mode mentor').count()==0
        click(student,'Videografi · PKL 2027');student_nav(student,'Materi');assert student.get_by_role('button',name=re.compile('terkunci')).count()==17
        assert student.get_by_role('button',name='Buka buku kurikulum PDF').count()==1
        student.evaluate("window.qaOpened=null; window.open=(url)=>{window.qaOpened=url; return {opener:null,focus:()=>{}};}")
        click(student,'Buka buku kurikulum PDF')
        assert student.evaluate("window.qaOpened").endswith('/academy-pkl-2027.pdf')
        pdf=student.request.get(BASE+'/academy-pkl-2027.pdf')
        assert pdf.ok and pdf.body().startswith(b'%PDF')
        click(student,'Orientasi, SOP & K3');wait(student,'Target kompetensi: Alat kembali utuh, paham jalur bantuan dan batas akses; mentor mengesahkan kesiapan.')
        click(student,'Desain Komunikasi Visual');student_nav(student,'Materi');assert student.get_by_role('button',name=re.compile('terkunci')).count()==17
        student_nav(student,'AI Tutor');fill(student,'Pertanyaan untuk AI Tutor','Jelaskan prinsip belajar');click(student,'Tanya AI Tutor');student.get_by_text(re.compile(r'\[Simulasi provider\] Materi:')).wait_for(timeout=20000)
        click(student,'Broadcasting & Multimedia');student_nav(student,'Materi');click(student,'Editing video: alur Premiere');tab(student,'Sumber');wait(student,'Materi Classroom Demo')
        tab(student,'Praktik');fill(student,'Catatan pengerjaan','Bukti latihan integrasi SQL')
        with TemporaryDirectory() as tmp:
            for i in range(3):
                f=Path(tmp)/('file'+str(i)+'.png');f.write_bytes(png(i))
                with student.expect_file_chooser(timeout=15000) as fc:click(student,'Pilih bukti '+str(i+1))
                fc.value.set_files(str(f));wait(student,f.name)
            click(student,'Kirim tugas');wait(student,'Tugas tersimpan untuk dinilai mentor.')
        student.reload(wait_until='domcontentloaded');wait(student,'Siswa · PKL')
        click(student,'Broadcasting & Multimedia');student_nav(student,'Materi');click(student,'Editing video: alur Premiere');tab(student,'Praktik');wait(student,'Bukti latihan integrasi SQL')
        mentor.reload(wait_until='domcontentloaded');wait(mentor,'Mentor · pemilik tim');click(mentor,'Broadcasting & Multimedia');click(mentor,'Penilaian');click(mentor,'Editing video: alur Premiere')
        for item in mentor.get_by_role('button',name='4',exact=True).all():item.click()
        click(mentor,'Terverifikasi');fill(mentor,'Feedback mentor','Kompeten di staging lokal');click(mentor,'Setujui kompetensi');wait(mentor,'Penilaian tersimpan.')
        student.reload(wait_until='domcontentloaded');wait(student,'Siswa · PKL');click(student,'Broadcasting & Multimedia');student_nav(student,'Portofolio');wait(student,'Kompeten di staging lokal')
        assert student.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
        assert not me and not se,(me,se)
        print('PASS: role-based owner/student, real SQL persistent catalog/enrollment/attempt/review, mocked Classroom OAuth and Tutor provider, mobile/desktop',flush=True)
        studentctx.close();ownerctx.close();browser.close()
if __name__=='__main__':run()
