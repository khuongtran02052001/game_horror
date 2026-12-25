# HANDOVER — MINH HÔN: LỄ CƯỚI KHÔNG NGƯỜI

**Bản bàn giao:** v0.7.2 dev/playtest · 25/12/2026  
**Mục đích:** chuyển toàn bộ dự án cho developer/game artist khác tiếp quản và cải thiện, không phải xây lại một demo khác.  
**Mã nguồn nền:** Git commit `d209a5923b0bc0320f6b66e78400067bbb1ffc8f` (main). ZIP bàn giao chứa cây nguồn tại commit này, model runtime tạo sẵn, bản README cập nhật, tài liệu bàn giao và script đóng gói Electron độc lập bổ sung. ZIP không chứa credential, tiến độ chơi của người dùng, `node_modules`, thư mục `.git`, hay runtime Electron nặng.

> **Trạng thái quan trọng:** v0.7.2 đã build và qua 38 test tự động; các model đã được phân tích bằng Three.GLTFLoader. Người chơi từng chạy được bản v0.6 trên Windows, nhưng v0.7 phát sinh lỗi vào ảnh UI tĩnh. v0.7.1 đã làm rõ lỗi tải buffer của kệ sách; v0.7.2 đã sửa đường tải asset, chưa có phản hồi xác nhận Windows sau bản sửa. Không mô tả v0.7.2 là bản game final đã QA trên GPU thật.

---

## 1. Mục tiêu sản phẩm và nguyên tắc không được mất

- Kinh dị tâm lý, điều tra, góc nhìn thứ nhất (FPS), tiếng Việt; ưu tiên desktop Windows, chuột nhìn trực tiếp (không cần giữ nút), WASD đi, E tương tác.
- Cốt truyện minh hôn **hư cấu nguyên bản**, bối cảnh nhà cổ ven sông miền Tây Việt Nam. Nội dung tập trung vào quyền tự quyết, chứng cứ bị che giấu và hệ quả của một chữ ký giả, không phải mô phỏng nghi lễ có thật.
- Gameplay phải là khám phá 3D và vật chứng có ý nghĩa; mini-game trả lời câu hỏi cốt truyện, không kéo dài bằng nhiệm vụ vô nghĩa.
- Cutscene dùng cảnh 3D, nhân vật, phụ đề và vật chứng trực quan, được mở sau khi giải câu đố; có bỏ qua/xem lại. Nhiều kết thúc thật sự phản ánh lựa chọn.
- Hình ảnh hướng tới chất lượng game kinh dị Việt thực tế: tỉ lệ và vật liệu thuyết phục, nguồn sáng có chủ đích, không gian nhập vai, animation nhân vật mượt. Không chấp nhận phong cách khối hộp kiểu Minecraft hoặc ma chỉ bật/tắt.
- Jumpscare có chuẩn bị, biến cố, dư âm; có tùy chọn tắt jumpscare/giảm chuyển động và cảnh báo trước khi chơi. Không sao chép tài sản, mã nguồn, nhạc hoặc cảnh độc quyền của trò chơi tham khảo.
- Ưu tiên **3D thật hoạt động và FPS ổn định** hơn số lượng hiệu ứng. Không tự chuyển sang ảnh nền tĩnh rồi vẫn cho người chơi tưởng đó là gameplay.

## 2. Deliverables và cấu trúc dự án

