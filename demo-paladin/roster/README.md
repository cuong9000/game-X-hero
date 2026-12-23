# Đối chiếu 27 tướng trong demo Paladin

Mốc gốc là `4b334a7`. Mở `/demo-paladin/roster/` khi chạy Vite, hoặc chọn **27 tướng** từ trang Paladin. Chọn hai tướng bất kỳ ở hai hộp phía trên. Cả hai dùng cùng camera, ánh sáng, góc xoay và đồng hồ. **Diễn thử** chạy chuỗi 6,7 giây gồm đứng, chạy, đổi hướng, lấy đà, đánh, hồi thế, niệm phép và trúng đòn. **× 0,35** giảm tốc độ. Dùng **Mặt sau**, kéo xoay hoặc chọn cận cảnh để xem đường viền và điểm gắn. Chế độ thang xám và bóng đen ẩn tên, quay lưng và trộn vị trí. Bấm ⇄ để đổi bên rồi chọn đủ màu để xem đáp án.

## Phạm vi

- Các mô hình dùng chung bộ dựng hình cho Solo, Online, đồng đội, đối thủ và ảnh WebP. Giữ nguyên bộ dựng Paladin trong `demo-paladin/paladin.js`, dữ liệu chiến đấu, giao thức, bản đồ và điều khiển.
- Các tấm áo dùng hai khớp và trọng số theo chiều dài. Chi tiết trên mặt áo đi theo nếp. Động tác tay giữ khiên của Harf độc lập với tay cầm kiếm. Thêm khớp chân dưới cho bốn thân thú và giảm số đoạn trên thiết bị cảm ứng. Vệt chém xóa lịch sử khi ẩn hoặc dịch chuyển xa.
- Không dùng tài nguyên Warcraft cũ. Dựng hình trực tiếp bằng Three.js, không gọi dịch vụ tạo tài nguyên bên ngoài. Trang so sánh chỉ dành cho Vite. Lệnh xuất HTML Paladin ngoại tuyến giữ riêng hai demo ban đầu.

## Cách chạy lại

Cần Chrome và `playwright-core` để chụp ảnh. Có thể cài gói kiểm thử ở thư mục riêng và đặt `NODE_PATH` trỏ tới `node_modules` đó. Chạy ở thư mục chứa package.json.

```sh
npm run bake:portraits
npm run build
npm test
node tests/inspect-roster-world.mjs
node tests/hero-review.mjs after
node tests/hero-motion.mjs knight
node tests/hero-motion.mjs
node tests/hero-play.mjs
node tests/hero-play.mjs four
```

- Dùng cùng tệp `tests/hero-review.mjs` với đối số `before` ở thư mục gốc bản cũ để tạo ảnh mốc. Đặt biến `XHERO_RESULTS` nếu muốn chỉ định thư mục đầu ra. Lưu ý chỉ số khung hình phụ thuộc tải máy.
- `artifacts/roster-world/grid-*.png` tổng hợp góc trước và sau, mỗi bối cảnh 27 tướng. Ba tư thế được luân phiên. Thử nghiệm này xác nhận WebGL, số mô hình, chuyển động điểm phát và phạm vi 12 bối cảnh. Các lỗi xuyên vật thể cần được kiểm tra thêm qua chuyển động.
- `artifacts/hero-review/` chứa ảnh ba góc, ảnh cắt theo camera trận, cặp ẩn tên, video và số liệu. Các video `motion` sử dụng đầu vào tư thế tái lập. Thử nghiệm `hero-play` dùng máy chủ preview trên 127.0.0.1:4276 và thao tác trình duyệt thật. Không kết nối hosting.
- Số liệu dựng sẵn lấy trên 30 khung sau 6 khung làm nóng, đồng bộ WebGL bằng đọc lại một pixel. Đội hình cố định có Knight, Dreadlord, Sorceress, Priestess of the Moon và 36 quái. Trận đơn dùng 6 quái. Cả hai có một vệt vũ khí. Số liệu Online trực tiếp gồm tải của các trình duyệt khác và ghi video.
- Không có ngưỡng FPS đã duyệt. Đang chờ điện thoại thật, hai mạng độc lập, nghiệm thu mù bởi người chơi, đo trượt chân và xuyên trang bị khi đổi hướng, kiểm tra hết chiến dịch. Chưa phát hành lên hosting.

## Kiểm tra chuyển động, vũ khí và hiệu ứng

