# Tham chiếu HẺM — hướng mỹ thuật Minh Hôn
Nguồn: video Facebook do người dùng cung cấp https://www.facebook.com/61586320147109/videos/pcb.1716898213275553/2685695065209032 (61 giây), xem ngày 25/12/2026. Đây là phân tích phần hình quan sát được, không xác nhận engine hoặc tài sản gốc; không tải video, nhạc, mã nguồn hoặc sao chép cảnh của họ.

## Điều thấy trong video
- 0:06 biển hẻm có tỉ lệ đời thường, ánh sáng tập trung vào biển và bóng tối bao quanh.
- 0:12–0:17 hẻm có nhiều lớp vật thể có công năng thật (cổng, cửa cuốn, tường tróc, dây điện, cây, xe, nền xi măng); nguồn đèn mạnh tạo vùng sáng và bóng tối, sương có chiều sâu.
- Khoảng 0:20 một nhân vật đứng xa ở cuối lối đi, tạo sự bất an trước khi hành động bất thường.
- Khoảng 0:39 nhân vật có tư thế toàn thân rơi từ trên cao, bóng đổ dưới đất tạo liên hệ với môi trường; đối lập với bật/tắt một mô hình đứng thẳng.
- 0:45 máy tiến tới cửa gỗ, kết thúc nhanh với mục tiêu và hình ảnh dễ nhớ. UI rất ít trong đoạn xem được. Không dùng trailer làm bằng chứng FPS hoặc công nghệ.

## Chuyển hóa vào Minh Hôn, không sao chép
1. Chốt một lát cắt hiên nhà → gian khách có thể chơi thực 3D: mái thấp, cột gỗ, cửa, bậc chân, dây treo và đạo cụ đúng đời sống Nam Bộ; giữ đường đi/cốt truyện và ngưỡng va chạm hiện hành.
2. Thay bề mặt "gỗ đều" bằng vật liệu PBR nhiều lớp: thớ gỗ + ẩm ở chân + bụi ở rãnh, chỗ tay nắm mòn, mảng nền không đều. Đèn dầu và ánh trăng phải có vùng tối sáng rõ, sương chỉ quanh đèn/ngoài hiên, bóng tiếp xúc vật với nền. Ưu tiên chất lượng một phòng thay vì đắp tài nguyên lên cả nhà.
3. Làm lại Mai dạng nhân vật có bộ xương đầy đủ, khuỷu/gối/cổ có chuyển động theo nhịp động tác, tiếp xúc với nền và môi trường. Animation không chỉ bật/tắt; tập trung dáng đứng xa, quay đầu có chuẩn bị, một sự kiện bất thường có nguyên nhân trong cảnh. Không cần sao chép cú rơi của HẺM.
4. Khi làm một cảnh hù, kiểm thử **8–12 giây bằng engine thật**: bình thường → tín hiệu nhỏ → biến cố → dư âm và cho người chơi tự điều khiển lại. Âm thanh/FX riêng của game, có điều chỉnh cường độ, không dùng soundtrack của video.
5. Đo frame time ở đúng cảnh/góc/preset; QA ưu tiên trên desktop thật. Không phát hành một gói mới chỉ vì static test pass; phải khởi tạo WebGL, hiện hình học thực, rê chuột/WASD, tương tác và kiểm tra save. Nếu môi trường QA bị tắt WebGL, nói rõ.

Bản 0.7.1 là sửa hồi quy, không tuyên bố mỹ thuật đã đạt chất lượng video. Tiếp theo kiểm tra một lát cắt thực 3D trước khi sửa tất cả khu vực.
