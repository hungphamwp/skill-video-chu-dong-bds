#!/usr/bin/env python3
"""Dựng dự án HPB Studio (Concat) từ các lớp đã xuất — mỗi cảnh, mỗi lớp chữ, mỗi câu thoại là 1 clip riêng để kéo thả.

  python3 -I scripts/dung-studio.py [--ten "Tên dự án"] [--xuat]

Rãnh từ dưới lên: cảnh nền · các rãnh chữ sau người (kèm người) · các rãnh chữ trước · giọng đọc · nhạc · hiệu ứng âm thanh.
Clip chồng giờ được tách sang rãnh riêng (HPB Studio không cho chồng trên 1 rãnh).
"""
import sys, os, json, shutil
from pathlib import Path
sys.path.insert(0, str(Path.home() / "Project/AI-Agent/concat-ctl"))
import concat

GOC = Path(__file__).resolve().parent.parent
PUB = GOC / "public"
OUT = GOC / "out"
kb = json.loads((GOC / "src/kich-ban.json").read_text())
ten = sys.argv[sys.argv.index("--ten") + 1] if "--ten" in sys.argv else "Video BDS chu dong"
NOI = Path(os.environ.get("HO_SO", Path.home() / "Project/02. Dự án/Video Vinhomes TikTok mẫu tng")) / "studio"
NOI.mkdir(parents=True, exist_ok=True)
P = str(NOI / ten)

api = concat.Concat()
try:
    api.call("project.close", {"path": P, "save": False})
except Exception:
    pass
shutil.rmtree(P, ignore_errors=True)
api.call("project.create", {"location": str(NOI), "name": ten})
api.call("project.setVideo", {"path": P, "video": {"width": 1080, "height": 1920, "rateNum": 30, "rateDen": 1}})
ed = lambda c: api.call("edit.apply", {"path": P, "command": c})
doc = lambda: api.call("project.document", {"path": P})
def clip(cid): return next(c for c in doc()["timelines"][0]["clips"] if c["id"] == cid)

_m = {}
def media(path):
    path = str(path)
    if path in _m: return _m[path]
    pr = api.call("media.probe", {"path": path})
    v = pr.get("video") or {}; a = pr.get("audio")
    it = {"path": path, "name": Path(path).stem, "kind": pr["kind"], "hasAudio": bool(a),
          "width": v.get("width", 0), "height": v.get("height", 0), "duration": pr.get("duration") or 0.0}
    if v: it.update(frameRate=v["frameRate"], frameRateFraction=v["frameRateFraction"], videoCodec=v["codec"])
    if a: it["audioCodec"] = a["codec"]
    _m[path] = (ed({"op": "addMedia", "item": it})["createdId"], it["duration"])
    return _m[path]

def dat(path, track, start, tu=0.0, dai=None, **patch):
    mid, md = media(path)
    cid = ed({"op": "addClip", "mediaId": mid, "trackId": track, "start": start})["createdId"]
    if tu > 0:
        ed({"op": "trimClip", "clipId": cid, "edge": "start", "delta": tu})
        ed({"op": "moveClips", "moves": [{"clipId": cid, "start": start, "trackId": track}]})
    if dai is not None:
        have = clip(cid)["duration"]
        if abs(have - dai) > 0.01:
            ed({"op": "trimClip", "clipId": cid, "edge": "end", "delta": dai - have})
    if patch:
        ed({"op": "updateClip", "clipId": cid, "patch": patch})
    return cid

def xep_lan(ds):
    """ds = [(luc, het, ...)] → danh sách làn, mỗi làn không chồng giờ"""
    lan = []
    for x in sorted(ds, key=lambda x: x[0]):
        for l in lan:
            if l[-1][1] <= x[0] + 0.001:
                l.append(x); break
        else:
            lan.append([x])
    return lan

sau, truoc = [], []
for i, c in enumerate(kb["chu"]):
    f = OUT / "lop" / f"chu-{i:02d}-{c['kieu']}.mov"
    if not f.exists():
        print("thiếu", f.name); continue
    la_sau = c.get("lop", "sau" if c["kieu"] in ("tieuDe", "logo") else "truoc") == "sau"
    (sau if la_sau else truoc).append((c["luc"], c["het"], f))
sfx = [(s["luc"], s["luc"] + float(media(PUB / s["file"])[1]), s) for s in kb["sfx"]]
L_sau, L_truoc, L_sfx = xep_lan(sau), xep_lan(truoc), xep_lan(sfx)
can = 1 + len(L_sau) + len(L_truoc) + 1 + 2 + len(L_sfx)
while len(doc()["timelines"][0]["tracks"]) < can:
    ed({"op": "addTrack"})
T = [t["id"] for t in doc()["timelines"][0]["tracks"]]
k = 1
# rãnh 1: cảnh nền — cắt nen.mp4 theo từng cảnh để kéo thả / đổi riêng
for c in kb["canh"]:
    dat(OUT / "nen.mp4", T[0], c["luc"], tu=c["luc"], dai=c["dai"], volume=0.0)
for l in L_sau:
    for luc, het, f in l: dat(f, T[k], luc)
    k += 1
for l in L_truoc:
    for luc, het, f in l: dat(f, T[k], luc)
    k += 1
# lớp màu: viền tối phủ cả video (tắt rãnh này nếu không muốn)
dat(PUB / "vien-toi.png", T[k], 0.0, dai=kb["dai"])
k += 1
for g in kb["giong"]:
    dat(PUB / g["file"], T[k], g["luc"])
k += 1
if kb.get("nhac"):
    dat(PUB / kb["nhac"]["file"], T[k], 0.0, dai=kb["dai"], volume=kb["nhac"]["vol"], fadeIn=0.5, fadeOut=1.5)
k += 1
for l in L_sfx:
    for luc, het, s in l: dat(PUB / s["file"], T[k], luc, volume=s.get("vol", 0.5))
    k += 1
print(f"rãnh: nền 1, chữ sau {len(L_sau)}, chữ trước {len(L_truoc)}, giọng 1, nhạc 1, sfx {len(L_sfx)}")

# kiểm: mọi clip đúng giờ
lech = [(c["name"], c["start"]) for c in doc()["timelines"][0]["clips"]]
api.call("project.save", {"path": P})
print("Dự án HPB Studio:", P)
if "--xuat" in sys.argv:
    out = OUT / "tu-studio.mp4"
    j = api.call("export.run", {"path": P, "output": str(out)})["job"]
    print(api.wait_export(j).get("method"), out)
