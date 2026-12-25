# Ngân sách khung hình v0.7.5

Ảnh playtest của Khương ghi **33,4 FPS / 29,9 ms** trên **Intel Iris Xe, D3D11**, bộ đệm 1920×1009, 1.049 draw call, 1.267.593 tam giác. Đây là một thời điểm của bản cũ trên máy thật, không phải benchmark FPS trung bình.

## Thay đổi trong đường chơi 3D mặc định

* Không gửi mô hình nội thất sang GPU nếu căn phòng bị tường hoặc cửa đóng che kín. Qua cửa mở, tính góc nhìn qua từng cửa kế tiếp; giữ dư mép để đồ vật không bật/tắt đột ngột. Vẫn giữ kiến trúc, ngoại cảnh, nhân vật và mọi hitbox vật chứng.
* Chỉ các nguồn đèn hữu ích gần người chơi chiếm chỗ trong shader. Đèn qua cửa chớp của phòng bị che không còn phải vẽ shadow map ngoài tầm nhìn. Bóng khi đứng nhìn phòng tĩnh cập nhật thưa hơn; khi cửa và nhân vật chuyển động, quay về nhịp cập nhật của preset. Ảnh nền 3D đằng sau hộp thoại đứng yên, không cạnh tranh GPU với trình xem vật chứng.
* 14 loại đồ nội thất có index LOD (ít tam giác ở xa). Mặt, UV, normal, vật liệu và tọa độ từ nguồn; không giản lược actor, vật chứng cận cảnh, chữ hoặc model chính gần người chơi. Các bản sao xa/gần hoạt động độc lập. High và cận cảnh giữ mesh gốc.
* 21 GLB đạo cụ có thêm bản texture gọn tự chứa, cùng hình học và material. Những GLB này giảm từ 54.691.596 xuống 23.207.780 byte trước giải nén GPU. Đây **không** phải mức giảm RAM toàn game. High giữ GLB gốc; nếu không đọc được bản gọn, tự nạp lại bản gốc.
* Auto bắt đầu ở độ phân giải 3D vừa sức hơn trên Iris Xe; HUD/chữ vẫn ở độ phân giải màn hình. Đo theo cửa sổ thời gian ngắn, kể cả các khung trên 250 ms. Giảm tải khi hụt mục tiêu liên tục, phục hồi từ từ để tránh nhảy chất lượng. Các preset Thấp/Trung bình/Cao chọn tay không bị ghi đè.
* F2 hiển thị FPS, thời gian khung và **P95** của tối đa 90 khung gần nhất. P95 càng thấp càng tốt; 60 FPS đều cần khoảng 16,7 ms/khung. Tạm dừng không tính vào mẫu khi chơi tiếp.

## Đo lại

Dùng cùng điểm lưu, cùng góc máy, phòng, preset, kích thước cửa sổ và giới hạn FPS. So sánh FPS **và** P95 khi đi/lia qua vật chứng; không suy FPS Windows từ draw call hoặc từ kết quả SwiftShader. Kiểm thử CI: `npm ci && npm test && npm run build`. Công cụ tùy chọn `qa/measure-exploration.py` chạy UI chính với save riêng, nhấn di chuyển theo một đường cố định rồi ghi tất cả khung, kích thước bộ đệm và danh tính GPU. Không sửa tiến độ của người chơi.

### Kết quả đo ở hiên nhà (máy cloud, không phải Iris Xe)

Chạy lần lượt v0.7.4 (`c69ac2e`) và ứng viên v0.7.5 qua menu chính Chromium 158 Linux, **SwiftShader chạy trên CPU**. Cùng save kiểm thử, phòng, góc xuất phát, Thấp cố định, giới hạn 60, viewport 480×320, buffer 422×281. Sau 6 khung khởi động, đo khi đi tới, đi ngang rồi lùi. Bản cũ mất tiến trình trang sau 33 mẫu; bản mới hoàn thành 36 mẫu, không có lỗi JavaScript. So sánh phần trùng nhau (26 khoảng khung, số 7–32). Đường đi lệch tối đa 0,384 m do thời gian khung ảnh hưởng quãng đường. [Dữ liệu từng khung và giới hạn phép đo](../qa/results/v075-software-porch.json).

| Chỉ số | v0.7.4 | Ứng viên v0.7.5 |
| --- | ---: | ---: |
| Đứng yên, cùng chính xác vị trí: draw / tam giác | 1.051 / 1.257.468 | 678 / 472.504 |
| Khi di chuyển: draw trung vị | 1.047 | 640 |
| Khi di chuyển: tam giác trung vị | 1.256.512 | 419.614 |
| Thời gian gửi lệnh render trung vị | 54,60 ms | 14,05 ms |
| Khoảng khung trung vị / P95 trên máy cloud | 2.782 / 18.653 ms | 1.002 / 8.012 ms |

Cloud bị khựng rất mạnh và **không đạt 60 FPS** ở phép đo này. Số draw và tam giác cho thấy cảnh bớt nặng; thời gian đo tổng chỉ phản ánh hai lượt SwiftShader, không thể quy đổi sang FPS của Iris Xe. Hai lượt thử 640×360 trước đó chạy chồng tải đã mất tiến trình, không dùng để so tốc độ.
