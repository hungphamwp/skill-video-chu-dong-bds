---
name: video-chu-dong-bds
description: Làm video dọc "chữ động" kiểu TikTok bất động sản (mẫu @tng.vinhomes8) — người nói trước camera, tiêu đề chữ khối nằm SAU LƯNG người (tách người bằng Apple Vision), phụ đề chạy theo từng chữ, số tiền nhảy, thanh tìm kiếm tự gõ, danh sách, icon, logo, hiệu ứng âm thanh. Dựng bằng Remotion từ 1 file kịch bản JSON, canh chữ theo giọng bằng whisper, xuất bản hoàn chỉnh + nền + từng lớp ProRes trong suốt rồi dựng thành dự án HPB Studio để sửa kéo thả. Kèm cảnh "AI tự dựng video" (đàn con trỏ swarm-cursors) để quay quảng bá. Dùng khi Hưng nói "làm video chữ động", "video BĐS kiểu tng.vinhomes8", "video chữ sau lưng người", "video chữ động cho khách", hoặc cần làm lại mẫu này cho dự án/ngành khác.
---

# Video chữ động BĐS (chữ sau lưng người nói)

Làm xong lần đầu 29–30/11/2026, dự án "Video Vinhomes TikTok mẫu tng". Đó là bản chốt 8: anh râu áo trắng, giọng nam, 31 giây, 37 lớp chữ.
- YouTube: https://youtube.com/shorts/_ZkkGiRyAFo
- Video AI tự dựng: https://youtube.com/watch?v=y32ittRSXoY
- Các bản nháp trên Drive: "HPB Media - Video/10. Bản nháp - bản dựng dở/Video BĐS chữ động (mẫu tng.vinhomes8)"

## Tạo dự án mới
```bash
bash ~/.claude/skills/video-chu-dong-bds/scripts/tao-du-an.sh ~/websites/<ten-du-an> "$HOME/Project/02. Dự án/<Tên dự án>"
export HO_SO="$HOME/Project/02. Dự án/<Tên dự án>"
```
Lệnh này chép mã mẫu từ `mau/`: Remotion src, scripts, 10 font Google OFL và kịch bản mẫu. Sau đó nó chép sfx/nhạc từ bản gốc `~/websites/video-chu-dong-bds` trên mini, build `tach-nguoi` từ Swift, chạy `git init` và `npm install`.

Bộ mẫu KHÔNG kèm cảnh quay Pexels, giọng mẫu và sfx, vì repo skill để công khai. Muốn xem bản đầy đủ thì mở `~/websites/video-chu-dong-bds` trên mini (git local).

## Quy trình (đọc `mau/HUONG-DAN.md` để biết chi tiết từng trường)
1. **Tham khảo**: chụp khung video mẫu, so sánh "họ có / mình thiếu" (skill `tham-khao-truoc-khi-lam`).
2. **Kịch bản** `kich-ban-nguon.json`:
   - Mỗi câu (`cau[].loi`) đi kèm các lớp chữ của câu đó.
   - `tu`/`den` là cụm từ trong lời để chữ hiện ra/tắt. `@het` là tắt khi hết câu, `@cau+1` là tắt khi sang câu sau.
   - Kiểu chữ: `tieuDe`, `phuDe`, `soTien`, `danhSach`, `timKiem`, `anh`, `icon`, `logo`, `loe` (kiểu dữ liệu xem `src/kieu.ts`).
   - Số tiền và số lượng viết bằng chữ số.
3. **Giọng**: mỗi câu 1 file `public/<giong>/c01.wav`…
   - Nguồn: giọng thật của Hưng/khách, hoặc `doc-giong`.
   - Cắt khoảng lặng, có thể tăng nhịp khoảng 1,1 lần.
4. **Cảnh quay**: Pexels hoặc quay thật, 1080×1920, 30 khung/giây, vào `public/canh/X.mp4`.
   - Tách người: `scripts/tach-nguoi X.mp4 "$HO_SO/02-nguon/pexels/mask-X"`.
   - Ghép mặt nạ bằng ffmpeg `alphamerge` ra `public/canh/X-nguoi.webm` (VP9 có kênh trong suốt, lệnh ở HUONG-DAN).
   - Cảnh có người đứng yên, nền khác màu tóc thì tách sạch nhất.
5. **Canh chữ theo giọng**: `~/.venvs/stt/bin/python scripts/dung-kich-ban.py`.
   - Ra `src/kich-ban.json`. Mốc từng chữ của whisper được lưu ở `scripts/.moc-tu.json`.
   - Lệnh tự đặt tiêu đề sát đỉnh đầu người theo mặt nạ.
6. **Xem nhanh**: `npm run studio` (Remotion Studio). Hoặc dùng `node scripts/anh-thu.mjs` để chụp vài khung rồi soi ảnh.
7. **Xuất**: `MINI_NANG_SLOT=2 mini-nang node scripts/xuat.mjs [video|nen|lop]`.
   - `out/video.mp4`: bản hoàn chỉnh.
   - `out/nen.mp4`: nền.
   - `out/lop/chu-XX-<kieu>.mov`: từng lớp ProRes 4444 trong suốt.
