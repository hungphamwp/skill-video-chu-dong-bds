# Video chữ động kiểu BĐS (mẫu tng.vinhomes8)

Người nói trước camera, chữ động 3 lớp nằm SAU LƯNG người, phụ đề chạy theo lời. Hồ sơ: `~/Project/02. Dự án/Video Vinhomes TikTok mẫu tng/` (đổi bằng biến `HO_SO`). Gói thành skill `video-chu-dong-bds`.

## Sửa trong HPB Studio (kéo thả)
Mở dự án `~/Project/02. Dự án/Video Vinhomes TikTok mẫu tng/studio/Video BDS chu dong FINAL` trong HPB Studio (dựng lại: `python3 -I scripts/dung-studio.py --ten "Video BDS chu dong FINAL"`).

| Rãnh | Nội dung |
|---|---|
| T1 | Cảnh nền, mỗi cảnh 1 clip (đã có phóng chậm + nhoè chuyển cảnh) |
| T2 | Tiêu đề lớn "sau người" (mỗi clip đã kèm phần người đè lên chữ) |
| T3 | Phụ đề, số tiền, thanh tìm kiếm, ảnh, icon, loé sáng |
| T4 | Giọng đọc, mỗi câu 1 clip |
| T5 | Nhạc nền |
| T6 | Hiệu ứng âm thanh (whoosh, pop, ding…) |

Số rãnh thực tế nhiều hơn vì clip chồng giờ được tách sang rãnh riêng; ngay trên các rãnh chữ có 1 rãnh **viền tối** (`vien-toi.png`) phủ cả video, tắt rãnh đó nếu không muốn.

Kéo clip để dời thời điểm, kéo mép để cắt ngắn, xoá clip không cần. Lưu ý: clip ở T2 phải nằm đúng thời điểm của cảnh nền bên dưới, nếu không phần "người đè chữ" sẽ lệch.

## Đổi nội dung chữ / làm video mới
1. Sửa `kich-ban-nguon.json`: lời từng câu (`cau[].loi`) và các lớp chữ của câu đó.
   - `tu` = cụm từ trong câu để chữ hiện ra, `den` = cụm từ để chữ tắt (`@het` = hết câu, `@cau+1` = sang câu sau).
   - Kiểu chữ: `tieuDe` (chữ nhỏ + CHỮ KHỐI + chữ viết tay), `phuDe` (chữ giữa + dòng phụ chạy theo lời), `soTien` (số đếm nhảy), `danhSach` ("Là" + danh sách), `timKiem` (thanh tìm kiếm gõ chữ), `anh` (bảng giá / mặt bằng), `icon`, `logo`, `loe` (loé sáng).
   - Màu chữ khối: `cam`, `tim`, `vang`, `vangChanh`, `trang`. Font: `anton`, `mont`, `montNghieng`, `baloo`. Kiểu vào: `roi`, `phong`, `luot`, `mo`.
2. Giọng đọc: thư mục khai ở `giong` trong kịch bản (bản chốt dùng `public/giong`, giọng nam; `public/giong-nu` là giọng nữ "Ngọc Huyền" của `doc-giong`, đã cắt lặng + tăng nhịp 1,12 lần), mỗi câu 1 file `c01.wav`, `c02.wav`… (giọng thật của Hưng hoặc `doc-giong`).
3. Cảnh quay (bản chốt 8 dùng `A` = anh râu áo trắng cận, Pexels 33344749, và `B` = cùng người toàn thân, Pexels 33344669; giọng nam ở `public/giong`). Video 1080×1920, 30 khung/giây: `public/canh/A.mp4`, `B.mp4`… và bản tách người `A-nguoi.webm` (chạy `scripts/tach-nguoi <video> <thư mục mặt nạ>`, rồi ghép như mục dưới). Cảnh cận mặt che tiêu đề thì chuyển tiêu đề sang `lop: "truoc"`.
4. Chạy (lần đầu cài môi trường nhận giọng: `python3 -m venv ~/.venvs/stt && ~/.venvs/stt/bin/pip install mlx-whisper pillow`):
```bash
~/.venvs/stt/bin/python scripts/dung-kich-ban.py      # canh chữ theo từng từ (whisper), tự đặt tiêu đề chạm đỉnh đầu
MINI_NANG_SLOT=2 mini-nang node scripts/xuat.mjs       # out/video.mp4 + out/nen.mp4 + out/lop/*.mov
python3 -I scripts/dung-studio.py                      # dựng lại dự án HPB Studio
```
Xem trước, sửa trực tiếp: `npm run studio` (Remotion Studio).

## Tách người khỏi nền (hiệu ứng chữ sau lưng)
```bash
scripts/tach-nguoi canh.mp4 mask-X          # Apple Vision, ~30 giây cho 15 giây video
ffmpeg -i canh.mp4 -framerate 30 -i mask-X/m%05d.png -filter_complex "[1]format=gray,gblur=sigma=1.2[m];[0][m]alphamerge,format=yuva420p" -an -c:v libvpx-vp9 -b:v 0 -crf 30 public/canh/X-nguoi.webm
```
Thư mục mặt nạ để ở `02-nguon/pexels/mask-X` (bộ dựng kịch bản đọc nó để đo đỉnh đầu).
