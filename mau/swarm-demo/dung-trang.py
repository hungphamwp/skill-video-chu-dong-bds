#!/usr/bin/env python3
"""Dựng trang mô phỏng trình chỉnh sửa HPB Studio (1920x1080) từ src/kich-ban.json,
để swarm-cursors (các con trỏ AI) dựng lại trước máy quay.  python3 swarm-demo/dung-trang.py"""
import json, html
from pathlib import Path

G = Path(__file__).resolve().parent
kb = json.loads((G.parent / 'src/kich-ban.json').read_text())
DAI = kb['dai']
PX = 1500 / 45  # px mỗi giây trên timeline (vùng rãnh rộng 1500px)
THUMB = sorted((G / 'a').glob('t*.jpg'), key=lambda p: float(p.stem[1:]))

TEN = {'tieuDe': 'Tiêu đề', 'phuDe': 'Phụ đề', 'soTien': 'Số tiền', 'timKiem': 'Tìm kiếm', 'anh': 'Ảnh', 'icon': 'Icon',
       'loe': 'Loé sáng', 'logo': 'Logo', 'danhSach': 'Danh sách'}

def nhan(c):
    t = c.get('to') or c.get('chinh') or c.get('ten') or c.get('nhan') or c.get('chu') or ''
    if isinstance(t, list): t = t[0] if t else ''
    return f"{TEN.get(c['kieu'], c['kieu'])}{': ' + str(t) if t else ''}"

def xep_lan(ds):
    lan = []
    for x in sorted(ds, key=lambda x: x[0]):
        for l in lan:
            if l[-1][1] <= x[0] + 0.001:
                l.append(x); break
        else:
            lan.append([x])
    return lan

sau, truoc = [], []
for c in kb['chu']:
    la_sau = c.get('lop', 'sau' if c['kieu'] in ('tieuDe', 'logo') else 'truoc') == 'sau'
    (sau if la_sau else truoc).append((c['luc'], c['het'], nhan(c), c['kieu']))

rows = []
nen = []
for i, c in enumerate(kb['canh']):
    th = THUMB[min(len(THUMB) - 1, int(c['luc'] / DAI * len(THUMB)))].name
    nen.append((c['luc'], c['luc'] + c['dai'], f"Cảnh {i+1}", 'nen', th))
rows.append(('Cảnh nền', 'v', [nen]))
for k, l in enumerate(xep_lan(sau)): rows.append((f'Chữ sau {k+1}', 't', [l]))
for k, l in enumerate(xep_lan(truoc)): rows.append((f'Chữ trước {k+1}', 't', [l]))
rows.append(('Viền tối', 'f', [[(0, DAI, 'vien-toi.png', 'vien')]]))
rows.append(('Giọng đọc', 'a', [[(g['luc'], g['luc'] + 3.2, f"Câu {i+1:02d}", 'giong') for i, g in enumerate(kb['giong'])]]))
rows.append(('Nhạc nền', 'm', [[(0, DAI, 'music-v3.mp3', 'nhac')]]))
sfx = [(s['luc'], s['luc'] + 0.6, Path(s['file']).stem, 'sfx') for s in kb['sfx']]
for k, l in enumerate(xep_lan(sfx)): rows.append((f'Hiệu ứng âm {k+1}', 's', [l]))

