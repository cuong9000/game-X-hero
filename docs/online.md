# X-Hero Online

## Chạy trên máy

Dùng Node.js 22 hoặc 24. Cài phụ thuộc từ package-lock.json bằng npm ci. Gói pixelfx được khóa theo commit Git. Với npm chặn phụ thuộc Git, dùng npm ci --allow-git=all cho lần cài của dự án này.

- npm run dev khởi động cả Vite và WebSocket tại http://127.0.0.1:4194/ theo mặc định. Có thể đổi cổng với npm run dev -- --port 4197.
- Mở hai tab độc lập. Chọn Chơi Online, nhập hai tên khách, tạo phòng ở tab đầu và tham gia ở tab còn lại. Có thể dùng mã phòng hoặc link mời.
- Sảnh hiển thị tổng số phòng đang tồn tại trên máy chủ, tối đa 10. Phòng chờ, phòng đang tải, chọn tướng, chiến đấu, chờ kết nối lại và xem kết quả đều được tính. Khi đủ 10 phòng, người chơi vẫn có thể vào phòng chờ còn chỗ. Nút Tạo phòng hoạt động trở lại khi một phòng được giải phóng.
- Chủ phòng chọn độ khó. Mỗi lần đổi độ khó sẽ hủy trạng thái sẵn sàng. Tất cả thành viên gồm cả chủ phòng bấm Sẵn sàng. Chủ phòng bấm Bắt đầu khi có từ 2 đến 4 người.
- Mỗi người chạm vào mô hình trên bản đồ rồi bấm Chọn tướng hai lần cho hai tướng khác nhau. Sau 60 giây, máy chủ chọn ngẫu nhiên các vị trí còn thiếu. Đếm ngược 5 giây trước khi chơi.
- Tab đổi tướng chính và dự bị. M mở bản đồ, B mở túi đồ, P mở ping. Chọn Đánh dấu rồi chạm vị trí trên sân. Các lệnh nhanh còn lại gửi tại vị trí người chơi. Mở bảng vẫn tiếp tục tính giờ Online.
- Muốn rời hẳn trận, nhấn Esc rồi chọn Rời trận. Tải lại cùng tab để kết nối lại trong 120 giây sau khi máy chủ nhận biết mất kết nối. AI điều khiển tướng chính khi vắng mặt. Sau khi quá hạn hoặc chủ động rời trận, AI tiếp tục cho đến hết trận nếu còn đồng đội.
- Cân bằng tạm thời cho Online gồm sửa 10% máu tối đa với 500 vàng và tăng 1.000 HP với 2.000 vàng. Người bấm trả phí. Các sự kiện giữ luật và chi phí hiện có.

## Kiến trúc

server/build.mjs đóng gói Battle và Campaign thành artifacts/simulation.mjs trước khi chạy dev, preview, build và test. Chạy lại npm run dev sau khi sửa logic mô phỏng. Khi đổi phiên bản máy chủ, các phòng trong RAM sẽ mất.

server/rooms.mjs quản lý phòng, phiên, chuyển quyền, đếm ngược và kết nối. server/match.mjs chạy mô phỏng chung với bước 1/30 giây. Mỗi người có một cặp tướng, túi đồ, điểm kinh nghiệm và lệnh điều khiển riêng. Mỗi phòng có một đồng hồ chiến dịch, danh sách đơn vị, thành và đợt quái chung. Máy chủ gửi trạng thái sau mỗi hai bước mô phỏng. Trình duyệt không tự tính thêm bước chiến đấu Online. Thẻ phiên chỉ lưu trong sessionStorage. Không lưu lịch sử trận đấu.

## Kiểm thử

npm test chạy các bộ test cũ và tests/online.mjs. Phần Online dùng socket thật trên localhost và đồng hồ giả lập cho các thời hạn. Kiểm tra trạng thái thua bằng cách phát sự kiện thành bị phá trong test. npm run build kiểm tra TypeScript và sinh dist cùng bản mô phỏng cho server.

## Phát hành game.cuongnm.click ngày 23/12/2026

- Vietnix cPanel, Setup Node.js App, Node.js 22.24.0, Production. Giới hạn chung của tài khoản tại lúc kiểm tra là CPU 200%, RAM 3 GB, 100 tiến trình và 80 entry processes. Chưa đo số phòng đồng thời chịu được.
- Document root là ~/game. Application root là ~/xhero-online, startup file xhero-996d346c.js. Application URL là game.cuongnm.click/play. Chỉ đặt mã máy chủ trong thư mục ứng dụng riêng.
- Client dùng wss://game.cuongnm.click/play/ với dấu gạch chéo cuối. URL thiếu dấu gạch chéo trả 301 khi yêu cầu nâng cấp WebSocket. Kiểm tra https://game.cuongnm.click/play/health trả X-Hero Online.
- npm run package:cpanel đóng gói backend cùng các phụ thuộc thành artifacts/cpanel/xhero.js. Bản này mặc định chấp nhận Origin https://game.cuongnm.click. Tải file với tên phiên bản riêng, cập nhật Application startup file trong cPanel và kiểm tra WSS sau khi khởi động lại. Khởi động lại sẽ mất phòng trong RAM. Không dùng nhiều worker độc lập cho cùng một nhóm phòng.
- npm run build tạo frontend trong dist. Đưa tài nguyên có tên theo hash vào ~/game/assets trước khi chuyển index.html. Không xóa thư mục play hoặc cấu hình cPanel. Workflow GitHub khi push main chỉ tải phần tĩnh, không tự cập nhật backend.
- Bản giới hạn 10 phòng và hồi chiêu khi đổi tướng dùng index-BnUmWW6O.js và index-Bg3XsVyr.css trong bản build local. Để quay lại bản trước, khôi phục artifacts/pre-limit-index.html trên máy triển khai vào ~/game/index.html và chọn lại xhero-a126063c.js trong cPanel.
- node tests/live-online.mjs chạy riêng khi được phép kiểm thử production. Tạo hai khách QA, kiểm tra giới hạn máy chủ báo về, chung phòng, vào trận, di chuyển, đổi tướng, hồi chiêu dự bị và rời trận. Không tự chạy trong npm test.
- Đã kiểm tra bằng hai phiên Chrome độc lập, có mô phỏng màn hình cảm ứng, và thử Solo. Chưa thử hai thiết bị thật trên hai mạng khác nhau, kiểm thử tải nhiều phòng hoặc chơi Online hết chiến dịch.
- Google chưa bật. Khi có OAuth Client ID dành cho ứng dụng web với origin https://game.cuongnm.click, đặt GOOGLE_CLIENT_ID trong môi trường ứng dụng và khởi động lại. Không đưa client secret vào frontend.