| Thư mục / file | Vai trò |
|---|---|
| `src/main.ts`, `src/style.css`, `index.html` | Entry, menu, HUD, cảnh báo, sổ tay, puzzle, gợi ý, cutscene UI, end menu, cài đặt, chẩn đoán |
| `src/story.ts` | Canon kịch bản, sáu chương, vật chứng, đáp án, prompt và ending |
| `src/state.ts` | State machine tiến độ, mở khóa, localStorage key `minh-hon-save-v2`, cấu hình |
| `src/films.ts` | Shot list, camera, nhân vật, thời lượng, phụ đề, vật chứng; 10 phim |
| `src/house.ts`, `src/fpv.ts`, `src/motion.ts` | Floor plan, collision, cổng khóa/mở, hướng di chuyển, camera và motion |
| `src/scene-compatible.ts` | Renderer mặc định v0.7.2, nền v0.6.2 đã phục hồi; hình học, vật liệu, camera, mưa, cửa, đạo cụ, phim |
| `src/scene.ts`, `src/render-budget.ts` | Renderer thử nghiệm tối ưu sâu, batching, light pool, Auto governor. **Không phải đường mặc định** do hồi quy v0.7 |
| `src/renderer-boot.ts` | Boot có kết quả rõ ràng, optimized nếu được chọn thử rồi fallback compatible; khóa Start nếu không render được |
| `src/assets-compatible.ts`, `src/assets.ts`, `src/packed-loader.ts` | Load model/texture, đóng gói GLB, kiểm header và từng đường dẫn; compatible mặc định |
| `src/actor.ts`, `src/history-actors.ts`, `src/history-stage.ts` | Mai linh hồn, rig/pose của cast 1968, bến đò lịch sử và phiên bản bỏ hoang |
| `src/scare-direction.ts`, `src/scare-preview.ts`, `scare-preview.html` | Sáu sự kiện hù trong phòng + một shot cận cảnh; trình xem độc lập, không ghi save |
| `src/prop-viewer*.ts`, `src/evidence-art.ts` | Xem close-up model và điều khiển phần chuyển động của puzzle, trình bày giấy tờ |
| `src/audio.ts` | Âm thanh nền/sting hiện tại; bản âm thanh sản xuất vẫn chưa hoàn thiện |
| `desktop/main.cjs`, `desktop/package.json`, `desktop/*.bat` | Wrapper Electron offline, giao thức nội bộ, bảo mật, launcher preview/diagnostics |
| `public/assets/`, `public/assets/manifest.json` | Model và vật liệu nguồn, CC0 hoặc nguyên bản, tất cả tài nguyên đang dùng |
| `public/assets-packed/` | Tạo sẵn GLB runtime, build tự tái sinh từ model nguồn |
| `public/assets-performance/` | Bản texture 768px của 118 texture bên ngoài, tùy chọn thử nghiệm |
| `art/source/makehuman/`, `scripts/build-*.py` | Nguồn model CC0 và pipeline Blender tạo hình nhân vật/đạo cụ/vật liệu |
| `tests/`, `scripts/test-desktop-protocol.cjs` | Test logic, hình học, vật liệu, GLB, renderer boot, giao thức desktop |
| `DESIGN.md`, `docs/` | Bản thiết kế, hồ sơ cốt truyện, tham chiếu và kiểm thử; mục lịch sử không phải trạng thái mới nhất |

**Stack:** TypeScript 5.9, Three.js 0.180, Vite 7.2, Fontsource, Web Audio, Electron 45.8.2 x64. Không cần backend/API/database, không cần mạng để chạy bản desktop. Chưa triển khai multiplayer/cloud save, mobile, Steam release hoặc gamepad hoàn chỉnh.

## 3. Setup và chạy dev từ nguồn bàn giao

Đã kiểm tra bằng Node.js **24.24.0**, npm **11.21.3**. Khuyến nghị Node 24 LTS hoặc Node 22.12+; Python 3.11+ để đóng ZIP; Blender và Pillow chỉ cần khi sửa/tái xuất model/texture.

Giải nén ZIP và chạy trong thư mục chứa `package.json`:

```bash
npm ci
npm test
npm run dev
```

Mở đúng URL Vite trong Chrome/Edge có WebGL 2 và hardware acceleration. `npm test` có pretest gọi script pack asset; ZIP bàn giao cũng có bộ GLB runtime tạo sẵn. Không cần tài khoản Stitch hoặc tải lại asset để chạy.

```bash
npm run build
node scripts/test-desktop-protocol.cjs
node scripts/test-desktop-protocol.cjs --scare-preview
npm run preview
```

- Build sinh `dist/index.html`, JS/CSS/fonts, toàn bộ local assets và `dist/scare-preview.html`.
- Đường mặc định là compatible; URL `/?renderer=optimized` hoặc flag Electron `--fast-renderer` chỉ dành cho kiểm thử tối ưu sâu, không mặc định phát hành.
- Nếu WebGL không khả dụng, Start bị vô hiệu hóa; nút “Xem lỗi kỹ thuật” cho biết lỗi. Chỉ chọn “Chỉ xem giao diện tĩnh” khi cố tình QA UI.
- Để test thật, cần đi vào cảnh 3D, rê chuột, di chuyển, tương tác; màn menu và ảnh concept không phải bằng chứng game 3D chạy.

