# Kiểm tra ảnh và kỹ năng trong X_Hero_Siege_3.33.w3x

> Đây là biên bản đối chiếu trước khi đổi biểu tượng. Game hiện dùng SVG cho toàn bộ kỹ năng, kể cả A03Y. Năm ảnh tham chiếu được lưu tại [legacy-skill-art/xhero-map](legacy-skill-art/xhero-map/).

Nguồn trực tiếp: `C:\Users\cuongnm.RUNSYSTEM\Downloads\X_Hero_Siege_3.33.w3x` (515.498 byte), SHA-256 `BA40C94EADB7C8F64CA1C43CEFC1FAB068D6F675254EAF023A1C37C71B0C50D7`.

Map có 72 block MPQ. Đã giải mã và đối chiếu SHA-256 của 5 ảnh TGA 64 × 64 với bản trích xuất cũ trong `02_Du_lieu_chuan_hoa/V8_giai_nen/recovered_mpq`; cả 5 khớp nguyên byte. Tên tệp được xác nhận qua hash table MPQ:

| Block | Đường dẫn trong map | Vai trò |
|---|---|---|
| 9 | `ReplaceableTextures\CommandButtons\BTNWispHeal.tga` | Biểu tượng hiệu ứng; chưa khớp chính xác Art của ô hero còn thiếu |
| 23 | `ReplaceableTextures\CommandButtonsDisabled\DISBTNWispHeal.tga` | Bản vô hiệu hóa của block 9 |
| 42 | `ReplaceableTextures\CommandButtons\BTNGnollCommandAura.tga` | Biểu tượng aura; chưa khớp chính xác Art của ô hero còn thiếu |
| 57 | `ReplaceableTextures\CommandButtonsDisabled\DISPASBTNLifeRegenerationAura.tga` | Bản vô hiệu hóa của block 69 |
| 69 | `ReplaceableTextures\PassiveButtons\PASBTNLifeRegenerationAura.tga` | Art chính xác của `A03Y` |

Đã chuyển cả 5 ảnh thành PNG tại `public/siege/xhero-map/`. Giao diện sử dụng ảnh block 69 cho **Life Regeneration Aura (`A03Y`)** của Marine, Sorceress và dạng Storm. Các biểu tượng khác được giữ làm dữ liệu tham chiếu; không gắn vào kỹ năng có đường dẫn Art khác. Không tìm thấy ảnh chân dung hero mới trong map.

Map chứa `war3map.w3a` (7.132 byte) và dữ liệu SLK cho kỹ năng. Danh mục game hiện đã có 27 hero, 162 ô kỹ năng và dữ liệu `A03Y`; hồi máu từ các cấp aura đã được xử lý trong `battle.ts`. Không có kỹ năng hero mới cần thêm từ lần đối chiếu này. `war3map.imp` và `war3map.w3u` không có trong map; không suy diễn ảnh hay chiêu từ tên gần giống.

Danh sách `missing-icons.csv` hiện còn 106 ô, tương ứng 94 đường dẫn Art khác nhau. Kiểm tra `npm run build` và `node tests/roster.mjs` đều PASS. Chưa xem trực tiếp trong trình duyệt.
