"""Render the annual original DKV companion. Requires Python 3 + reportlab + DejaVu."""
import json, re, sys
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, Color, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

ROOT=Path(__file__).resolve().parents[1]
book=json.loads((ROOT/'src/lib/academy-dkv-textbook.json').read_text())
raw=(ROOT/'src/lib/academy-curriculum.ts').read_text()
curr=json.JSONDecoder().raw_decode(raw.split('export const curriculum: Curriculum = ',1)[1])[0]
track=next(t for t in curr['tracks'] if t['id']=='dkv')
syllabus={m['slot']:m for m in curr['common']+track['modules']}
slots={s['slot']:s for s in curr['slots']}
out=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'public/academy-dkv-2027-buku-ajar.pdf'
out.parent.mkdir(parents=True,exist_ok=True)
for name,file in [('Book','DejaVuSans.ttf'),('Bold','DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name,'/usr/share/fonts/truetype/dejavu/'+file))
W,H=A4; M=38; C=W-2*M
ink=HexColor('#182834'); muted=HexColor('#52616A'); accent=HexColor('#A63D14'); cream=HexColor('#F8F4EC'); pale=HexColor('#E5EDEB'); border=HexColor('#D7DBD7')
c=canvas.Canvas(str(out),pagesize=A4,pageCompression=1)
c.setTitle('STUDIO 8 Academy | Buku Ajar DKV 2027'); c.setAuthor('STUDIO 8 Academy'); c.setSubject('18 modul DKV, pembelajaran praktis dan kurikulum tahunan')
page=0
def p(text,x,y,width,fs=10.1,leading=None,font='Book',color=ink,link=None):
    st=ParagraphStyle('p',fontName=font,fontSize=fs,leading=leading or fs*1.32,textColor=color,spaceAfter=0,allowWidows=0,allowOrphans=0)
    par=Paragraph(escape(str(text)),st); w,h=par.wrap(width,1000); par.drawOn(c,x,y-h)
    if link:c.linkURL(link,(x,y-h,x+width,y),relative=0,thickness=0)
    return y-h
def box(x,y,w,h,fill=cream,stroke=None,r=9):
    c.setFillColor(fill); c.setStrokeColor(stroke or fill); c.roundRect(x,y-h,w,h,r,stroke=bool(stroke),fill=1)
def rule(y,x=M,w=C):
    c.setStrokeColor(border); c.setLineWidth(.6); c.line(x,y,x+w,y)
def label(t,x,y,w=C):return p(t,x,y,w,9.4,font='Bold',color=accent)
def heading(t,x,y,w=C,fs=13):return p(t,x,y,w,fs,font='Bold')
def page_start(section,title,subtitle=None):
    global page
    page+=1;c.setFillColor(white);c.rect(0,0,W,H,fill=1,stroke=0)
    c.setFillColor(accent);c.rect(0,H-8,W,8,fill=1,stroke=0)
    y=H-35
    label('STUDIO 8 ACADEMY   /   DKV 2027',M,y)
    p(section,W-M-159,y,159,8.7,font='Bold',color=muted)
    y-=27;y=heading(title,M,y,C,24)-5
    if subtitle:y=p(subtitle,M,y,C,10.2,color=muted)-10
    rule(y);return y-14
def finish(y=None):
    if y is not None and y<51:raise RuntimeError(f'Page {page}: exceeds content zone ({y:.2f})')
    rule(35)
    p('STUDIO 8 ACADEMY  •  Edisi 2027.1  /  revisi buku 1.0',M,26,C,8,color=muted)
    c.setFont('Bold',9);c.setFillColor(ink);c.drawRightString(W-M,17,f'{page:02d}')
    c.showPage()
def diagram(v,x,y,w):
    title_y=label(v['title'],x+10,y-10,w-20)-8
    kind=v['kind']; items=v['items']; top=title_y
    def item(t,xx,yy,ww,hh=32,shade=white):
        box(xx,yy,ww,hh,shade,border,5)
        yy=p(t['label'],xx+7,yy-5,ww-14,8.5,font='Bold');
        p(t['detail'],xx+7,yy-2,ww-14,7.9,color=muted)
    if kind=='palette':
        col=(w-30)/2; hh=61
        for i,t in enumerate(items):
            xx=x+10+(i%2)*(col+10); yy=top-(i//2)*(hh+8)
            box(xx,yy,col,26,HexColor(t['color']),border,4)
            p(t['label'],xx,yy-30,col,9,font='Bold')
            p(t['detail'],xx,yy-43,col,8.2,color=muted)
        return top-2*(hh+8)
    if kind=='ratios':
        col=(w-26)/3
        maxh=85
        for i,t in enumerate(items):
            ww=47; hh=ww/[1,4/5,9/16][i]; xx=x+7+i*col+(col-ww)/2; yy=top-maxh+hh
            box(xx,yy,ww,hh,white,accent,4)
            box(xx+5,yy-5,ww-10,5,accent,None,2)
            box(xx+5,yy-15,ww-10,max(12,hh-31),pale,None,3)
            box(xx+8,yy-hh+12,ww-16,5,accent,None,2)
            p(t['label'],x+7+i*col,top-maxh-7,col,9,font='Bold')
            p(t['detail'],x+7+i*col,top-maxh-21,col,7.5,color=muted)
        return top-maxh-36
    if kind=='layout':
        xx=x+10; yy=top; ww=81; hh=123
        box(xx,yy,ww,hh,white,border,4)
        p('JUDUL ACARA',xx+6,yy-6,ww-12,7.9,font='Bold')
        box(xx+6,yy-22,ww-12,55,pale,None,3)
        # Simple original pictogram: mountains and sun.
        c.setFillColor(accent);c.circle(xx+57,yy-37,5,fill=1,stroke=0)
        c.setFillColor(HexColor('#8CA8A8'));path=c.beginPath();path.moveTo(xx+12,yy-70);path.lineTo(xx+32,yy-43);path.lineTo(xx+50,yy-70);path.close();c.drawPath(path,fill=1,stroke=0)
        p('Tanggal · Lokasi',xx+6,yy-81,ww-12,7.2)
        box(xx+6,yy-98,ww-12,18,accent,None,3);p('DAFTAR',xx+12,yy-101,ww-24,8,font='Bold',color=white)
        lx=xx+ww+10
        for i,t in enumerate(items):
            z=top-i*31;p(f'{i+1}. {t["label"]}',lx,z,w-111,8.4,font='Bold');p(t['detail'],lx,z-13,w-111,7.5,color=muted)
        return top-131
    if kind=='matrix':
        col=(w-30)/2; hh=44
        for i,t in enumerate(items):item(t,x+10+(i%2)*(col+10),top-(i//2)*(hh+7),col,hh)
        return top-2*(hh+7)
    if kind=='layers':
        for i,t in enumerate(items):
            yy=top-i*29
            box(x+10,yy,w-20,25,white,border,4)
            box(x+16,yy-5,15,15,HexColor(t['color']),None,3)
            p(t['label'],x+38,yy-3,w-48,8.2,font='Bold');p(t['detail'],x+38,yy-14,w-48,7.3,color=muted)
        return top-len(items)*29
    if kind=='tree':
        for i,t in enumerate(items):
            yy=top-i*26;box(x+18,yy,w-28,23,white,border,4);box(x+8,yy-6,7,10,accent,None,2)
            p(t['label'],x+24,yy-3,71,7.7,font='Bold');p(t['detail'],x+95,yy-3,w-105,7.4,color=muted)
        return top-len(items)*26
    hh=32
    for i,t in enumerate(items):
        yy=top-i*(hh+5);item(t,x+10,yy,w-20,hh)
        if i<len(items)-1 and kind in ('flow','timeline'):
            c.setStrokeColor(accent); c.line(x+w/2,yy-hh,x+w/2,yy-hh-5)
    return top-len(items)*(hh+5)

# Cover
page+=1;c.setFillColor(ink);c.rect(0,0,W,H,fill=1,stroke=0);c.setFillColor(accent);c.rect(M, H-75,43,7,fill=1,stroke=0)
p('STUDIO 8  /  ACADEMY',M,H-89,C,12,font='Bold',color=white)
p('BUKU AJAR',M,H-172,C,24,font='Bold',color=HexColor('#F0A17A'))
p('Desain Komunikasi',M,H-218,C,35,font='Bold',color=white)
p('Visual',M,H-264,C,43,font='Bold',color=white)
p('PROGRAM PRAKTIK KERJA LAPANGAN',M,H-331,C,11,font='Bold',color=HexColor('#DAE4E3'))
p('Angkatan 2027',M,H-354,C,23,font='Bold',color=white)
p('Dari dasar komunikasi visual hingga proyek akhir, portofolio dan evaluasi mentor.',M,H-407,370,15,color=HexColor('#DAE4E3'))
# A visual motif of four teaching phases with module counts.
yy=H-520
for i,(n,t,count) in enumerate([('01','Fondasi','4 modul'),('02','Produksi','4 modul'),('03','Konten & review','5 modul'),('04','Industri','5 modul')]):
    xx=M+(i%2)*(C/2+5); yy2=yy-(i//2)*92
    box(xx,yy2,C/2-5,79,HexColor('#243943'),None,9)
    p(n,xx+12,yy2-10,37,20,font='Bold',color=HexColor('#F0A17A'));p(t,xx+56,yy2-13,C/2-67,12,font='Bold',color=white);p(count,xx+56,yy2-35,C/2-67,10,color=HexColor('#DAE4E3'))
p('18 MODUL  •  18 VISUAL  •  22 VIDEO TERKURASI',M,91,C,11,font='Bold',color=white)
p('Kurikulum 2027.1  /  Buku pendamping revisi 1.0  /  2 Januari 2027',M,70,C,8.7,color=HexColor('#DAE4E3'))
c.showPage()
# Curriculum map
y=page_start('PETA BELAJAR','Kurikulum tahunan DKV','Periode rencana: '+curr['period']+'  •  Jadwal disesuaikan mentor dan kalender sekolah.')
y=p(track['description'],M,y,C)-7
y=label('HASIL AKHIR',M,y)-3;y=p(track['portfolio']+'  |  '+track['capstone'],M,y,C,10.1)-12
for phase in dict.fromkeys(s['phase'] for s in curr['slots']):
    group=[s for s in curr['slots'] if s['phase']==phase]
    box(M,y,C,23,pale,None,5);p(phase+'  ·  '+str(len(group))+' modul',M+9,y-5,C-18,9.7,font='Bold');y-=26
    for s in group:
        m=syllabus[s['slot']]
        p(f'M{s["slot"]:02d}',M+5,y,40,9.1,font='Bold',color=accent)
        p(s['date'],M+51,y,89,9,color=muted);p(m['title'],M+147,y,C-152,9.5);y-=20
    y-=5
y-=4;y=p('Alur LMS: baca → amati video → cek konsep → praktik → kumpulkan bukti → review mentor. Buku boleh dibaca berurutan secara mandiri; penyelesaian LMS tetap melalui persetujuan mentor.',M,y,C,9.5)-8
finish(y)

# Main lessons, single page per concept chapter
for m in book['modules']:
    num=m['week']; orig=syllabus[num]; slot=slots[num]
    y=page_start(f'MODUL {num:02d}  /  {slot["phase"].upper()}',m['title'],slot['date']+' 2027 · jadwal rencana')
    y=label('TARGET KOMPETENSI',M,y)-3;y=p(orig['criteria'],M,y,C,10)-11
    # Two distinct columns: substantive explanation and visual worked example.
    gap=18; left=279; right=C-left-gap; rx=M+left+gap
    ly=y
    for s in m['sections']:
        ly=heading(s['heading'],M,ly,left,12)-5;ly=p(s['body'],M,ly,left,11,14.6)-12
    vy=y
    # Draw separate background based on measured diagram and example (diagram function consumes variable height).
    vy=diagram(m['visual'],rx,vy,right)-1
    vy=label('CONTOH PENERAPAN',rx,vy,right)-4;vy=p(m['example'],rx,vy,right,10,13.4)-8
    y=min(ly,vy)-2;rule(y);y-=12
    y=heading('Praktik studio',M,y,C,13)-4;y=p(orig['practice'],M,y,C,10.4)-6
    for i,s in enumerate(m['steps']):y=p(f'{i+1}. {s}',M+6,y,C-6,10.4,13.6)-3
    y=label('BUKTI DI LMS',M,y-3)-3;y=p(orig['evidence']+' Lengkapi bukti hasil, proses, dan QC/refleksi.',M,y,C,10.1,13.4)-9
    y=heading('Cek konsep mandiri',M,y,C,12)-4;y=p(m['check']['question'],M,y,C,10.2,font='Bold')-3;y=p('Pembahasan: '+m['check']['answer'],M,y,C,10,color=muted)-9
    y=label('VIDEO PENDAMPING  •  KLIK JUDUL UNTUK MEMBUKA YOUTUBE',M,y)-4
    for v in m['videos']:
        y=p(v['title']+'  |  '+v['channel']+' · '+v['language'],M,y,C,9.4,font='Bold',color=accent,link=v['url'])-2
        y=p('Fokus: '+v['focus'],M,y,C,9.3,color=muted)-5
    finish(y)
# Rubric (official rule in app, not score data)
y=page_start('PENILAIAN','Rubrik dan bukti kompetensi','Bobot resmi per modul · skor berasal dari review mentor, bukan dari menonton video.')
for idx,(t,weight) in enumerate([('Teknik & kualitas karya',35),('Kesesuaian brief & komunikasi visual',30),('Proses, dokumentasi & revisi',20),('Profesionalisme, SOP & etika',15)]):
    y=p(t,M,y,C,10.8,font='Bold')-4
    box(M,y,C-52,15,pale,None,4);box(M,y,(C-52)*weight/100,15,accent,None,4)
    p(str(weight)+'%',W-M-43,y+1,43,10,font='Bold');y-=31
y=heading('Kriteria kelulusan',M,y,C,15)-8
for t in ['Skor minimal 75 dari 100.', 'Teknik dan brief masing-masing minimal level 3; proses dan profesionalisme minimal level 2.', 'Seluruh persyaratan keselamatan, izin, dan privasi harus terverifikasi.', 'Mentor meninjau hasil, dokumentasi dan refleksi. Revisi disimpan sebagai versi, bukan menghapus riwayat.']:
    y=p('• '+t,M,y,C,10.5)-6
y=heading('Skala penguasaan',M,y-7,C,15)-7
for n,t in enumerate(['Tidak ada bukti','1 dari 3 indikator terlihat','2 dari 3 indikator terlihat','3 indikator tercapai dengan sedikit arahan','3 indikator tercapai mandiri dan konsisten']):
    y=p(f'Level {n}  —  {t}',M,y,C,10)-7
y=heading('Pengumpulan di LMS',M,y-6,C,15)-7
y=p('Tiga kategori bukti: hasil tugas; dokumentasi proses; QC/refleksi. Gunakan JPG, PNG atau PDF (maks. 10 MB per file dan 50 MB total). Untuk video, lampirkan screenshot dan PDF tautan privat yang dapat diakses mentor. Gunakan hanya karya yang diizinkan.',M,y,C,10.3)-10
finish(y)
# Catalog all linked sources, grouped into 2 pages
unique={v['id']:v for m in book['modules'] for v in m['videos']}
entries=list(unique.values())
for start in (0,11):
    y=page_start('DAFTAR SUMBER','Perpustakaan video',f'{start+1}–{min(start+11,len(entries))} dari {len(entries)} video terkurasi  •  ID = Indonesia; EN = Inggris.')
    for i,v in enumerate(entries[start:start+11],start+1):
        y=p(f'{i:02d}  {v["title"]}',M,y,C,10.0,font='Bold',color=accent,link=v['url'])-3
        y=p(v['channel']+'  ·  '+v['language']+'  ·  '+v['url'],M+15,y,C-15,8.6,color=muted,link=v['url'])-7
        rule(y);y-=10
    y=p('Referensi YouTube diperiksa melalui hasil pencarian pada 2 Januari 2027. Hak cipta video tetap pada masing-masing pemilik; buku tidak menyalin atau mendistribusikan videonya. Pemutaran, caption, dan ketersediaan bergantung pada penyedia. Materi asli dalam buku ini dapat dipakai tanpa video.',M,y-4,C,9.3,color=muted)-3
    finish(y)
c.save();print(f'Created {page} pages: {out}')