### 3.1 Build Windows portable độc lập

1. Sau `npm run build`, tải runtime nguyên bản từ bản phát hành chính thức:
   [electron-v45.8.2-win32-x64.zip](https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip).
2. SHA256 kỳ vọng của runtime:
   `995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3`.
3. Từ thư mục dự án, chạy script bổ sung trong gói bàn giao:
   
   ```bash
   python scripts/package-electron-runtime.py electron-v45.8.2-win32-x64.zip Minh-Hon-v0.7.2-Windows-x64.zip
   ```

   Script kiểm SHA runtime, giữ thư viện và giấy phép Electron, đổi tên EXE thành `MinhHon.exe`, chép dist vào `resources/app/game`, chép wrapper/package metadata, BAT preview/diagnostic và tài liệu, xác minh CRC, PE x64, manifest model. Không cần ZIP game cũ.

4. Giải nén **toàn bộ** ZIP sang thư mục mới; vào `MinhHon/MinhHon.exe`. Là bản portable offline, không cần cài Node.js để chơi. Không chỉ gửi riêng EXE vì nó cần DLL, locales, PAK và resources.
5. `XEM-JUMPSCARE.bat` mở gallery xem riêng 7 sự kiện; đóng game trước khi chạy. `XEM-LOI-3D.bat` mở DevTools; F12 hoặc “Xem lỗi kỹ thuật” khi gặp lỗi.
6. Tên package `minh-hon`; productName `Minh Hon - Le Cuoi Khong Nguoi`; scheme `minhhon://game`; giữ nhất quán để không vô tình mất save. Đừng xóa thư mục AppData của người chơi để sửa lỗi. Bản này chưa ký số.

**Lưu ý:** Có script `scripts/package-windows.py` cũ để repack từ một ZIP Windows game đã xác minh, nhưng dùng script fresh bên trên để tiếp quản mà không phụ thuộc gói phiên bản trước. Nếu chuyển sang quy trình Electron Forge/electron-builder, vẫn phải giữ cấu trúc asset, scheme, save identity và bảo mật; test sạch trước khi đổi.

## 4. Canon cốt truyện (có SPOILER)

### 4.1 Tóm tắt
Người cháu của ngoại Lan sau đám tang nhận được thư nhờ trở về căn nhà họ Trần vào đêm giỗ Mai. Tại đây, các dấu vết cho thấy Mai và Khải đều đã qua đời trước lễ minh hôn tưởng tượng năm 1968. Mai có ý định rời nhà đi làm thợ may, được Lan giúp. Ông Phúc giả chữ ký của cô để đổi lấy xóa nợ cho nhà Trần. Lan cất trang sổ thật ghi lời từ chối. Người chơi tập hợp chứng cứ và quyết định ở gian thờ lúc nửa đêm. Không đủ bằng chứng xác định nguyên nhân chính xác cái chết của Mai; không tự thêm hung thủ.

### 4.2 Nhân vật (6 nhân vật riêng, 5 model 3D)
| Nhân vật | Vai trò | Hiện diện trong bản hiện tại |
|---|---|---|
| Mai | Nữ chính; muốn được tự quyết, không đồng ý lễ; không phải ác nhân | Model Mai sống và Mai linh hồn |
| Lan | Em gái Mai năm 1968; ngoại của người chơi hiện tại, giữ chứng cứ | Model Lan trẻ và Lan già |
| Ông Phúc | Quản gia giả chữ ký để xóa nợ, không có căn cứ khẳng định gây ra cái chết | Model Phúc |
| Khải | Người nhà bên kia, đã mất ba tháng trước lễ | Tên, hồ sơ và bài vị; chưa có model nhân vật toàn thân |
| Dì Tư | Nhân vật phụ để lại ghi chú mã tủ | Qua giấy tờ; chưa có model |
| Người cháu | Nhân vật chơi, tìm sự thật thay bà ngoại | Camera góc nhìn thứ nhất, không có model toàn thân |

