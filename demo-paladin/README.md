# X-Hero · Bản thử Paladin

Mở [bản chiến đấu](../artifacts/X-Hero-Paladin-Combat.html) hoặc [trình xem tướng](../artifacts/X-Hero-Paladin.html) bằng trình duyệt có WebGL 2. Đặt hai tệp cùng thư mục để chuyển qua lại ngoại tuyến.

## Thử chiến đấu

Khi chạy Vite, mở `/demo-paladin/combat/` hoặc bấm **Chiến đấu** trong trình xem tướng. Bấm **Vào trận** để bắt đầu. Paladin và Pháp sư cùng ở cấp 3. Trận thử dùng độ khó thường, có thêm 3 quái ở đầu trận. Sau khi hạ đủ 3 quái, bạn có thể tiếp tục chiến dịch.

| Thao tác | Máy tính | Điện thoại |
| --- | --- | --- |
| Di chuyển | Phím mũi tên | Kéo vùng bên trái |
| Chọn mục tiêu | Bấm vào quái hoặc thanh máu | Chạm quái hoặc thanh máu |
| Áp sát và đánh | Giữ A | Giữ nút vũ khí |
| Phóng đạn ánh sáng | E | Chạm biểu tượng ba mũi tên |
| Hồi máu | Q | Chạm dấu cộng xanh |
| Đổi tướng | Tab | Chạm ảnh tướng dự bị |
| Thử lại | Esc rồi chọn Chơi lại | Nút tạm dừng rồi chọn Chơi lại |

Giữ nút đánh đủ 2 giây để bật tự đánh. Bấm lại để tắt. Thử phóng đạn khi cả ba địch đã ở trong tầm, sau đó dùng búa và hồi máu khi cần.

## Cách so sánh

1. Bấm **Bản cũ** để xem mô hình Hpal trước khi nâng cấp. Bấm **Trong game** để xem Paladin mặc giáp kín, có búa chiến và khiên. Cả hai dùng cùng cảnh, ánh sáng và hướng xoay. Khoảng cách máy ảnh có điều chỉnh trên màn hình dọc để chứa cả vũ khí.
2. Kéo ngang để xoay tướng, kéo dọc để đổi góc nhìn. Nút **Cận cảnh** hoặc con lăn chuột giúp xem mũ và giáp ngực. Nút mặt trời đổi giữa ánh sáng lạnh và hoàng hôn.
3. Bấm nút mũi tên vòng để đặt lại góc nhìn. Bàn phím hỗ trợ trái, phải, +, − và Esc.

## Chỉnh sửa bản mẫu

Tại thư mục gốc, chạy `npm run dev` và mở đường dẫn `/demo-paladin/` trên máy chủ Vite. Sau khi sửa, chạy `node demo-paladin/export.mjs` để tạo lại hai tệp HTML. Bản thử và game chính dùng chung mô hình Paladin. Chỉ bản thử có đội tiên phong và cặp tướng định sẵn.

| Tệp | Nội dung |
| --- | --- |
| paladin.js | Tỷ lệ cơ thể, giáp, hoa văn, áo choàng, độ nhám và phản xạ kim loại |
| regalia.js | Khiên, búa và điểm cầm vũ khí |
| citadel.js | Kiến trúc đá, cờ, nền và đài lửa |
| main.js | Máy ảnh, nguồn sáng, bóng đổ, xoay và so sánh với mô hình Hpal |
| style.css | Bố cục điều khiển trên máy tính và điện thoại |
| combat/combat.js | Khởi tạo trận tập với đội tiên phong |
| ../src/weapon-trail.ts | Vệt vũ khí cận chiến và tia lửa tại mục tiêu |

## Xem đội hình trong game

Mở `/` trên Vite rồi chọn **Chơi 1 người** hoặc **Chơi online**. Cả hai dùng chung 27 mô hình. Màn chọn dùng mô hình tĩnh. Trong trận, mỗi tướng có khung xương chuyển động và điểm gắn hiệu ứng trên vũ khí. Paladin dùng `src/knight.ts`. Các tướng còn lại dùng `src/roster-model.ts`, `src/champion-*.ts` và phần trang bị trong `src/hero-regalia.ts`.

Sau khi sửa tạo hình, chạy `node scripts/bake-hero-portraits.mjs` để cập nhật 54 ảnh WebP. Chạy `node tests/inspect-roster-world.mjs` để dựng từng tướng trên đường chính, khu sinh tồn, màn cuối, khu trùm và 8 đấu trường. Cả hai lệnh cần Chrome và `playwright-core`. Xem ảnh tại `artifacts/roster-world/stages.png` và số liệu tại `artifacts/roster-world/metrics.json`. Phép thử dựng hình dùng tư thế và vị trí đặt sẵn. Cần đo hiệu năng trên điện thoại thật trong trận đông quái.
