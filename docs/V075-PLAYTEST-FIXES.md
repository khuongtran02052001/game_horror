# v0.7.5 — sửa theo playtest Windows

## Phạm vi
Khương ghi nhận v0.7.4 không nghe thấy âm thanh, không thấy cú hù khi chơi, những đoạn phim giống hình tĩnh với chữ, vật chứng khó đọc, ít animation và còn lag. Ảnh F2 của bản cũ ghi nhận Intel Iris Xe / ANGLE D3D11, 1920×1009, 33,4 FPS / 29,9 ms, 1.049 draw, 1.267.593 tam giác và 231 texture tại thời điểm chụp. Ảnh đó là trên máy người chơi, không phải một phép đo trung bình.

## Các thay đổi
- Âm thanh môi trường và hiệu ứng Foley nguyên bản cục bộ; tiếng bước chân chỉ phát theo chuyển động thực, âm thanh cú hù đồng bộ lúc xuất hiện. Âm thanh bật mặc định cho save mới; save cũ giữ lựa chọn và có nút bật/nghe thử ngay ở menu. Âm lượng riêng; khi chiếu phim thì âm nền giảm để không chồng lên âm thanh trong video.
- Cú hù không cần mở thư viện spoiler hoặc tìm đúng một góc nhìn duy nhất; điều kiện kích hoạt theo thời gian chơi chủ động và bằng chứng, không tiêu hao cú hù khi bị vật cản che. Có đoạn ký ức 3D của Mai dự phòng; tôn trọng tùy chọn tắt jumpscare/giảm chuyển động. Không thay đổi đường giải đố.
- 10 đoạn phim WebM chuyển động có âm thanh hiện trường và phụ đề tiếng Việt, dùng nội dung gốc; phim mở đầu được render 3D hoàn toàn, cảnh gương/chạm trán có đoạn render 3D; các hồi ức còn lại dùng phong cách hoạt họa minh họa có chuyển động. Cảnh 3D trong engine là phương án dự phòng. Bản ít chuyển động và bản không cú hù giữ nguyên lựa chọn của người chơi.
- Vật chứng dùng mực nâu đậm trên giấy cũ, 24 nội dung giữ đúng cốt truyện, tách lời ghi khỏi nhận xét; thêm chữ lớn, nghiêng giấy; chỉnh vị trí thiệp và bình gốm trên vật đỡ; giảm render liên tục khi đang đọc.
- Renderer tương thích tiết kiệm công việc ngoài phòng nhìn thấy, shadow và ánh sáng cục bộ, texture tường/sàn nhẹ hơn, mức chi tiết vật trang trí theo khoảng cách (giữ nguyên hình gần), điều chỉnh độ phân giải tự động theo thời gian khung hình; chế độ thủ công vẫn có.
- Không đổi save key v2, tên ứng dụng hoặc sáu chương, 24 vật chứng, sáu cơ chế/suy luận và ba kết thúc.

## Kiểm thử và chạy lại
`npm ci`, `npm test`, `npm run build`; `node scripts/test-desktop-protocol.cjs` và `node scripts/test-desktop-protocol.cjs --scare-preview` kiểm tra giao thức offline. [Smoke playtest Windows](PLAYTEST.md) kiểm tra đường chạy bằng giao diện thường chứ không chỉ kiểm tra có file. Các số đo GPU phần mềm Linux không thể thay cho đo FPS trên Intel Iris Xe Windows thật.

### Số đo workload ở hiên
Cùng góc máy đứng yên và preset Low, trình duyệt Linux SwiftShader: 1.051 → 678 draw call; 1.257.468 → 472.504 tam giác. Phép đo phần mềm cloud có giật nặng và không đạt 60 FPS; các số liệu chỉ chứng minh workload giảm, không bảo đảm FPS trên Intel Iris Xe. Chi tiết: [V075-FRAME-BUDGET.md](V075-FRAME-BUDGET.md).