Bốn model lịch sử có skeleton 16 joint; Mai linh hồn có rig khớp theo nhóm mesh, chưa đạt chất lượng skinned character production. Không đếm Mai/Lan mỗi phiên bản thành hai người khác nhau. Nếu bổ sung model Khải hoặc Dì Tư, chỉ làm trong cảnh hồi tưởng có bằng chứng và chức năng kể chuyện; tránh phát minh tình tiết phá canon.

### 4.3 Sáu chương, chuỗi truy tìm và mini-game
| Mốc | Khu vực | Puzzle / căn cứ | Kết quả dẫn tiếp |
|---|---|---|---|
| 23:11 | Hiên nhà | Mã tủ 7–2–9 dựa trên số nhà/đò/giờ | Chìa và thư Lan, qua gian khách |
| 23:23 | Gian khách | Xếp trà–nến–gương–chuông theo sổ hư cấu | Bản nháp và lời Phúc chứng minh ký thay, tới phòng Mai |
| 23:36 | Phòng Mai | Tín hiệu 1–0–1–1–0 từ nhật ký, ảnh, thư, va li | Vé đò chưa dùng ngày 17 Chạp, Mai định rời nhà |
| 23:44 | Phòng hồ sơ | Ghép Phúc–Lan–Mai với vai trò | Ngày mất 17, lễ 18; hai người đã chết, chữ ký giả vì nợ |
| 23:52 | Sân giếng | Trăng–Lá–Nước mở tráp | Trang sổ thật ngày 16: Mai từ chối phối hôn |
| 00:00 | Gian thờ | Đối chiếu trang thật, chữ ký giả, bài vị và lời Mai | Thừa nhận điều hồ sơ chứng minh; không tự suy đoán nguyên nhân chết |

Mỗi chương có bốn vật chứng, một cơ chế giải mã, một bước suy luận. Điều kiện mở khóa bằng `state.ts`; phải xem đủ manh mối, không chỉ đoán đáp án. Hints ba cấp. Layout một căn nhà liên thông với sáu vùng và lối bên; collision/cổng kiểm tra bằng `house.ts`. Các cutscene liên kết đúng chương: mở đầu, sáu đoạn sau mỗi chương, ba epilogue. Thời lượng mục tiêu 60–90 phút **chưa đo bằng playtest**; không kéo dài bằng cách cho đi vòng hoặc đọc đoạn văn vô cớ.

### 4.4 Kết thúc
1. **Bình minh không thiệp cưới** — trả lời Mai bằng trang thật, công khai sự thật, không ký thay.
2. **Tấm thiệp gửi lại** — mang hồ sơ đi nhưng không đối chất; thiệp mới xuất hiện, tên người chứng là người chơi.
3. **Người ngồi ghế trống** — ký vào sổ giả, sự bất công lặp lại, đêm quay về 23:11.

Đọc `docs/COT-TRUYEN.md` để có toàn bộ lời dẫn, nhân vật, nguồn cảm hứng lịch sử và shot list. Trong trường hợp tài liệu lịch sử có chi tiết khác source, **source v0.7.2 `story.ts` / `films.ts` là canon triển khai**. Cảm hứng từ nghiên cứu minh hôn Trung Quốc/Đài Loan không chứng minh tập tục trong game là có thật tại Nam Bộ.

## 5. Visual / animation: benchmark người dùng mong muốn

