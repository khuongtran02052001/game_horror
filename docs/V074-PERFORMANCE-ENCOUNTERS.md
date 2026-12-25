# v0.7.4 — hiệu năng và nhịp kinh dị (dev/playtest)

Bản này kế thừa nguyên mansion, sáu chương, vật chứng, save v2, phim, kết thúc và art direction từ v0.7.3. Mục tiêu của đợt này: giảm công việc mỗi frame và tạo những lần gặp Mai bất ngờ trong lúc khám phá, thay vì báo trước bằng nút/đèn. Không lấy model, âm thanh, mã hay đoạn phim của HẺM.

## Hiệu năng

- Renderer tương thích vẫn mặc định. Gộp các mesh kiến trúc bất động cùng material theo khu vực, giữ UV, normal, tam giác, bounding box và raycast/collision riêng; không gộp cửa, vật chứng tương tác, nhân vật hay animation. Hitbox vô hình vẫn raycast được nhưng không cần draw call.
- Tách phép tính rèm theo cột/hàng để giảm chi phí CPU, giữ vị trí/normal và giảm chuyển động như cũ. Dừng các tác vụ animation thừa khi không cần; tài nguyên ánh sáng, bóng, texture, geometry và input listener được giải phóng khi scene kết thúc.
- Cache kích thước/bounds của GLB template; giữ skeleton và vật liệu preview độc lập. Hủy load, xử lý lỗi và teardown thống nhất; không dùng asset chất lượng thấp thay mặc định, không phụ thuộc mạng ngoài.
- Kiểm thử cấu trúc: 783 mesh kiến trúc đủ điều kiện → 128 (-83,65% số mesh nhóm này), vẫn đúng 171.828 tam giác; 30 target tương tác còn có thể raycast. Đây không phải tỷ lệ draw call của toàn frame.
- Microbenchmark CPU (Node 24, Three.js, median): cập nhật một rèm 589 vertex, gồm normal, 0,2176 → 0,1531 ms (~29,6%); 120 lần đặt 2 mẫu prop, 74,7 → 61,9 ms (~17%). Không suy diễn tốc độ này thành FPS GPU hoặc thời gian tải toàn game.

- Đo khung xác minh WebGL2 thật ở góc hiên trên Linux/Chromium 158/SwiftShader, cùng viewport 480×320 CSS, GL buffer 422×281, preset Thấp: v0.7.3 **1.967** → v0.7.4 **1.389 draw call** (−578; −29,4%). Một lượt đo mỗi bản có chạy đồng thời công việc trên máy test, không suy diễn thành FPS hoặc latency cold start. Chưa có kiểm chứng GPU native Windows.

## Jumpscare

- Đợi người chơi khám phá vật chứng thực, có di chuyển/đổi hướng và góc nhìn phù hợp rồi mới chạy encounter. Không đếm thời gian khi người chơi đọc tài liệu hay tạm dừng, không quay camera cưỡng ép.
- Timing thay đổi theo phòng và lượt khám phá, có độ trễ ngẫu nhiên; mỗi phòng tối đa một sự kiện gameplay trong lượt scene. Không có nút báo trước hay hiệu ứng/cú hù tĩnh từ UI fallback. Ánh sáng không nháy strobe báo trước. Khi bật giảm chuyển động hoặc tắt jumpscare, cảnh hù được bỏ qua/cancel; vẫn có cảnh báo nội dung trước khi bắt đầu và gallery spoiler riêng.
- Giữ logic bám canon, không bắt người chơi xem jumpscare như điều kiện giải đố hay kết thúc.

## Nghiệm thu

1. `npm ci && npm test && npm run build`; hai lệnh test giao thức Electron trong README.
2. Mở ZIP portable trên GPU Windows thật. Auto + 60 FPS, F2 để đo FPS và frame time; nếu máy yếu chọn Thấp + 30 hoặc 60 FPS. So sánh cùng góc hiên và thiết lập v0.7.3, tối thiểu 30 giây mỗi lần.
3. Đi khám phá và nhặt vật chứng hợp lệ, nhìn/di chuyển tự do: encounter không được phát lúc modal mở, không cản tương tác hay puzzle. Kiểm thử tắt jumpscare, giảm chuyển động, thoát/tiếp tục/restart, chuyển chương.
4. Xem lại gallery bằng BAT khi muốn kiểm riêng; đừng xem trước nếu muốn trải nghiệm bất ngờ.
5. Bản CI/build/mock và software WebGL không xác nhận FPS, độ ổn định hay chất lượng đồ họa khi chạy GPU native Windows.
