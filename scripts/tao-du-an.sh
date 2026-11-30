#!/bin/bash
# Tạo dự án video chữ động BĐS mới từ mẫu của skill.
# Dùng: tao-du-an.sh <thư mục code mới> [<thư mục hồ sơ>]
#   vd:  tao-du-an.sh ~/websites/video-bds-khach-a "$HOME/Project/02. Dự án/Video BĐS khách A"
set -euo pipefail
SK="$(cd "$(dirname "$0")/.." && pwd)"
DICH="${1:?Thiếu thư mục code mới}"
HS="${2:-}"
GOC="$HOME/websites/video-chu-dong-bds"   # bản gốc trên mini (có sfx, giọng mẫu, cảnh mẫu)

[ -e "$DICH" ] && { echo "Đã có $DICH, chọn tên khác"; exit 1; }
cp -R "$SK/mau" "$DICH"
mkdir -p "$DICH/public/canh" "$DICH/public/sfx" "$DICH/public/giong" "$DICH/out"

# Âm thanh hiệu ứng + nhạc nền: lấy từ bản gốc nếu máy có (không đưa lên git công khai)
if [ -d "$GOC/public/sfx" ]; then
  cp "$GOC"/public/sfx/* "$DICH/public/sfx/"
  echo "✓ Đã chép 16 file sfx/nhạc từ $GOC"
else
  echo "⚠ Máy này không có $GOC/public/sfx: tự bỏ whoosh/pop/ding/typing/keys/music-v3.mp3… vào public/sfx (tên xem src/kieu.ts)"
fi

# Công cụ tách người (Apple Vision) — build lại từ mã Swift
if command -v swiftc >/dev/null; then
  swiftc -O "$DICH/scripts/tach-nguoi.swift" -o "$DICH/scripts/tach-nguoi" 2>/dev/null && echo "✓ Đã build scripts/tach-nguoi"
fi

cd "$DICH"
git init -q && git add -A && git commit -qm "Khởi tạo từ skill video-chu-dong-bds" && echo "✓ git init"
npm install --silent && echo "✓ npm install"

if [ -n "$HS" ]; then
  mkdir -p "$HS/02-nguon/pexels" "$HS/studio" "$HS/05-ket-qua"
  echo "✓ Hồ sơ: $HS  → nhớ export HO_SO=\"$HS\" trước khi chạy scripts"
fi
echo
echo "Tiếp theo: sửa kich-ban-nguon.json, bỏ cảnh vào public/canh (A.mp4 + A-nguoi.webm…), giọng vào public/giong (c01.wav…)."
echo "Xem SKILL.md mục 'Quy trình' để chạy dựng kịch bản → xuất → HPB Studio."
