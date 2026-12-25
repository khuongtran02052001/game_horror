# v0.7.2 — Sửa lỗi đọc buffer 3D
Máy Windows của người chơi báo: compatible: THREE.GLTFLoader: Failed to load buffer "wooden_bookshelf_worn.bin".
File gốc trong đúng ZIP phát hành v0.7 tồn tại, 267.964 byte, SHA256 170758113b50132380ab46943f6eab18f2714460dead065aae37241a94abf0f9, khớp bản nguồn. Không biết file sau giải nén tại máy người chơi có còn nguyên hoặc lỗi đến từ giao thức đọc file trên máy đó; không quy lỗi cho driver.
- Chuyển 22 glTF có buffer ngoài và ảnh rời thành GLB khép kín (22 buffer và 93 ảnh nhúng, nguyên byte). 19 GLB gốc giữ nguyên. Không cần đọc file .bin bên ngoài.
- Electron đọc byte trực tiếp qua fs.readFile, kiểm tra đường dẫn thực trong game root, MIME, dung lượng, CSP; bỏ vòng gọi net.fetch(file:), không nới bảo mật.
- Asset loader đọc GLB theo đường dẫn tuyệt đối, xác thực header và độ dài, phân tích bằng GLTFLoader; giới hạn 4 tác vụ tải đồng thời ở chế độ tương thích.
- Test thực tế Node Three.GLTFLoader phân tích 41 model, 1.277.853 tam giác, 174 ảnh nhúng được truy cập, 0 yêu cầu buffer/ảnh bên ngoài (mock createImageBitmap; không render GPU). Kiểm chứng ảnh bằng giải mã Pillow và dữ liệu byte nguồn. 38 bài test tự động đạt. Test Electron mô phỏng trả byte đúng file kệ sách ở đường dẫn có khoảng trắng/Unicode.
- Cần QA GPU Windows thật; giữ v0.7.1 chế độ render tương thích, gate khung đầu và lỗi cụ thể. Không có thay đổi cốt truyện hay save.
