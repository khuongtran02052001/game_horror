# Minh Hôn v0.7 — Bản Windows và kiểm tra cốt truyện

## Render / hiệu năng
- Auto điều chỉnh độ phân giải render, mức bóng, ngân sách nguồn sáng và độ dày mưa theo frame time; không đổi vị trí manh mối, nhân vật, camera hoặc va chạm. Chọn giới hạn 30 / 60 / 120 FPS. F2 bật chẩn đoán FPS, ms/khung, GPU WebGL, kích thước canvas, draw calls, tam giác, texture và số batch.
- Kiểm tra hình học căn nhà (mô hình đạo cụ stub ở bài test CPU): 1.095 mesh kiến trúc đủ điều kiện batch thành 136, giảm khoảng 87,6% số mesh trong nhóm này; tổng 230.004 tam giác giữ nguyên. Đây không phải số draw calls toàn cảnh hay FPS đo trên RTX.
- 118 texture bên ngoài có bản 768 px (giữ tỉ lệ, alpha và bản gốc). Tập texture tham chiếu: 59.278.318 → 13.522.451 byte, giảm 77,2%; texel giảm 43,8%. GLB nhúng và texture gốc vẫn đi kèm. Chọn Cao rồi mở lại game để nạp bản gốc; render profile thay đổi ngay.
- Pool 4/7/12 đèn cục bộ theo preset và cache shadow 768/1024/2048, cập nhật tối đa khoảng 3,3/6,25/12,5 lần/giây theo preset. Throttle phản chiếu và animation xa; ngừng render nền menu, giảm tần suất nền khi mở đạo cụ. Prop viewer chỉ render khi thay đổi; giới hạn khớp khung hình.
- Sửa chính sách ảnh GLB nhúng: cho phép blob nội bộ, vẫn cô lập renderer, không bật Node.js; thử lại bằng decoder ảnh nếu bitmap loader không nạp map. Không dùng nguồn âm thanh mới. Giữ bảy sự kiện jumpscare của v0.6.2, khác nhịp và ánh sáng. Preview độc lập không sửa save.
- Không có môi trường Windows/GPU thật ở phía người build. Việc tải chromium headless QA bị chặn. Không có số FPS đo thực tế hoặc tuyên bố ngang game thương mại.

## Chuỗi bằng chứng, không lan man (spoiler)
| Chương | Căn cứ xác định | Cách tiến tiếp |
|---|---|---|
| I Hiên nhà 23:11 | Thiệp, lời dì Tư, phiếu giao và vé đò → mã khóa | Chìa và thư Lan mở lối gian khách |
| II Gian khách 23:23 | Quy ước mâm lễ hư cấu + bản nháp chữ ký → sổ lễ | Phúc ký thay; sang phòng Mai để biết ý nguyện của cô |
| III Phòng Mai 23:36 | Nhật ký, ảnh ghi chú, thư và va li → tín hiệu | Vé 17 Chạp còn cuống; hỏi hồ sơ vì sao cô không tới bến |
| IV Hồ sơ 23:44 | Biên nhận xóa nợ, chứng tử, lời khai, thư nhà Khải → ghép vai | Mai và Khải đã chết trước lễ; giấy không kết luận nguyên nhân tử vong; Lan giấu trang thật ở sân giếng |
| V Sân giếng 23:52 | Ký hiệu Trăng/Lá/Nước → tráp | Trang 16 Chạp nói Mai từ chối; đối chiếu tại gian thờ |
| VI Gian thờ 00:00 | Bài vị, trang thật, chữ ký giả và lời Mai | Kết luận bằng chứng rồi chọn một trong ba kết thúc |

Sửa vai trò câu đố IV thành “Người định rời nhà bằng đò” để không đánh đồng Mai (người đi) với Lan (người giữ lại chứng cứ). Sửa lời dẫn chuyển cảnh không mô tả ma/đèn khi người chơi tắt scare hoặc chưa gặp sự kiện. Sau cutscene mới giải xong, nút chính trở lại phòng, để sự kiện hù có cơ hội xảy ra; người chơi vẫn có thể bỏ qua. Sửa kết thúc mắc kẹt không khẳng định phản chiếu toàn thân nhân vật FPS chưa có mô hình.

**Sáu nhân vật:** Mai, Lan, ông Phúc, Khải, dì Tư, người cháu (người chơi). **Năm model 3D** đại diện ba nhân vật có mặt trực tiếp: Mai sống / linh hồn, Lan trẻ / già, Phúc. Khải là tên/bài vị và chứng từ; dì Tư có lời ghi chú; người chơi FPS không có model toàn thân. Cả 10 đoạn phim (mở đầu, 6 chương, 3 ending), 24 vật chứng, 6 cơ chế, 6 kết luận, 3 ending nằm trong build. Phim có phụ đề, được xem lại; các nhân vật vẫn stylized, không phải mặt người thật; riêng ảnh trong phòng Mai hiện được thể hiện bằng vật chứng có nội dung ghi chú, chưa là ảnh chân thực. Không khẳng định sự kiện truyện xảy ra ngoài đời. Thời lượng chơi chưa đo.

## QA
31 test tự động: hình học/batching, ngân sách texture, FPS governor, mouse-look, va chạm, đường đi/tất cả 30 điểm tương tác, 24 vật chứng và 6 puzzle, kết luận, 3 ending, save v2 và cảnh 3D 1968. Build TypeScript/Vite, kiểm tra gói và đường dẫn tài nguyên. Cần xác nhận trực tiếp trên Windows bằng F2 ở cùng cảnh / độ phân giải / preset, và kiểm tra lại model đèn pin / hộp khóa sau khi load.