- Chạy `node tests/audit-motion.mjs current` để lấy mẫu 27 bộ khung ở hai cấu hình, mỗi lượt 403 tư thế trong 6,7 giây. Kết quả nằm ở `artifacts/combat-audit/current/motion.json`. Phần tiếp đất đo độ cao thấp nhất trong các điểm ở đế giày, móng hoặc chóp chân đang chạy, chưa đo độ trượt ngang. Ghost được kiểm tra khoảng hở khi lơ lửng. Khi gục và hồi sinh, bài thử kiểm tra trạng thái ẩn và hiện của mô hình.
- `H002` và `H008` được thử đứng và chạy ở ba hướng, ba độ cao tại khoảng cách 6 m. Đo góc giữa trục nòng và đường ngắm. Kiểm tra điểm phát khi đổi hướng, 5 dạng biến hình, hiệu ứng chủ động và nội tại bằng `node tests/hero-fx.mjs`. Vệt chém đổi màu ngay khi lấy đà và tắt khi `Nklj` hoặc `Edem` chuyển sang dạng đánh xa.
- Đặt `XHERO_MOTION_RESULTS=artifacts/combat-audit/motion` rồi chạy `node tests/hero-motion.mjs` để ghi ba video toàn đội. Đặt `XHERO_CHROMIUM_PATH` trỏ đến Chrome nếu dùng `playwright-core` và chạy `node tests/inspect-campaign-fx.mjs http://127.0.0.1:4196/` trên Vite dev. Bài này dựng tình huống có quân địch, kích hoạt đòn đánh, phép, đổi tướng và giảm chuyển động. Thư mục ảnh được liệt kê trong `artifacts/hero-fx-evidence.json`.
- Xem kết quả bàn giao tại `/artifacts/combat-audit/`. Chưa kiểm tra va chạm của mọi mảnh giáp và vũ khí ở mọi góc. Cần thử thêm trên điện thoại thật.

## Tạo hình và điểm cần kiểm tra thêm

Các mục ở cột cuối là bước đánh giá còn mở, chưa kết luận có lỗi. Khi xem lại, chọn mã ở cột đầu, bật Diễn thử và giảm tốc độ.

| Mã | Tướng | Thay đổi hoặc mốc | Cần kiểm tra |
|---|---|---|---|
| Harf | Knight | Khiên cong có tay nắm, đai và mép cuộn. Áo chim ưng, giáp ngực xếp lá, ủng và bảo vệ gối. | Xem chậm lúc thu kiếm sát mũ. |
| Hpal | Paladin | Giữ nguyên mô hình đối chiếu, giáp xanh, choàng đỏ và búa. | Đối chiếu bản gọn khi chơi trên điện thoại thật. |
| Obla | Blademaster | Vải cờ uốn theo nếp với ba nút buộc và thêu chữ V, sống kiếm tương phản. | Kiểm tra góc quay gấp, độ mềm của cờ. |
| Oshd | Shadow Hunter | Mặt nạ gỗ, dây hạt và nanh treo sau lưng. | Quan sát bùa khi áo chuyển động. |
| Otch | Tauren Chieftain | Cột chữ X có mắt chạm, thớ gỗ, dây nẹp và bờm vai. | Kiểm tra khoảng cách trụ với sừng khi xoay. |
| Emoo | Priestess of the Moon | Đệm yên nhọn, dây cương, cơ vai, sọc lông và tà áo hai bên. | Đối chiếu tiếp xúc giày với yên khi chạy. |
| Nbst | Beastmaster | Cặp rìu chốt xuyên, tay nắm quấn da, móc lưng và hướng cổ tay. | Kiểm tra chéo rìu với vai khi đổi hướng. |
| Udre | Dreadlord | Cánh cao, da võng, mép xẻ và gân chịu lực. | Kiểm tra che đồng đội khi đứng sát nhau. |
| Ulic | Lich | Cổ dựng, nhiều lớp tà rách, xương có độ nhám riêng. | Kiểm tra độ rõ của sọ trên băng. |
| Ucrl | Crypt Lord | Mai năm lớp mỗi bên, gờ kim loại và vết sáng sát khớp. Điểm phát tại mũi càng. | Đo tiếp xúc với địch di chuyển nhanh. |
| Nplh | Pit Lord | Cánh bè, khớp dày, gân và nẹp sườn. | Kiểm tra cánh với đầu vũ khí khi quay sát tường. |
| N00W | Ghost | Sáu dải cong, giảm độ phủ về đuôi, chuyển động lơ lửng. | Kiểm tra nhiễu và chồng lớp khi nhiều phép cùng lúc. |
| Npbm | Pandaren Brewmaster | Lông vai, đai vải, thùng ghép ván, vòng đai và dây giữ. | Đánh giá thêm khối bàn chân ở góc gần. |
| Nklj | Warlock | Lửa uốn lệch, trượng ám nhiệt, hoa văn cháy ở lưng. | Đối chiếu mặt trên nền đỏ mạnh. |
| Hamg | Archmage · Antonidas | Yên nhiều lớp, bờm cụm, khớp gối, râu tách lọn. | Xem lại đuôi khi dừng đột ngột. |
| H002 | Marine | Lòng nòng thụt sâu, vành thép, điểm đạn tại miệng nòng. | Kiểm tra hướng đạn với mục tiêu cao thấp khác nhau. |
| O00B | Druid of the Claw | Vai phủ lông, vuốt trước ngực và viền áo răng cưa. | Kiểm tra vai khi thoát dạng gấu. |
| Hblm | Blood Mage | Cổ dựng, lửa, áo hai mũi dài. | Kiểm tra tà áo khi lùi. |
| Hvwd | Ranger | Áo ngắn lệch, ống tên chéo, tay áo da và lông tên. | Đánh giá dây cung và ống tên ở góc gần. |
| Ewar | Warden | Gai cao thấp trên bệ, lưỡi vòng có cạnh vát. | Đối chiếu khoảng hở khi niệm phép. |
| Edem | Demon Hunter | Đao cong có tiết diện, đai ôm eo, khóa lưng. | Kiểm tra giao nhau của đao ở đỉnh đòn. |
| H000 | Huntress | Yên cung tròn, nẹp bạc, móc nối, áo ngắn và vũ khí vòng. | Đối chiếu móc yên khi chạy nghiêng. |
| H007 | Dryad | Hông chuyển tiếp, khớp gối và cổ chân, các lớp lá. | Đo độ trượt của bốn chân lúc đổi hướng. |
| Hjai | Archmage · Jaina | Choàng tím rủ, đường thêu băng sáu cánh. | Xem gấu áo lúc chuyển từ chạy sang niệm. |
| H009 | Sorceress | Mũ pháp sư cao, áo dài thu nhọn, vòng phép ở gáy. | Đánh giá nhận diện khi ẩn màu. |
| Hmkg | Mountain King | Búa mặt phẳng vát góc, đai nối, râu tết nhiều lọn. | Đánh giá cảm giác nặng khi đánh. |
| H008 | Rifleman | Râu lọn, bao đạn đồng, dây lưng, nòng có chiều sâu. | Kiểm tra báng súng tì vai ở nhiều góc ngắm. |

