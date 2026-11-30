# video-chu-dong-bds — skill Claude Code làm video "chữ động" kiểu TikTok BĐS

Video dọc người nói trước camera, tiêu đề chữ khối nằm **sau lưng người** (tách người bằng Apple Vision), phụ đề chạy theo từng chữ, số tiền nhảy, thanh tìm kiếm tự gõ… Dựng bằng [Remotion](https://www.remotion.dev) từ 1 file kịch bản JSON, canh chữ theo giọng bằng whisper, xuất cả từng lớp ProRes trong suốt để sửa kéo thả.

- Hướng dẫn cho Claude: [`SKILL.md`](SKILL.md)
- Mã mẫu: [`mau/`](mau) — chi tiết từng trường kịch bản ở [`mau/HUONG-DAN.md`](mau/HUONG-DAN.md)
- Tạo dự án mới: `bash scripts/tao-du-an.sh <thư mục mới>`

Video mẫu: https://youtube.com/shorts/_ZkkGiRyAFo

## Cài làm skill Claude Code
```bash
git clone https://github.com/hungphamwp/skill-video-chu-dong-bds ~/.claude/skills/video-chu-dong-bds
```

Yêu cầu: macOS (công cụ tách người dùng Apple Vision), Node 20+, ffmpeg, Python 3 + `mlx-whisper`.
Không kèm cảnh quay, giọng đọc, hiệu ứng âm thanh — tự chuẩn bị (Pexels, giọng của bạn, sfx miễn phí).

Font trong `mau/public/font` là Google Fonts (SIL Open Font License). Cảnh "AI tự dựng" dùng [swarm-cursors](https://github.com/DhvanilPatel/swarm-cursors) (không kèm mã, repo đó chưa có giấy phép).

Làm bởi Hưng Phạm — HPB Media.
