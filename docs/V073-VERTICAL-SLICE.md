# v0.7.3 — hiên nhà và gian khách (dev/playtest)

**Mục tiêu:** chuyển hình ảnh theo hướng game kinh dị đời thường Việt Nam như video HẺM chủ dự án gửi, nhưng giữ nguyên căn nhà, các bằng chứng, câu chuyện và tài nguyên gốc của Minh Hôn. Đây là bước đầu của vertical slice, chưa được duyệt chất lượng hình ảnh, không gọi là photoreal hay bản phát hành hoàn chỉnh.

## Thay đổi thực tế

- Cảnh hiện tại có lớp ẩm và vệt nước theo kích thước thật, ống thoát nước, dây điện cũ, hộp công tắc, đầu xà ở hiên. Các lớp vẽ dùng Canvas/Three.js trên bề mặt 3D thật, không phải ảnh phông nền gameplay. Không thêm asset bên ngoài.
- Thêm đèn chiếu xiên qua mưa, nguồn sáng có điểm đích, hai mặt phẳng thể hiện sương tán xạ mềm. Mức thấp tắt lớp sương; chỉ preset cao bật thêm shadow spot. Khôi phục roughness map cho gạch ướt.
- Cảnh hù hiên kéo dài 9,8 giây, có khoảng chờ, Mai nhìn qua vai, di chuyển bằng rig xương của model Mai sống (CC0/nguồn sẵn có), nhịp bước gắn với quãng đường, ánh sáng giảm rồi phục hồi có dư âm. Dùng bóng tiếp xúc và bóng đổ, không sao chép cú rơi ở HẺM. Những cảnh sau vẫn dùng Mai cô dâu và giữ nguyên canon. Tắt jumpscare/giảm chuyển động vẫn có hiệu lực.
- Tạm dừng không chạy mất cảnh hù; giờ diễn xuất dựa vào thời gian khung thật có giới hạn. Không thay đổi state machine, save key, sơ đồ cổng, tài nguyên GLB, đường dẫn đọc model hoặc CSP Electron.
- CI kiểm tra Ubuntu/Windows, build, kiểm thử mock giao thức Electron, tạo ZIP portable từ runtime đã xác minh SHA. Kết quả Windows CI là kiểm tra build/package và logic, không được gọi là thử bằng GPU thật.

## Nghiệm thu

1. `npm ci && npm test && npm run build`; chạy hai lệnh test giao thức trong README.
2. Mở game thật (không chọn chế độ chỉ xem UI), xác nhận Start chỉ bật sau frame WebGL đầu tiên; F2, WASD, E/F, rê chuột và các manh mối hoạt động. Test vật chứng ở hiên, mở khóa đúng, vào gian khách.
3. Mở `/scare-preview.html` hay BAT preview riêng: xem cảnh hiên (9,8s), đúng pose và bóng, không đính kèm save cá nhân. Kiểm tra không thấy Mai bật/tắt đột ngột; kiểm lại ánh sáng và bố cục ở ba preset.
4. Review clip thực từ EXE Windows ở cấu hình mục tiêu. Nếu vẫn thô, ưu tiên nâng material, rig và motion trước khi nhân rộng. Chưa đo FPS native hoặc xác nhận full 6 chương. Chưa thực hiện công đoạn rig mặt/vải/skinned wedding gown production hay âm thanh production.

Video tham chiếu chỉ dùng phân tích tỷ lệ, ánh sáng và staging; không có hình/âm thanh/mã/tài sản trích từ clip trong repo.
