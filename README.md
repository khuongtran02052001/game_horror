# Minh Hôn — Lễ cưới không người (v0.7.5)

Game kinh dị điều tra góc nhìn thứ nhất, tiếng Việt, ưu tiên Windows desktop. **Bản dev/playtest**, chưa phải bản thương mại hoàn thiện.

Đọc **[HANDOVER.md](HANDOVER.md)** trước khi chỉnh sửa. Tài liệu chứa trạng thái thật, cốt truyện, hướng mỹ thuật, lỗi từng gặp, cách build, tiêu chí QA và lộ trình.

## Bản dev v0.7.5

Sửa lỗi âm thanh, cú hù trong lúc chơi, video chuyển động có tiếng, giao diện đọc vật chứng và hiệu năng trên iGPU dựa vào phản hồi playtest thực. [Chi tiết và cách kiểm thử](docs/V075-PLAYTEST-FIXES.md).

## Bản dev v0.7.4

Tối ưu renderer tương thích: gộp kiến trúc tĩnh theo material, bỏ draw call cho hitbox vô hình, giảm phép tính animation rèm và giữ tài nguyên model dùng chung an toàn. Jumpscare xuất hiện khi người chơi khám phá, không báo trước bằng giao diện hoặc nháy đèn, và vẫn giữ tùy chọn tắt. [Chi tiết kỹ thuật và QA](docs/V074-PERFORMANCE-ENCOUNTERS.md).

## Bản dev v0.7.3
Cảnh mẫu hiên → gian khách: dấu ẩm, dây điện và ống thoát nước, ánh sáng mưa có chiều sâu, Mai dùng model skinned CC0 hiện có cho cảnh ký ức đầu (9,8 giây). Giữ renderer tương thích và không đổi save, puzzle, cốt truyện. [Chi tiết và QA](docs/V073-VERTICAL-SLICE.md).

## Chạy local
Khuyến nghị Node.js 24 LTS hoặc tối thiểu Node.js 22.12+ (đã kiểm tra với 24.24.0 / npm 11.21.3).
```bash
npm ci
npm test
npm run dev
```
Mở URL Vite bằng trình duyệt desktop hỗ trợ WebGL 2. Thử Auto + 60 FPS, nhấn F2 để xem thống kê. Click một lần vào cảnh để khóa chuột; WASD di chuyển, E tương tác, F đèn, J sổ tay, Esc tạm dừng.

```bash
npm run build
node scripts/test-desktop-protocol.cjs
node scripts/test-desktop-protocol.cjs --scare-preview
npm run preview
```
`npm test` và `npm run build` tự đóng gói model GLB từ tài nguyên nguồn. `npm run build` gồm cả trình xem jumpscare.

## Build portable Windows x64
Sau `npm run build`, tải [Electron v45.8.2 Windows x64](https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip) và giữ file nguyên bản. Python 3.11+ (không cần thư viện pip cho script này):
```bash
python scripts/package-electron-runtime.py electron-v45.8.2-win32-x64.zip Minh-Hon-v0.7.5-Windows-x64.zip
```
Script kiểm SHA256, đóng ZIP, kiểm CRC/PE x64 và đường dẫn tài nguyên. Giải nén toàn bộ ZIP rồi chạy `MinhHon.exe` trong thư mục MinhHon. Tên ứng dụng/save key giữ nguyên; không chứa thông tin đăng nhập, save cá nhân hoặc token. Đây không phải EXE đã ký phát hành.

## Nguồn tài nguyên
- `public/assets/manifest.json` và `public/ASSET-LICENSES.md`: model/texture và giấy phép.
- `public/assets-packed/`: GLB runtime tạo bằng `scripts/pack-runtime-models.mjs`.
- `public/assets-performance/`: phiên bản nhẹ tùy chọn, chưa phải đường load mặc định.
- `art/source/makehuman/`, `scripts/build-*.py`: dữ liệu nguồn CC0 và pipeline Blender.
- `docs/`, `DESIGN.md`: cốt truyện gốc, tài liệu mỹ thuật, lỗi và test, lịch sử bản phát triển.

Game có 6 chương, 24 vật chứng, 6 mini-game, 6 bước suy luận, 10 đoạn phim và 3 kết thúc. 6 nhân vật truyện, 5 model nhân vật 3D đại diện Mai, Lan và Phúc. Các số liệu FPS thật, chất lượng photoreal và xác nhận chạy native v0.7.4 trên Windows vẫn còn phải kiểm thử.
