"""Run with Playwright Python against the isolated web export, port 4191."""
from pathlib import Path
from tempfile import TemporaryDirectory
from base64 import b64decode
from playwright.sync_api import sync_playwright
import os,re
URL=os.getenv('ACADEMY_TEST_URL','http://127.0.0.1:4191')
PNG=b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6iTwAAAAASUVORK5CYII=')
def button(page,name):
    return page.get_by_role('button',name=name,exact=True)
def click(page,name):
    button(page,name).click(timeout=15000)
def tab(page,name):
    page.get_by_role('tab',name=name,exact=True).click()
def fill(page,label,value):
    page.get_by_role('textbox',name=label,exact=True).fill(value)
def checked(page):
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'), 'horizontal overflow'
def run(p):
    browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
    for size in [(390,844),(1440,900)]:
        page=browser.new_page(viewport={'width':size[0],'height':size[1]})
        errors=[];external=[]
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        def route(r):
            if r.request.url.startswith(URL): r.continue_()
            else: external.append(r.request.url);r.abort()
        page.route('**/*',route)
        page.goto(URL,wait_until='domcontentloaded')
        page.get_by_text('STUDIO 8 · QA Integration',exact=True).wait_for(timeout=30000)
        assert page.get_by_text('PREVIEW · Data demo',exact=True).count()==0
        click(page,'Buka demo Academy')
        page.wait_for_url('**/academy-preview')
        page.get_by_text('PREVIEW · Data demo',exact=True).wait_for(timeout=30000)
        checked(page)
        tab(page,'Absen'); page.get_by_text('Tampilan alur · belum terhubung',exact=True).wait_for()
        tab(page,'Belajar'); page.get_by_text('PREVIEW · Data demo',exact=True).wait_for()
        click(page,'Pengaturan Academy')
        click(page,'Broadcasting & Multimedia')
        click(page,'Lanjutkan belajar')
        tab(page,'Sumber')
        click(page,'Putar video')
        assert page.locator('iframe').get_attribute('src').startswith('https://www.youtube-nocookie.com/embed/')
        button(page,'Tandai dipelajari').first.click()
        tab(page,'Kuis')
        click(page,'Tinjau timeline, suara, teks dan pengaturan ekspor')
        page.get_by_text('Jawaban benar',exact=True).wait_for()
        tab(page,'Praktik')
        fill(page,'Catatan pengerjaan','Draft lintas portal')
        tab(page,'Logbook'); page.get_by_text('Logbook harian',exact=True).wait_for()
        tab(page,'Belajar'); assert page.get_by_role('textbox',name='Catatan pengerjaan',exact=True).input_value()=='Draft lintas portal'
        fill(page,'Catatan pengerjaan','')
        click(page,'Kirim tugas')
        page.get_by_text('Isi catatan dan lampirkan bukti berbeda untuk ketiga kategori (JPG, PNG, PDF).',exact=True).wait_for()
        fill(page,'Catatan pengerjaan','Bukti latihan pengujian')
        with TemporaryDirectory() as tmp:
            for i in range(1,4):
                path=Path(tmp)/('bukti-'+str(i)+'.png');path.write_bytes(PNG)
                with page.expect_file_chooser(timeout=10000) as fc: click(page,'Pilih bukti '+str(i))
                fc.value.set_files(str(path))
                page.get_by_text(path.name,exact=True).wait_for()
            click(page,'Kirim tugas')
            page.get_by_text('Tugas terkirim untuk dinilai mentor.',exact=True).wait_for()
        tab(page,'Mode mentor')
        click(page,'Penilaian')
        click(page,'Editing video: alur Premiere')
        for item in page.get_by_role('button',name='4',exact=True).all(): item.click()
        click(page,'Terverifikasi')
        fill(page,'Feedback mentor','Hasil sesuai brief')
        click(page,'Setujui kompetensi')
        page.get_by_text('Penilaian disimpan. Modul berikutnya terbuka.',exact=True).wait_for()
        tab(page,'Mode siswa')
        click(page,'Portofolio')
        page.get_by_text('Hasil sesuai brief',exact=True).wait_for()
        click(page,'Desain Komunikasi Visual')
        click(page,'Materi')
        assert page.get_by_role('button',name=re.compile('terkunci')).count()==17
        click(page,'Ganti tema');checked(page)
        click(page,'PPLG / RPL')
        click(page,'Tutor referensi')
        page.get_by_text('React · Quick Start',exact=True).wait_for()
        tab(page,'Mode mentor')
        click(page,'Program')
        fill(page,'Nama program','Administrasi Perkantoran')
        fill(page,'Deskripsi program','Program latihan dokumentasi dan pengarsipan.')
        click(page,'Buat program')
        page.get_by_text('Program berhasil dibuat. Tambahkan modul dan peserta.',exact=True).wait_for()
        click(page,'Peserta')
        fill(page,'Nama peserta demo','Peserta latihan')
        fill(page,'Angkatan','Demo 2027')
        click(page,'Tambah peserta')
        page.get_by_text('Publikasikan modul wajib terlebih dahulu.',exact=True).wait_for()
        click(page,'Kurikulum')
        click(page,'Tambah modul')
        fill(page,'Judul modul','Dokumentasi latihan')
        click(page,'Publikasikan modul')
        page.get_by_text('Isi seluruh materi, kuis, indikator dan minimal satu sumber yang valid sebelum publikasi.',exact=True).wait_for()
        fill(page,'Judul sumber','Video tutorial Adobe')
        fill(page,'URL sumber HTTPS','https://youtube.com.evil.test/watch?v=48Fn-PQILIY')
        click(page,'Tambah sumber')
        page.get_by_text('Masukkan judul dan URL HTTPS yang valid serta belum ada.',exact=True).wait_for()
        fill(page,'URL sumber HTTPS','https://youtu.be/48Fn-PQILIY')
        click(page,'Tambah sumber')
        page.get_by_text('Video tutorial Adobe · YouTube',exact=True).wait_for()
        click(page,'Simpan draf')
        page.get_by_text('Draf tersimpan selama sesi.',exact=True).wait_for()
        tab(page,'Mode siswa')
        click(page,'Materi')
        assert page.get_by_role('button',name='Dokumentasi latihan',exact=True).count()==0
        assert not [x for x in external if 'supabase' in x],external
        assert not errors,errors
        print('PASS',size,'student/mentor, sources, quiz, upload, grading, portfolio, theme',flush=True)
        page.close()
    browser.close()
with sync_playwright() as p:run(p)
