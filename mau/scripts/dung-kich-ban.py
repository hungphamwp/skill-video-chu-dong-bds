#!/usr/bin/env python3
"""Dựng src/kich-ban.json từ kich-ban-nguon.json + giọng đọc (canh chữ đúng từng từ).

  ~/.venvs/stt/bin/python scripts/dung-kich-ban.py

kich-ban-nguon.json:
  giong: thư mục trong public/ chứa c01.wav, c02.wav... (mỗi câu 1 file) — hoặc 1 file "giong_lien" + whisper tự chia
  cau[]: {loi, chu[]}  — mỗi chữ có "tu" = cụm từ trong câu để bắt đầu ("bảng giá", "có căn#2" = lần thứ 2),
         "den" = cụm từ kết thúc | "@het" (hết câu) | "@cau+N" (đầu câu sau N) | số giây
         phu[]/muc[] = [{tu, chu}] hiện theo từ.
  canh[]: {tu_cau, nguon, tu?, zoom?, tam?} — cảnh mới bắt đầu ở đầu câu tu_cau.
"""
import os
import json, re, subprocess, sys, unicodedata
from pathlib import Path

GOC = Path(__file__).resolve().parent.parent
PUB = GOC / 'public'
src = json.loads((GOC / 'kich-ban-nguon.json').read_text())
NGHI = src.get('nghi', 0.12)
BIA = src.get('dau', 0.15)

def chuan(s):
    s = unicodedata.normalize('NFC', s.lower())
    return re.sub(r"[^\wà-ỹđ ]", ' ', s).split()

def dai_file(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)]).decode())

# ---- 1. Mốc từ của từng câu (whisper, có bộ nhớ đệm) ----
cache_p = GOC / 'scripts' / '.moc-tu.json'
cache = json.loads(cache_p.read_text()) if cache_p.exists() else {}
cau_moc = []
t = BIA
for i, c in enumerate(src['cau']):
    f = PUB / src['giong'] / f'c{i+1:02d}.wav'
    key = f'{f}:{f.stat().st_mtime}'
    if key not in cache:
        import mlx_whisper  # chỉ nạp khi giọng đọc thay đổi
        r = mlx_whisper.transcribe(str(f), path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language='vi', word_timestamps=True, initial_prompt=c['loi'])
        cache[key] = [(w['word'], w['start'], w['end']) for s in r['segments'] for w in s['words']]
    words = cache[key]
    d = dai_file(f)
    cau_moc.append({'luc': t, 'dai': d, 'words': [(chuan(w)[0] if chuan(w) else '', t + a, t + b) for w, a, b in words], 'file': f'{src["giong"]}/c{i+1:02d}.wav'})
    t += d + NGHI
cache_p.write_text(json.dumps(cache, ensure_ascii=False))
TONG = t + src.get('duoi', 0.6)

def tim(ci, cum, ket=False):
    """Tìm thời điểm cụm từ trong câu ci. 'abc#2' = lần xuất hiện thứ 2."""
    lan = 1
    if '#' in cum:
        cum, lan = cum.split('#'); lan = int(lan)
    muc = chuan(cum)
    ws = cau_moc[ci]['words']
    gap = 0
    for k in range(len(ws)):
        # so khớp mềm: bỏ dấu cách lạ, chấp nhận whisper ghép/tách từ
        ok = all(k + j < len(ws) and ws[k + j][0] == m for j, m in enumerate(muc))
        if ok:
            gap += 1
            if gap == lan:
                return ws[k + len(muc) - 1][2] if ket else ws[k][1]
    # không thấy: ước lượng theo vị trí chữ trong câu
    loi = chuan(src['cau'][ci]['loi'])
    for k in range(len(loi)):
        if loi[k:k + len(muc)] == muc:
            p = (k + (len(muc) if ket else 0)) / max(1, len(loi))
            print(f'  ! câu {ci+1}: không khớp "{cum}" theo whisper, ước lượng', file=sys.stderr)
            return cau_moc[ci]['luc'] + p * cau_moc[ci]['dai']
    raise SystemExit(f'Câu {ci+1}: không có cụm "{cum}" trong lời: {src["cau"][ci]["loi"]}')

def moc_het(ci, den, luc):
    if den is None or den == '@het':
        return cau_moc[ci]['luc'] + cau_moc[ci]['dai']
    if isinstance(den, (int, float)):
        return luc + den
    if den.startswith('@cau+'):
        n = ci + int(den[5:])
        return cau_moc[n]['luc'] if n < len(cau_moc) else TONG
    return tim(ci, den)