## Hiệu năng sau nâng cấp

- `node tests/profile-crowd.mjs current` dựng cảnh 4 tướng, 36 lính, 1152 × 648 với bóng động và hiệu ứng. So sánh từng chế độ riêng. Kiểm tra chuyển mô hình ở 13–15 m và cấp lại bộ đệm WebGL sau khi giảm tải. Kết quả nằm trong `artifacts/performance/current`.
- Bài thử `node tests/hero-play.mjs four` chạy sau build. Đặt `XHERO_PLAY_RESULTS=artifacts/performance/four` để lưu riêng lần đo mới. Báo cáo đi kèm ở `artifacts/performance/index.html`. Mốc trước tối ưu đã bao gồm tạo hình 26 tướng.
- Khi ít nhất 55% số khung chậm hơn 35 ms trong cửa sổ ít nhất 1,2 giây và 8 khung, lớp 3D hạ từng nấc xuống 88% rồi 72% và tắt quầng sáng. Ba khung liên tiếp trên 100 ms cho phép chuyển thẳng về 72%. Khoảng gián đoạn trên 1 giây đặt lại phép đo. Mỗi 5 cửa sổ có ít nhất 90% khung dưới 23 ms thì khôi phục một nấc.
- Ở 72%, game tạm ngừng vẽ bản đồ bóng và ẩn bóng động. Bóng sát chân lính vẫn được vẽ chung trong một lượt. Từ 88% trở lên, bóng động trở lại. Kịch bản `lowShadows`, `lowContact`, `lowRecovery` giữ cùng độ phân giải để kiểm tra chuyển đổi và phục hồi.

## Đo FPS ngay trong trận

Sau `npm run build`, chạy `node tests/device-preview.mjs` rồi mở `http://127.0.0.1:4197/measure`. Trang `/` vẫn chạy bản build thông thường. Bộ đo chỉ có ở đường dẫn `/measure` của máy chủ thử nghiệm này. Dùng `node tests/hero-play.mjs device` để kiểm tra trên Chrome máy tính và màn hình cảm ứng mô phỏng.

Khi có 4 thiết bị trong cùng mạng Wi-Fi tin cậy, chạy `node tests/device-preview.mjs <IPv4-LAN-của-máy-chủ>` với địa chỉ thực của máy chủ. Mỗi máy mở `http://<IPv4-LAN-của-máy-chủ>:4197/measure`. Dừng máy chủ thử nghiệm bằng Ctrl+C sau khi đo.

1. Vào cùng phòng Online, chọn tướng và giữ nguyên góc nhìn trong mỗi lần thử.
2. Khi đợt lính đầu tới, bấm **Đo FPS · 10 giây** trên từng máy. Tiếp tục chơi bình thường. Đổi tab, xoay màn hình hoặc mở bảng tạm dừng sẽ hủy mẫu đang đo.
3. Ghi lại thiết bị, FPS, P95 và kích thước lớp 3D. P95 là thời gian giữa hai lần game vẽ khung hình mà 95% số khoảng đo không vượt quá. Mũi tên chỉ các kích thước khác nhau theo thứ tự xuất hiện. Kết quả chỉ hiển thị trên máy đó.
4. Chạm lại để đo thêm hai lần. So sánh máy chủ phòng và khách riêng. Đối chiếu thêm với cùng cảnh Solo để tách ảnh hưởng khi nhiều máy cùng chơi.
