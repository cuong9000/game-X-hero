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

1. Bấm **Hiện tại** để xem mô hình Hpal từ game. Bấm **Bản mẫu 3D** để xem Paladin mặc giáp kín, có búa chiến và khiên. Cả hai dùng cùng cảnh, ánh sáng và hướng xoay. Khoảng cách máy ảnh có điều chỉnh trên màn hình dọc để chứa cả vũ khí.
2. Kéo ngang để xoay tướng, kéo dọc để đổi góc nhìn. Nút **Cận cảnh** hoặc con lăn chuột giúp xem mũ và giáp ngực. Nút mặt trời đổi giữa ánh sáng lạnh và hoàng hôn.
3. Bấm nút mũi tên vòng để đặt lại góc nhìn. Bàn phím hỗ trợ trái, phải, +, − và Esc.

## Chỉnh sửa bản mẫu

Tại thư mục gốc, chạy `npm run dev` và mở đường dẫn `/demo-paladin/` trên máy chủ Vite. Sau khi sửa, chạy `node demo-paladin/export.mjs` để tạo lại hai tệp HTML. Bản build game chính dùng trang vào riêng, không nhập bản thử này.

| Tệp | Nội dung |
| --- | --- |
| paladin.js | Tỷ lệ cơ thể, giáp, hoa văn, áo choàng, độ nhám và phản xạ kim loại |
| regalia.js | Khiên, búa và điểm cầm vũ khí |
| citadel.js | Kiến trúc đá, cờ, nền và đài lửa |
| main.js | Máy ảnh, nguồn sáng, bóng đổ, xoay và so sánh với mô hình Hpal |
| style.css | Bố cục điều khiển trên máy tính và điện thoại |
| combat/combat.js | Khởi tạo chiến dịch riêng, đội tiên phong, tín hiệu ra đòn và niệm phép |
| combat/hammer.js | Vệt sáng đầu búa và tia lửa tại mục tiêu |

## Trước khi áp dụng cho toàn bộ game

1. Chốt phong cách và hình bóng của Paladin ở khoảng cách chơi thực tế. Thử với nhiều nền sáng tối và hiệu ứng kỹ năng để xem người chơi có nhận ra tướng ngay không.
2. Dựng bản nhẹ hơn cho trận đấu. Chuyển chi tiết chạm khắc nhỏ sang bản đồ pháp tuyến và độ nhám. Giữ bản chi tiết cho màn chọn tướng. Dùng nhiều mức chi tiết theo khoảng cách.
3. Rà soát chuyển động của 17 khớp trong trận, bổ sung động tác gục ngã. Nếu dùng Blender, có thể xuất GLB kèm hoạt ảnh.
4. Kiểm tra mô hình khi biến hình, khi được triệu hồi và khi xuất hiện trong đội hình Online. Bản thử hiện chỉ thay mô hình Hpal do người chơi điều khiển.
5. Đo tốc độ khung hình và bộ nhớ trên điện thoại thật khi có nhiều quái và bốn người chơi. Chỉ nhân rộng sang các tướng khác sau khi đạt mục tiêu thiết bị. Có thể giữ tùy chọn đồ họa nhẹ cho máy yếu.

Bản thử dùng logic trận đấu, bản đồ, quái và tướng dự bị hiện có. Các thông số riêng của trận thử chỉ được truyền qua trang chiến đấu Paladin. Chưa đo hiệu năng trên điện thoại thật.