chu, sfx = [], []
for ci, c in enumerate(src['cau']):
    for x in c.get('chu', []):
        x = dict(x)
        luc = cau_moc[ci]['luc'] + x.pop('tre', 0) if x.get('tu') in (None, '@dau') else tim(ci, x['tu'])
        luc -= x.pop('som', 0.08)
        het = moc_het(ci, x.pop('den', None), luc) + x.pop('them', 0.15)
        x.pop('tu', None)
        for k in ('phu', 'muc'):
            if isinstance(x.get(k), list):
                x[k] = [{'luc': tim(ci, p['tu']) - 0.05, 'chu': p['chu']} for p in x[k]]
        x['luc'], x['het'] = round(max(0, luc), 3), round(het, 3)
        chu.append(x)
        am = {'tieuDe': 'sfx/whoosh.mp3', 'timKiem': 'sfx/typing.mp3', 'soTien': 'sfx/ding.mp3', 'icon': 'sfx/pop.mp3', 'anh': 'sfx/swoosh-up.mp3', 'loe': 'sfx/impact.mp3', 'logo': 'sfx/riser.mp3', 'danhSach': 'sfx/pop.mp3'}.get(x['kieu'])
        if am:
            sfx.append({'file': am, 'luc': round(max(0, luc - 0.03), 3), 'vol': 0.35})

# chữ cùng chỗ (cùng kiểu, cùng lớp) không chồng nhau: cái trước tắt khi cái sau hiện
def nhom(c):
    if c['kieu'] in ('phuDe', 'soTien', 'timKiem', 'danhSach'): return ('giua', c.get('y', 0) > 1150)
    if c['kieu'] == 'tieuDe': return ('tieuDe', c.get('lop', 'sau'))
    return None
for i, c in enumerate(chu):
    g = nhom(c)
    if not g: continue
    sau = [d for d in chu[i+1:] if nhom(d) == g and d['luc'] > c['luc']]
    if sau:
        c['het'] = round(min(c['het'], min(d['luc'] for d in sau) + 0.04), 3)

# ---- cảnh ----
canh = []
ds = src['canh']
con_tro = {}
def dau_canh(s):
    if s.get('tu_chu'):
        return tim(s['tu_cau'] - 1, s['tu_chu']) - 0.1
    return cau_moc[s['tu_cau'] - 1]['luc'] - 0.1
for k, s in enumerate(ds):
    luc = 0 if k == 0 else dau_canh(s)
    het = TONG if k == len(ds) - 1 else dau_canh(ds[k + 1])
    dai = het - luc
    goc = dai_file(PUB / 'canh' / f"{s['nguon']}.mp4")
    tu = s.get('tu', con_tro.get(s['nguon'], 0))
    if tu + dai > goc - 0.1:
        tu = max(0, goc - 0.1 - dai)
    con_tro[s['nguon']] = tu + dai
    canh.append({'nguon': s['nguon'], 'tu': round(tu, 3), 'luc': round(luc, 3), 'dai': round(dai, 3), 'zoom': s.get('zoom', [1.0, 1.07]), 'tam': s.get('tam', [0.5, 0.3]), 'lat': s.get('lat', False)})
    if k > 0:
        sfx.append({'file': 'sfx/swipe.mp3', 'luc': round(luc - 0.05, 3), 'vol': 0.4})

# ---- tự đặt tiêu đề "sau người": đáy chữ chạm đỉnh đầu (đo từ mặt nạ tách người) ----
MASK = Path(os.environ.get('HO_SO', Path.home() / 'Project/02. Dự án/Video Vinhomes TikTok mẫu tng')) / '02-nguon/pexels'
from PIL import Image
def dinh_dau(nguon, giay):
    f = MASK / f'mask-{nguon}' / f'm{int(giay * 30):05d}.png'
    if not f.exists(): return None
    im = Image.open(f).convert('L'); w, h = im.size
    px = im.load()
    for y in range(0, h, 4):
        if sum(1 for x in range(0, w, 8) if px[x, y] > 128) > 2:
            return y * 1920 / h
    return None
for c in chu:
    if c['kieu'] != 'tieuDe' or c.get('lop', 'sau') != 'sau' or 'y' in c and not c.pop('yTuDong', True): continue
    if c.pop('y_co_dinh', False): continue
    t = c['luc'] + 0.4
    sh = next((k for k in canh if k['luc'] <= t < k['luc'] + k['dai']), None)
    if not sh: continue
    yd = dinh_dau(sh['nguon'], sh['tu'] + (t - sh['luc']))
    if yd is None: continue
    # chữ và người cùng nằm dưới "máy quay" nên dùng thẳng toạ độ gốc
    co = c.get('co', 170)
    c['y'] = round(max(110, min(700, yd - co * 0.72)))

out = {'dai': round(TONG, 3), 'giong': [{'file': m['file'], 'luc': round(m['luc'], 3)} for m in cau_moc],
       'nhac': src.get('nhac'), 'canh': canh, 'chu': chu, 'sfx': sfx}
(GOC / 'src' / 'kich-ban.json').write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f'Xong: {TONG:.1f}s, {len(canh)} cảnh, {len(chu)} lớp chữ')