- Thiết kế Stitch là định hướng mỹ thuật và UX, không phải một GLB/cảnh 3D có thể export trực tiếp; tham khảo `DESIGN.md`, `docs/STITCH-DESIGN-BRIEF.md`.
- Video tham chiếu gần nhất do chủ dự án đưa: **HẺM**, [video Facebook](https://www.facebook.com/61586320147109/videos/pcb.1716898213275553/2685695065209032). Quan sát trực tiếp phần hình: biển hẻm 0:06; hẻm tường tróc, cửa cuốn/cổng/dây điện/đèn xuyên sương khoảng 0:12–0:17; bóng người ở xa; sự kiện nhân vật rơi có chuyển động toàn thân và bóng đổ khoảng 0:39; máy tiến tới cửa ở 0:45. Không xác nhận họ dùng engine gì, cũng không coi clip trailer là FPS thật.
- Học cách bố trí vật thể theo đời sống, tỉ lệ kiến trúc, vật liệu nhiều tầng mòn/ẩm/bẩn, ánh sáng định hướng và có vùng tối, fog có chiều sâu, bóng tiếp xúc, nhân vật có trọng lượng và staging trước khi hù.
- Không sao chép nguyên hẻm hoặc cú rơi. Minh Hôn cần ngôn ngữ riêng: hiên mưa, gỗ cũ, đèn dầu, rèm vải, vật chứng và linh hồn Mai liên quan cốt truyện.
- Trong v0.6.2 có 6 sự kiện gameplay khác nhau (bóng lướt qua cửa, quay đầu sau rèm, cận mặt, mất điện/tờ hồ sơ HỦY, bóng bên giếng, ghế lễ tự chuyển động) và 1 shot hù cutscene, đã được thay đổi nhịp và contact shadow. Người chơi nhận xét bản preview đầu “giả trân / chưa wow”. Giải pháp tiếp theo phải cải thiện **rig, model, chuyển động, lighting và môi trường thật**, không chỉ tăng cường độ rung/rush.
- Ưu tiên làm **một vertical slice hiên nhà → gian khách** chất lượng cao, khoảng 1–3 phút chơi + 1 cinematic scare dài 8–12 giây để nghiệm thu trực tiếp; sau khi art direction đạt mới nhân rộng sang các phòng khác. Không cần xây lại cốt truyện.
- Nút tương tác theo vật chứng, sổ tay, HUD tối giản. Camera FPS tự do, menu không che màn quá mức, giữ chức năng gợi ý và tùy chọn giảm motion.

Đọc thêm `docs/HUONG-MY-THUAT-HEM.md`. Các mô hình hiện tại dùng nguồn CC0/geometry nguyên bản, nhưng mặt người và chất liệu còn stylized; không phải photogrammetry/AAA. Bằng chứng “Ảnh hai chị em” hiện biểu diễn qua vật chứng ghi chú, chưa có ảnh chân thực. Âm thanh hiện còn cơ bản, chưa có thiết kế sound layer production.

## 6. Asset pipeline và quy tắc bản quyền

- `public/assets/manifest.json`: 55 records (41 model và 14 bộ texture). Một số tài nguyên có sẵn nhưng loại khỏi load runtime nếu không dùng. Model từng chia 22 glTF ngoài + 19 GLB.
- `scripts/pack-runtime-models.mjs`: đọc glTF, nhúng buffer và ảnh vào GLB **nguyên byte** và kiểm SHA từng phần. `assets-packed/manifest.json` có cùng ID; 22 model mới GLB đóng gói, 19 GLB gốc giữ nguyên. Không phụ thuộc file `.bin` rời khi game tải model.
- `scripts/prepare-performance-textures.py`: 118 external texture tối đa 768 px, alpha được bảo toàn, bản gốc giữ nguyên. Chỉ dùng theo đường renderer thử nghiệm nếu đã xác nhận; không hiểu nhầm rằng compatible đang tải bản texture nhẹ.
- `art/source/makehuman/` chứa dữ liệu CC0 MakeHuman core base + morph targets, giấy phép. Các script Blender tạo Mai, Lan, Phúc, thuyền, bài vị, bút, chìa, hộp khóa, đèn pin, vải, và nhiều đạo cụ. Có file GLB xuất sẵn: khi chỉnh rig/geometry cần export đúng tên node/bone/material và chạy tests.
- Poly Haven CC0 và OFL fonts: xem `public/ASSET-LICENSES.md`, `public/assets/manifest.json`, `public/licenses/`. Không có mã nguồn hoặc asset trích từ game thương mại. Cần audit giấy phép tài nguyên mới trước khi phát hành.
- Không nhúng nhạc/âm thanh lấy từ trailer tham chiếu. Nếu cải thiện sound design, dùng SFX/score nguyên bản có quyền sử dụng và làm audio mixing theo cường độ người chơi chọn.

## 7. Lỗi đã gặp và quyết định kỹ thuật

| Mốc | Triệu chứng thật | Cách xử lý / trạng thái |
|---|---|---|
| v0.6 | Windows chơi được đến gian khách; một số model trắng (đèn pin, hộp khóa) | Giả thuyết CSP chặn fetch(blob) của GLTFLoader; v0.6.1 thêm `blob:` vào connect-src nội bộ nhưng giữ sandbox, khóa external. Chưa có xác nhận trực tiếp texture sửa xong. |
| v0.6.2 | Jumpscare thiếu uy lực, animation giả | Sửa staging, bóng tiếp xúc, chuyển động đầu/thân và ghế; vẫn dùng model Mai cũ. Gallery preview độc lập. |
| v0.7 | User thấy ảnh nền tĩnh, không có di chuyển 3D | Khởi tạo renderer/load asset lỗi nhưng UI fallback trước đó vẫn bật Start. Batching, pool đèn, shadow, texture remap chưa chốt ổn định trên máy thật. |
| v0.7.1 | User gửi lỗi từ diagnostic: `compatible: THREE.GLTFLoader: Failed to load buffer "wooden_bookshelf_worn.bin".` | Rõ là tiến trình đã tới loader asset, không đủ căn cứ đổ lỗi GPU. Khôi phục scene tương thích, bắt verify first frame và hiển thị lỗi cụ thể. |
| v0.7.2 | Sửa dứt điểm phụ thuộc buffer rời; chờ người chơi xác nhận | 22 model tự chứa GLB; direct FS bytes trong Electron, explicit fetch/GLB header+length, parseAsync, four-worker asset queue. 41 model phân tích được; **native Windows chưa xác nhận**. |

File `wooden_bookshelf_worn.bin` gốc trong đúng gói Windows v0.7 có 267.964 bytes, SHA256 `170758113b50132380ab46943f6eab18f2714460dead065aae37241a94abf0f9`, khớp nguồn. Lỗi xảy ra ở đường đọc file/buffer trên máy người chơi; chưa biết giải nén sau đó thiếu file hay giao thức đọc cũ gây lỗi. Không được tuyên bố đã biết nguyên nhân Windows chi tiết hoặc đã sửa hoàn toàn nếu chưa boot thật.

### 7.1 Quy tắc renderer, texture và bảo mật

- `renderer-boot.ts` nhận thành công chỉ sau `verifyFrame()`, draw calls > 0 và WebGL context không lost. Thất bại thì khóa Start, chẩn đoán rõ, không tự bật UI fallback.
- Compatible mặc định giữ vật liệu gốc, geometry/pivots và chương trình tải model đóng gói, giới hạn FPS và adaptive resolution thận trọng. Optimized là nhánh thử nghiệm. Nếu lỗi, quay compatible; không bật tất cả optimization đồng thời mà chưa đo.
- Desktop custom protocol chỉ phục vụ file bên trong game root canonical, MIME đúng, đọc trực tiếp binary, `Cache-Control:no-store`, không cấp quyền file toàn máy. Context isolation, sandbox, webSecurity bật, nodeIntegration tắt; blob nội bộ cho ảnh GLB. Không "fix" bằng disable-web-security, bỏ CSP hoặc cấp Node.js cho renderer.
- `package.json` desktop version 0.7.2; F12 hoặc nút chẩn đoán, console `MH3D`; log cục bộ cũng có tên `minh-hon-render.log` trong userData. Khi debug, thu đúng lỗi + version/Windows/GPU/F2; đừng đoán.

## 8. Performance: điều gì đã đo và điều gì chưa

- v0.7 thử nghiệm gộp mesh kiến trúc có cờ tĩnh **1.095 → 136**, giữ **230.004 tam giác**. Đây là số nhóm geometry cụ thể, không phải FPS hoặc tổng draw calls. Không bật gộp mesh cho cửa/pivot/đạo cụ chuyển động một cách mù quáng.
- Tập 118 texture bên ngoài 59.278.318 byte → 13.522.451 byte (-77.2%), giảm texel ~43.8%; đó là tài nguyên thay thế thử nghiệm. Đường compatible v0.7.2 dùng texture gốc trong GLB, không tự nhận mức giảm này trên runtime hiện tại.
- Có Auto adaptive canvas; lựa chọn 30/60/120 FPS; nhấn F2 để xem FPS, frame time, GPU renderer, độ phân giải, draw calls, triangles, textures. Các cài đặt chỉ là giới hạn/mục tiêu, không đảm bảo FPS.
- Các điểm cần đo: shadow passes, CPU scene traversal, GPU fillrate, lighting, planar reflection, renderer phụ của prop viewer, decode/startup, VRAM. Tách cold-start và steady-state. Ưu tiên ổn định 60 FPS ở 1080p trên phần cứng mục tiêu nếu đo đạt, có preset thấp 30 FPS. Nếu một máy có nhiều GPU, nhìn F2 renderer name để xác minh đúng GPU trước.
- Thử tối ưu từng thay đổi trong 1 room; lưu baseline ở cùng scene, vị trí/FOV/resolution, preset. Báo median/1% low frame time, không đưa số giả từ CPU test. GPU actual chưa được đo.

## 9. Kết quả test trong bản nguồn và giới hạn QA

- 38 bài test tự động, tất cả đạt; build TypeScript/Vite đạt.
- Bài geometry/layout đi qua các cổng có điều kiện, 30 target (24 vật chứng + 6 cơ chế), puzzle gating, collision, save v2, 3 endings, 10 phim, tương thích/optimized renderer boot.
- Bài Three.GLTFLoader phân tích actual mesh 41 model và tổng 1.277.853 tam giác, truy cập 174 ảnh nhúng, không có yêu cầu tài nguyên ngoài GLB. Bitmap decoder được stub trong Node; ảnh thực được giải mã độc lập bằng Pillow và so khớp bytes gốc. Test này xác nhận cấu trúc geometry và liệu có phụ thuộc buffer rời, **không phải render GPU**.
- Test mock Electron đọc đúng byte của model kệ sách và old .bin, đường dẫn Unicode/có khoảng trắng, MIME/CSP, cấm traversal và host sai, launch main và preview.
- Browser QA ở máy cloud không tạo được WebGL context (GPU bị disabled), đã kiểm tra Start bị khóa và diagnostic. Không dùng môi trường đó để kết luận FPS/đồ họa thật.
- ZIP repair v0.7.2 kiểm hash tất cả file trước/sau chép trên Windows; người dùng đã nhận, không có kết quả mới xác nhận.
- Không khẳng định toàn bộ 6 chương đã chơi tay trên Windows; logic đã qua test. Không có số FPS native. Không có kết luận "đồ họa giống HẺM/Tai Ương" ở bản này.

### 9.1 Checklist release bắt buộc cho developer tiếp quản

1. Clean checkout, `npm ci`, `npm test`, `npm run build`, desktop package; kiểm version, checksum/CRC và asset manifest.
2. Test **EXE thật** từ thư mục mới (có cả đường dẫn Unicode/khoảng trắng), profile Windows mới hoặc VM có WebGL/GPU hỗ trợ. Giữ bản trước, thử cả file missing/corrupt và thông báo lỗi. Không ghi đè/clear save dữ liệu người dùng để test.
3. Gate 3D: render khung thật, Start enable, F2 hiện GPU, WASD/rê chuột/E/F/J/Esc hoạt động; cảnh không quay về ảnh tĩnh. Kiểm model kệ sách, hộp khóa, đèn pin, màn giường, đạo cụ và embedded texture không trắng.
4. Chơi qua cả 6 chương đúng flow, mở cổng, tương tác đủ 24 chứng cứ + 6 puzzle + suy luận, xem/skip/replay phim, 3 endings. Kiểm thử lưu, thoát/mở lại, và chạy preview không thay đổi save.
5. FPS: Auto và High cùng góc, đo F2 và profiler, compare 1080p/60 cap. Đừng phát hành tối ưu nếu giảm chất lượng hoặc gây mất 3D. Validate thời lượng gameplay và chất lượng jumpscare bằng clip actual engine.
6. Art acceptance: cảnh mẫu có môi trường thực 3D, motion believable, bóng/ánh sáng có chiều sâu, không còn cảm giác mô hình bật/tắt. Chỉ sau khi chủ dự án duyệt mới mở rộng toàn bộ level.
7. Kết thúc: đóng một ZIP portable hoàn chỉnh, kèm changelog, QA evidence, source commit, cách rollback. Không gửi nhiều bản vá mù không có kiểm thử runtime.

## 10. Lộ trình tiếp quản đề xuất (theo ưu tiên)

**P0 — Ổn định (blocking)**  
Chạy v0.7.2 trên Windows thật. Xử lý lỗi load nếu còn, lấy diagnostic cụ thể và test 41 model/texture. Khắc phục asset/renderer phải có end-to-end smoke test. Làm script build/release reproducible và test smoke tự động trên Windows có WebGL/GPU.

**P1 — Vertical slice mỹ thuật nghiêm túc**  
Chọn hiên→gian khách: đồ thờ, mặt gỗ, gạch nền, bóng, mưa, rèm và đèn dầu nhìn chân thật; đưa chi tiết công năng đúng văn hóa/bối cảnh. Làm shadow/contact lighting và fog có chiều sâu; game UI tối giản. Xuất screenshot/clip thực từ gameplay, so với reference HẺM mà không sao chép. Ưu tiên tài sản có giấy phép rõ.

**P2 — Nhân vật, animation và scare**  
Thay thế rig Mai linh hồn bằng model skinned chất lượng cao, mặt/tóc/vải tự nhiên, contact foot và motion follow-through. Mỗi cảnh hù xây staging có câu chuyện, độ dài 8–12 giây quan sát được; thêm âm thanh môi trường và cue nguyên bản, cân âm lượng và tùy chọn giảm cường độ. Khải, dì Tư không được thêm ngẫu nhiên nếu không tạo giá trị kể chuyện.

**P3 — FPS, game polish và full build**  
Sau P0, đo baseline rồi phục hồi batching texture/culling/light pool từng bước bằng feature flag. Tối ưu asset compression, GPU budget, loading state, save UX, keyboard accessibility. Đánh giá thời lượng thật, mở rộng bằng khám phá có ý nghĩa. Tiến tới game hoàn chỉnh, đóng gói release có QA; chưa chọn phát hành Steam/quảng cáo hoặc cấp độ tuổi chính thức.

## 11. Nguồn và quản lý phiên bản

ZIP này là **source snapshot có thể giao trực tiếp cho developer khác**: assets/art/scripts/tests/docs/lockfile đầy đủ, bộ GLB đã tạo sẵn; không cần quyền truy cập tài khoản riêng. Dự án từng được định hướng đưa vào repo GitHub `game_horror`; không có bằng chứng đã push mã v0.7.2 lên remote. Nếu cần đưa GitHub, tạo/clone repo theo quyền chủ dự án rồi commit nguồn sạch, không dùng force push lên lịch sử của người khác. Các file generated `public/assets-packed` có thể tái tạo, giữ theo .gitignore; không đưa node_modules, dist, release binaries, secrets, license keys, user saves vào repo.

**Tài liệu mở trước:** README.md → HANDOVER.md → docs/COT-TRUYEN.md → docs/V072-ASSET-REPAIR.md → docs/HUONG-MY-THUAT-HEM.md → DESIGN.md; sau đó làm P0. Dùng source thật, không dựng lại prototype chỉ từ screenshot. Mục tiêu tiếp quản là cứu ổn định trước, rồi nâng chất lượng lên rõ rệt.

## Phụ lục A — kiểm tra lại gói bàn giao từ thư mục sạch

Ngày 25/12/2026 đã kiểm tra một bản sao nguồn sạch từ commit nêu đầu tài liệu: cài dependency mới (`npm ci`), tạo GLB bằng pretest, toàn bộ 38/38 test đạt, TypeScript/Vite build thành công và cả hai test mock giao thức Electron (main/preview) đạt. Đã tải bản runtime Electron chính thức, đối chiếu SHA256 nêu tại mục 3.1, thực thi **script đóng ZIP Windows độc lập mới** thành công. Gói kiểm thử được tạo có 457 file, 324.353.573 byte; ZIP CRC, PE x64, đường dẫn JS/CSS và 41 model runtime đều được xác minh.

Đây là bằng chứng người tiếp quản có thể build và package từ nguồn sạch, **không phải** xác nhận đã mở EXE và di chuyển trên hardware Windows. Việc này vẫn là P0. Không kèm binary Electron trong ZIP nguồn vì có thể tải từ release chính thức; tránh tốn dung lượng và giữ source thuần.