8. **HPB Studio**: `python3 -I scripts/dung-studio.py --ten "<Tên>" [--xuat]` dựng dự án qua JSON-RPC (`~/Project/AI-Agent/concat-ctl`), lưu vào `$HO_SO/studio`.
   - Muốn mở trong trình chỉnh sửa: đóng dự án đang mở bằng `project.close`, rồi bấm thẻ đầu tiên ở màn hình Projects.
9. **Giao**:
   - `len-drive` file kết quả vào thư mục Drive của dự án, rồi chạy `kho-video` để cập nhật tin ghim DRIVE.
   - Đăng: skill `qt-dang-video-tiktok-youtube`, script đăng tự chèn `nhan-dien-hpb`. Video gửi khách đứng tên khách thì KHÔNG chèn chữ ký.

## Bố cục đã chốt (bản 8, cảnh 1080×1920)
- Tiêu đề sau lưng người (`lop: "sau"`, `y` tự đặt), cỡ: TÌM MUA 205, CHO BẠN/Thông Tin 165, Khiến bạn 180, QUAN TRỌNG 108, TÀI SẢN LỚN 175.
- Cảnh cận mặt (tóc che chữ) thì chuyển tiêu đề sang `lop: "truoc"`.
- Logo `lop: "truoc"`, `y` 20, `co` 0.5. Danh sách `x` 150. Ảnh bảng giá `x` 410, `y` 1115, `co` 0.42.
- Chữ có bóng đậm nhiều lớp (`bongNho` trong `src/chu.tsx`), danh sách đậm 600. Icon dạng huy hiệu tròn gradient tím.
- Cảnh đổi nhịp cận/toàn xen kẽ, có phóng chậm và nhoè khi chuyển cảnh. Nhạc nền khoảng -16 LUFS.

## Cảnh quảng bá "AI tự dựng video" (swarm-cursors)
Thư mục `mau/swarm-demo/`:
- `dung-trang.py`: sinh `index.html` (giao diện giống HPB Studio, dòng thời gian lấy từ `src/kich-ban.json`). Cần thêm ảnh `a/t*.jpg` và `a/xem.jpg` chụp từ video.
- `quay.mjs`: quay tự động bằng CDP screencast ra video 1920×1080.
- `chay-man-hinh.mjs`: mở Chrome kiosk toàn màn hình, tự chạy lặp: đứng 5 giây → con trỏ dựng → phát `a/final.mp4` 16 giây. Dùng để Hưng quay bằng điện thoại. Thoát bằng Cmd+Q.
- Cần clone `github.com/DhvanilPatel/swarm-cursors` về `~/websites/swarm-cursors` (script nạp `swarm-rebuild/swarm.js`).
- Repo swarm-cursors KHÔNG có giấy phép: chỉ dùng để quay video, ghi nguồn khi đăng, không chép mã vào sản phẩm bán.
- Bài FB đi kèm (Hưng chốt): "Trước kia làm 1 video mất cả buổi, giờ AI tự dựng trong 10 phút 😳 Anh chị đang tự edit hay thuê người làm video ạ?"

## Lỗi đã gặp — tránh lặp lại
- **Hộ vệ mini tắt render âm thầm** khi ổ còn dưới 6GB: luôn kiểm file ra mới hơn `src/kich-ban.json` (`[ out/video.mp4 -nt src/kich-ban.json ]`), không tin mã thoát 0.
- Mỗi bản render khoảng 100MB tạm, nên dọn ổ trước khi render: `len-drive --xoa` bản cũ, xoá mặt nạ không dùng.
- **ffmpeg trong vòng lặp/heredoc ăn stdin**: luôn thêm `-nostdin`.
- **zsh không tách `set -- $p`**: viết vòng lặp bằng bash.
- File encode/tách người có thể bị cắt cụt (2–4 giây): kiểm `ffprobe` thời lượng khớp nguồn, sai thì chạy lại.
- **Chụp/điều khiển cửa sổ trên mini**: KHÔNG gửi phím tắt toàn cục khi chưa chắc cửa sổ đúng đang ở trước, vì đã từng bật nhầm toàn màn hình Chrome của Hưng.
  - Ưu tiên chạy bằng Playwright với `--kiosk`.
  - Hoặc dùng CDP `Browser.setWindowBounds`.
- **Đăng YouTube video ngang** (không phải Shorts): flow có thể báo lỗi ở bước n18 dù video đã lên.
  - Kiểm lại kênh bằng YouTube API (search theo channelId, order=date).
  - Thấy video đã lên thì ghi link vào `<video>.dang.json` và lịch sử đăng, KHÔNG đăng lại.
- `hpb-tg` có thể treo: chạy với giới hạn thời gian `perl -e 'alarm 40; exec @ARGV' hpb-tg "..."` (macOS không có `timeout`).

## Quy tắc chung
- Tiếng Việt có dấu, số lượng viết bằng chữ số.
- Việc nặng (render, ffmpeg dài) chạy qua `mini-nang`, mỗi lúc chỉ 1 render.
- Mọi việc chạy nền đều phải có Monitor, xong mốc nào báo Hưng mốc đó kèm link.
- Không tạo gì trên claude.ai.