def clip_html(x, loai):
    a, b, ten, kieu = x[:4]
    w = max(6, (b - a) * PX - 2)
    style = f"left:{a*PX:.1f}px;width:{w:.1f}px"
    if loai == 'v':
        return f'<div class="clip v" style="{style}"><img src="a/{x[4]}" alt=""><span>{html.escape(ten)}</span></div>'
    if loai in ('a', 'm', 's'):
        bars = ''.join(f'<i style="height:{(4 + (j*37 % 17))}px"></i>' for j in range(int(w // 5)))
        return f'<div class="clip {loai}" style="{style}"><span>{html.escape(ten)}</span><b class="wave">{bars}</b></div>'
    return f'<div class="clip {loai}" style="{style}"><span>{html.escape(ten)}</span></div>'

tl = []
for ten, loai, lans in rows:
    clips = ''.join(clip_html(x, loai) for l in lans for x in l)
    tl.append(f'<div class="row"><div class="head"><span class="ic"></span><p>{html.escape(ten)}</p><em>👁</em><em>🔒</em></div><div class="lane">{clips}</div></div>')

ruler = ''.join(f'<span style="left:{s*PX:.1f}px">00:{s:02d}</span>' for s in range(0, 46, 5))
media = ''.join(f'<figure><img src="a/{p.name}" alt=""><figcaption>{["nen","chu-00-tieuDe","chu-05-tieuDe","chu-09-icon","chu-12-tieuDe","chu-15-soTien","chu-17-tieuDe","chu-20-danhSach","chu-22-tieuDe","chu-27-tieuDe","chu-29-logo","chu-34-tieuDe"][i % 12]}</figcaption></figure>' for i, p in enumerate(THUMB))
sounds = ''.join(f'<figure class="snd"><div>{"".join("<i style=height:%dpx></i>" % (6 + (j*29 % 30)) for j in range(16))}</div><figcaption>{n}</figcaption></figure>' for n in ['whoosh', 'pop', 'ding', 'typing'])

page = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>HPB Studio</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%238A3FFC'/%3E%3Ctext x='32' y='42' font-size='26' font-family='Arial' font-weight='700' fill='white' text-anchor='middle'%3EHPB%3C/text%3E%3C/svg%3E">
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:1920px;height:1080px;overflow:hidden;background:#121216;color:#d9d9e3;font:13px/1.3 -apple-system,"Helvetica Neue",Arial,sans-serif}}
.top{{height:38px;display:flex;align-items:center;gap:22px;padding:0 18px;background:#1b1b21;border-bottom:1px solid #2a2a33}}
.top .logo{{width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,#2F55E6,#8A3FFC)}}
.top b{{font-size:14px;color:#fff}} .top .ten{{margin-left:auto;margin-right:auto;color:#a6a6b5}}
.top .xuat{{background:#8A3FFC;color:#fff;padding:6px 16px;border-radius:7px;font-weight:600}}
.main{{display:flex;height:560px;gap:8px;padding:8px}}
.panel{{background:#1b1b21;border:1px solid #2a2a33;border-radius:10px}}
.left{{width:560px;display:flex;flex-direction:column}}
.tabs{{display:flex;gap:6px;padding:10px;border-bottom:1px solid #2a2a33}}
.tabs span{{padding:6px 12px;border-radius:7px;color:#9a9aab}} .tabs span.on{{background:#2a2a36;color:#fff}}
.lib{{display:flex;flex:1;min-height:0}}
.nav{{width:120px;padding:10px;display:flex;flex-direction:column;gap:6px;color:#9a9aab}}
.nav p.on{{color:#fff;background:#262631;border-radius:6px;padding:5px 8px}} .nav p{{padding:5px 8px}}
.grid{{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:10px;align-content:start;overflow:hidden}}
.grid figure{{display:flex;flex-direction:column;gap:4px}}
.grid img{{width:100%;height:118px;object-fit:cover;border-radius:7px;border:1px solid #33333f}}
.grid figcaption{{font-size:11px;color:#a6a6b5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.snd div{{height:118px;border-radius:7px;background:#173a26;display:flex;align-items:center;justify-content:center;gap:3px}}
.snd i{{display:block;width:4px;background:#3ddc84;border-radius:2px}}
.prev{{flex:1;display:flex;flex-direction:column}}
.prev h3,.insp h3{{font-size:13px;font-weight:600;padding:10px 14px;border-bottom:1px solid #2a2a33;color:#fff}}
.stage{{flex:1;display:flex;align-items:center;justify-content:center;background:#0d0d10;margin:10px;border-radius:8px}}
.stage img{{height:440px;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.6)}}
.ctl{{display:flex;align-items:center;gap:14px;padding:8px 14px;color:#a6a6b5}}
.ctl .play{{width:30px;height:30px;border-radius:50%;background:#8A3FFC;display:flex;align-items:center;justify-content:center;color:#fff}}
.insp{{width:400px}}
.grp{{padding:12px 14px;border-bottom:1px solid #2a2a33;display:flex;flex-direction:column;gap:9px}}
.grp h4{{font-size:12px;color:#fff}}
.f{{display:flex;align-items:center;justify-content:space-between;color:#9a9aab}}
.f span{{background:#24242d;border:1px solid #33333f;border-radius:6px;padding:4px 10px;min-width:90px;text-align:right;color:#e8e8f0}}
.tlw{{margin:0 8px;height:466px;display:flex;flex-direction:column}}
.tlbar{{display:flex;gap:16px;align-items:center;padding:8px 14px;border-bottom:1px solid #2a2a33;color:#9a9aab}}
.tlbar b{{color:#fff}}
.ruler{{position:relative;height:22px;margin-left:190px;border-bottom:1px solid #2a2a33}}
.ruler span{{position:absolute;top:4px;font-size:11px;color:#777788}}
.rows{{flex:1;overflow:hidden;position:relative}}
.row{{display:flex;height:27px;border-bottom:1px solid #22222a}}
.head{{width:190px;display:flex;align-items:center;gap:8px;padding:0 10px;background:#18181d;border-right:1px solid #2a2a33}}
.head p{{flex:1;font-size:12px}} .head em{{font-style:normal;font-size:10px;opacity:.5}}
.head .ic{{width:9px;height:9px;border-radius:3px;background:#5b6bff}}
.lane{{position:relative;flex:1}}
.clip{{position:absolute;top:3px;height:21px;border-radius:5px;overflow:hidden;display:flex;align-items:center;font-size:11px;color:#fff;white-space:nowrap}}
.clip span{{position:relative;z-index:1;padding:0 6px;text-shadow:0 1px 2px rgba(0,0,0,.6)}}
.clip.v{{background:#2d4fd6;border:1px solid #5b77ff}} .clip.v img{{height:21px;width:12px;object-fit:cover}}
.clip.t{{background:#6a2fd0;border:1px solid #9c6bff}}
.clip.f{{background:#3a3a46;border:1px solid #55556a}}
.clip.a,.clip.m,.clip.s{{background:#1f7a46;border:1px solid #3ddc84}}
.clip.m{{background:#1b6a6a;border-color:#45d0d0}} .clip.s{{background:#7a5a1f;border-color:#e0b04a}}
.wave{{position:absolute;inset:0;display:flex;align-items:center;gap:1px;padding:0 3px;opacity:.45}}
.wave i{{display:block;width:4px;background:#fff;border-radius:1px}}
.head-play{{position:absolute;top:0;bottom:0;left:{190 + 2*PX:.0f}px;width:2px;background:#ff3b5c}}
</style></head><body>
<div class="top"><span class="logo"></span><b>HPB Studio</b><span>File</span><span>Edit</span><span>View</span><span class="ten">Video BĐS chữ động · 1080 × 1920 · 30 fps</span><span class="xuat">Xuất video</span></div>
<div class="main">
 <section class="panel left"><div class="tabs"><span class="on">Media</span><span>Chữ</span><span>Sticker</span><span>Chuyển cảnh</span><span>Hiệu ứng</span><span>Bộ lọc</span><span>Mẫu</span></div>
  <div class="lib"><div class="nav"><p class="on">Tất cả</p><p>Video</p><p>Âm thanh</p><p>Hình ảnh</p><p>Giọng đọc</p><p>Đã xử lý</p></div><div class="grid">{media}{sounds}</div></div></section>
 <section class="panel prev"><h3>Xem trước</h3><div class="stage"><img id="xem" src="a/xem.jpg" alt=""></div><div class="ctl"><span>00:00:02:00</span><span>/ 00:00:{int(DAI):02d}:{int((DAI%1)*30):02d}</span><span class="play">▶</span><span style="margin-left:auto">Vừa khung · Full</span></div></section>
 <section class="panel insp"><h3>Thuộc tính · Tiêu đề: TÌM MUA</h3>
  <div class="grp"><h4>Biến đổi</h4><div class="f">Tỉ lệ<span>100 %</span></div><div class="f">Vị trí X<span>540</span></div><div class="f">Vị trí Y<span>110</span></div><div class="f">Xoay<span>0°</span></div></div>
  <div class="grp"><h4>Hoà trộn</h4><div class="f">Độ mờ<span>100 %</span></div><div class="f">Chế độ<span>Bình thường</span></div></div>
  <div class="grp"><h4>Chữ</h4><div class="f">Phông<span>Anton</span></div><div class="f">Cỡ<span>205</span></div><div class="f">Màu<span>Cam chuyển</span></div><div class="f">Hiệu ứng vào<span>Rơi xuống</span></div></div>
 </section>
</div>
<section class="panel tlw"><div class="tlbar"><b>Dòng thời gian</b><span>{len(rows)} rãnh</span><span>{sum(len(l) for _,_,ls in rows for l in ls)} clip</span><span style="margin-left:auto">Phóng to −  ━━━●━━  +</span></div>
 <div class="ruler">{ruler}</div><div class="rows">{''.join(tl)}<div class="head-play"></div></div></section>
</body></html>'''
(G / 'index.html').write_text(page)
print('ok', len(rows), 'rãnh')
