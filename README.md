# X-Hero

Dự án độc lập được tách từ bản demo Thủ thành 3D. Mã nguồn, ảnh, âm thanh tổng hợp và đồng hồ mô phỏng nằm trong thư mục này.

Yêu cầu Node.js 22.12 trở lên và npm.

```powershell
npm.cmd install
npm.cmd run dev
```

Mở http://127.0.0.1:4194. Khi đã có package-lock.json, dùng npm.cmd ci để cài đúng phiên bản.

## Chiến dịch Hero kép

Tám trụ phòng thủ nằm sát nhà chính, mỗi trụ hướng về một đường vào thành. Khi còn trụ, quân địch ưu tiên đánh các mục tiêu trên đường và tiến tới trụ gần nhất. Chỉ khi mất cả tám trụ, nhà chính mới có thể bị tấn công.

Bộ đếm hạ gục nằm bên phải. Bảng lệnh quân triệu hồi nằm cạnh chân dung tướng dự bị. Số giây cạnh thanh máu cho biết thời gian tồn tại còn lại của từng quân. Biểu tượng chiêu lóe vàng khi thi triển và xanh ngọc khi hồi xong.

X-Hero mở thẳng màn chọn độ khó, sau đó bạn chọn hai tướng. Tải lại trang sẽ bắt đầu lượt mới.

**Chọn độ khó** trước khi chọn tướng. Bấm tên độ khó trên sân chọn tướng để đổi lại trước khi vào trận. Mỗi tướng nhận mức cộng dưới đây cho từng chỉ số STR, AGI và INT. Hai tướng dùng chung một túi vàng.

| Độ khó | Cộng mỗi chỉ số | Vàng chọn tay | Vàng ngẫu nhiên | Chu kỳ lính | Chu kỳ tướng địch | Sét mỗi 240 giây |
|---|---:|---:|---:|---:|---:|---:|
| Easy | +50 | 100.000 | 125.000 | 15 giây | — | — |
| Normal | +30 | 1.000 | 5.000 | 15 giây | — | — |
| Extreme 1 | +20 | 1.000 | 5.000 | 15 giây | 75 giây | 1 lần |
| Crazy 2 | +20 | 1.000 | 5.000 | 14 giây | 70 giây | 2 lần |
| Frenzy 3 | +10 | 1.000 | 5.000 | 13 giây | 65 giây | 3 lần |
| Impossible 4 | +10 | 1.000 | 5.000 | 12 giây | 60 giây | 4 lần |

**Extreme tùy chỉnh** nhận số nguyên từ 5 đến 999. Nhịp tấn công và thưởng khởi đầu giữ theo Impossible 4. Cấp N dùng hệ số D = N + 1. Quân tiếp viện khi phá trụ hoặc Necropolis giới hạn ở min(D, 12). Magtheridon nhận 3.000 + 250 × D cho từng chỉ số trong trận một người. Easy và Normal cùng dùng D = 1.

**Ngẫu nhiên** chọn hai tướng khác nhau khi cả hai ô đang trống. Có thể đổi vị trí hai tướng. Thay thành viên sẽ chuyển về mức vàng chọn tay.

**Chọn hai tướng** trên sân 3D hoặc mở **Danh sách** để xem chân dung. Xem kỹ năng của từng tướng trước khi chọn. Chạm tướng đầu tiên để chọn tướng ra trận, tướng thứ hai để chọn dự bị. Chạm lại để bỏ chọn. Nếu đã chọn đủ hai tướng, chọn tướng mới sẽ thay dự bị. Dùng nút ⇄ để đảo thứ tự rồi bấm **Vào trận**. Đồng hồ chỉ chạy sau khi xác nhận.

Bản trích xuất v1.0 ghi nhận 30 tướng, trong đó 27 tướng xuất hiện trên sân chọn thường, gồm cả Rifleman. Storm, Earth và Fire là các dạng nguyên tố của Partition. Tên tướng và kỹ năng giữ tiếng Anh. Hai Archmage được phân biệt bằng tên riêng Jaina và Antonidas. Điểm học, hồi chiêu và mana của hai tướng được theo dõi riêng.

Trong màn chọn, nhấn **K** hoặc chạm **Kỹ năng** để xem hình lớn của tướng cùng các chiêu trong chiến dịch. Chân dung ở danh sách, hai ô đội hình và góc trái trong trận dùng cùng ảnh theo mã tướng. [Tra bộ kỹ năng và cấp học của 27 tướng](docs/hero-skills.md)

Thanh đỏ trên đầu quân địch thể hiện máu còn lại. Trên desktop, mục tiêu hiện tại có viền vàng và hiện số máu ở phía trên màn hình. Lượng máu địch mất hiện bằng số màu vàng cho đòn đánh thường và màu xanh lam cho phép.

| Thao tác | Phím hoặc nút |
| --- | --- |
| Đi và nhìn | Phím mũi tên hoặc cần trái, kéo để xoay. Cuộn chuột hoặc chụm và tách hai ngón trên sân để thu phóng. Home trở về góc nhìn sau vai ban đầu |
| Xem toàn cảnh hoặc trở về tướng | V hoặc nút ⛶ trên mini map |
| Áp sát và đánh địch đã chọn hoặc địch gần nhất | Giữ A, nút vũ khí hoặc chuột trái trên khoảng trống |
| Bật tự đánh liên tục | Giữ A hoặc nút vũ khí đủ 2 giây rồi thả khi hiện TỰ ĐÁNH |
| Tắt tự đánh | Bấm A hoặc nút vũ khí một lần |
| Chọn mục tiêu và đánh một lần nếu đủ tầm | Nhấp hoặc chạm vào quân địch hay thanh máu trên đầu |
| Bỏ chọn mục tiêu | Bấm × cạnh thanh máu mục tiêu hoặc chạm vào điểm trống trên sân |
| Đổi giữa hai tướng đã chọn | Tab hoặc chạm chân dung tướng dự bị dưới mini map ở góc trên trái |
| Dùng kỹ năng | Q W E R S D |
| Xem tướng và nâng kỹ năng | K hoặc dấu cộng đỏ cạnh các chiêu |
| Bản đồ và nhiệm vụ | M và J |
| Túi đồ và thử thách | B và C |
| Dùng nhanh vật phẩm trong sáu ô túi | Phím 1 đến 6, bàn phím số hoặc chạm ô tương ứng |
| Tạm dừng hoặc đóng bảng | P hoặc Esc |

Mũi tên vàng đánh dấu quái đã chọn. Thanh máu ở giữa mép trên theo dõi quái này ngay cả khi có địch khác đến gần hơn. Chạm vào kỹ năng để dùng lên mục tiêu. Nếu mục tiêu ở ngoài tầm của chiêu đơn mục tiêu, tướng giữ mana và chờ lệnh mới. Khi quái chết, tướng trở lại tự tìm mục tiêu. Trên điện thoại, các nút cảm ứng vẫn hoạt động và nhãn phím tắt được ẩn.

Số trên dấu cộng đỏ và chân dung dự bị là điểm kỹ năng chưa dùng của từng tướng. Hai thanh dưới chân dung dự bị cho biết máu và mana còn lại. Biểu tượng trên khung thông tin tướng cho biết hiệu ứng đang có và thời gian còn lại.

Đổi tên trong **Tạm dừng** (P). Tên được lưu trên trình duyệt và hiện bên cạnh chân dung dự bị. **Hạ gục** đếm số quái đã hạ trong trận, không tính công trình. Số phím 1–6 nằm trên nền ô đồ trống. Khi có vật phẩm, phím tương ứng vẫn dùng được.

Tên màn hoặc thử thách hiện dưới mini map. Bên phải màn hình, chạm vào đồng hồ đếm ngược để xem nhiệm vụ hoặc thanh máu thành để mở bản đồ. Máu mục tiêu hiện ở giữa mép trên màn hình. Rê chuột hoặc chạm vào biểu tượng dưới thanh máu để xem tác dụng và thời gian còn lại của hiệu ứng. Thanh máu trên nhà chính chuyển cam khi còn tối đa 30%. Hai nút góc phải mở Trang bị và Tạm dừng. Các bảng còn lại vẫn mở được từ các thẻ trong trình đơn hoặc bằng phím tắt.

Mini map hiển thị khu vực hiện tại. Tam giác vàng là tướng, xanh ngọc là quân ta, đỏ là địch và hình vuông là công trình. Chạm điểm trống để đưa nhóm quân triệu hồi đến giữ vị trí hoặc chạm địch để tập trung tấn công. **Theo** cho nhóm đi cùng tướng, **Giữ** dừng tại chỗ và **Tự đánh** cho phép chủ động truy đuổi. Bẫy và trụ cố định không nhận lệnh di chuyển. Quân địch chọn mục tiêu hợp lệ gần nhất trong tầm phát hiện trên cùng đường.

Quân triệu hồi tự dùng kỹ năng riêng ngay cả khi tướng đang tắt tự đánh. Mỗi quân có mana và thời gian hồi chiêu riêng. **Giữ** cho phép tung chiêu tại chỗ. **Theo** và lệnh di chuyển ưu tiên đưa quân tới vị trí đã chọn. Gấu từ bậc triệu hồi 3 có Blink, Furbolg từ Amulet of the Wild có Blink và War Stomp. Owl Scout có thể dùng Inner Fire, Abolish Magic và Faerie Fire. Phân thân không tự sao chép phép chủ động của tướng.

Dùng `python scripts/extract-summons.py <đường-dẫn-ZIP-v1.0>` để tạo lại bảng bậc triệu hồi và kỹ năng trong `src/summon-source.ts`. Bản 3D tự quyết định thời điểm dùng chiêu. Ví dụ, Spirit of Vengeance cần xác địch trong tầm và Burrow dùng khi bọ còn dưới 25% máu.

### Tầm đánh trong chiến dịch

| Tướng | Vũ khí | Tầm đánh | Tự nhận mục tiêu | Bán kính va chạm |
|---|---|---:|---:|---:|
| Paladin | Normal · Cận chiến | 100 | 500 | 32 |
| Archmage | Missile · Đánh xa | 600 | 600 | 32 |

Game tính khoảng cách từ mép va chạm của tướng tới mép của địch. Giữ A hoặc nút vũ khí để tiếp cận địch trong tầm tự nhận. Ví dụ, khi cách địch 400 đơn vị, Paladin tiến thêm 300 rồi vung búa. Thả trước 2 giây để dừng. Khi bật tự đánh, tướng chờ địch mới trong tầm và vẫn ưu tiên hướng đi từ phím hoặc cần trái. Chế độ này được giữ khi đổi tướng hoặc đóng bảng tạm dừng.

Nếu tầm tự nhận nhỏ hơn tầm đánh, bạn có thể chỉ định địch ngoài tầm tự nhận. Đòn chỉ định vẫn cần đủ tầm đánh và hồi xong đòn trước. Nhấn K để xem vũ khí và hai chỉ số của tướng đang chơi. Tầm kỹ năng tính riêng.

Các mốc phổ biến gồm 90–128 cho cận chiến, 225–300 cho tầm ngắn và 400–500 cho tầm trung. Loại vũ khí quyết định cách đánh. Normal ở tầm 250 vẫn là cận chiến. Missile, Instant và Artillery là đánh xa. Castle giữ tầm phòng thủ 800 theo dữ liệu bản đồ vì trường tự nhận của công trình này để trống.

### Diễn biến trận

Easy và Normal có 20 giây chuẩn bị, lính xuất hiện lần đầu ở giây 35. Easy giảm một nửa quân trong 12 đợt đặc biệt, bỏ một nhóm quân ở Survival 1 và bốn tướng phụ ở đợt cuối. Magtheridon có một lượt Ankh trên Easy và ba lượt ở các mức còn lại.

Từ Extreme 1, lính bắt đầu sau một chu kỳ và Muradin không cứu thành. Rồng xuất hiện mỗi 320 giây từ hai phía, sát thủ mỗi 350 giây, tối đa năm lần mỗi loại. Các lần sét trong cùng đợt cách nhau hai giây. Đợt đặc biệt có đồng hồ riêng.

Bảo vệ Castle và phá Necropolis trên các đường mở để đến Survival 1. Phá cả hai tháp băng để kích hoạt đợt cuối. Khi có thể điều khiển lại, qua cổng để gặp Magtheridon. Sau lượt Ankh cuối cùng, hạ boss và dọn quân trong đấu trường để mở Survival 2. Đây là điểm dừng đã chọn cho chặng này.

Cả hai tướng dùng chung sáu ô đồ. Tướng chính nhận XP, tướng dự bị đồng bộ cấp. Cấp tối đa 30 và kỹ năng D mở ở cấp 20. Khi hết Ankh, tướng hồi sinh miễn phí sau 15 giây theo quyết định của người chơi. Các đấu trường tự chọn vẫn để quân ngoài thành tấn công. Trang bị rơi cần nhặt trong **B → Đồ rơi**.

### Nguồn và giới hạn

Các quy tắc độ khó dựa trên XHERO Difficulty Analysis v1.0 và war3map.normalized.j. Game dùng ô nhập cấp trước trận thay cho lệnh chat. Chỉ số và lịch xuất quân được kiểm thử trong mô phỏng Three.js. AI chọn mục tiêu, thời điểm thi triển và sát thương thực tế có thể khác Warcraft III. Các quy tắc nhiều người và các chặng sau khi mở Survival 2 nằm ngoài phạm vi chiến dịch hiện tại.

Các bảng trong `src/campaign-source.ts` lấy từ ZIP audit v0.3 của X Hero Siege 3.33. Chạy `python scripts/extract-campaign.py <đường-dẫn-ZIP>` để tạo lại bảng. Tên, mã và chỉ số cụ thể lấy từ map. Công thức TFT, hệ số chỉ số Hero, XP, thời gian hồi sinh và mốc quân đường dùng các lựa chọn đã chốt cho bản 3D.

Bản đồ chiến dịch dùng lưới nền W3E 97 × 225 và các tọa độ trong war3map.j của bản 3.33. Tạo lại dữ liệu bằng `python scripts/extract-world.py <đường-dẫn-ZIP-audit-v0.3>`. Thành nằm ở tâm 8 đường. Các vị trí của 8 Necropolis, 24 tháp hồn, 2 tháp băng và Magtheridon dùng cùng tỉ lệ 50 đơn vị mỗi mét. Mặt đất chơi được làm phẳng, đường lát đá và cây được dựng riêng. Khi đi giữa các đường, người chơi và quân lính cùng di chuyển trong một không gian. Mở M để chọn đường hoặc mở thêm hướng tấn công. Các công trình trên đường chưa mở chỉ dùng để hiển thị. Khu vực boss và các thử thách vẫn theo tiến độ và điều kiện vào trận. Chế độ toàn cảnh dùng dấu màu để theo dõi cả các đơn vị ngoài giới hạn 48 mô hình động gần nhất.

Nhấn **K** để học phép. Q W E R S theo đúng thứ tự năm kỹ năng của từng tướng. Nội tại tự có hiệu lực khi học. Cấp 20 mở D và các nội tại bổ sung theo dữ liệu lệnh của map. Rifleman tự nâng cấp vũ khí. Các phép thiếu khoảng cách nâng bậc dùng quy tắc 2 cấp của Jaina.

Để tạo lại `src/hero-catalog.ts`, chạy `python scripts/extract-hero-skills.py <đường-dẫn-ZIP-v1.0>`. Đối chiếu với Excel bằng `python scripts/verify-hero-skills.py <đường-dẫn-XLSX-v1.0>`. Bản trích xuất mô tả dữ liệu tĩnh. Bản 3D tự chọn mục tiêu trong tầm và mô phỏng các hiệu ứng gốc. Một số đơn vị triệu hồi dùng chỉ số thay thế khi thiếu bảng đơn vị. Partition tạo ba đồng minh nguyên tố cùng chiến đấu với Blademaster. Chưa kiểm chứng đầy đủ cơ chế ghép hào quang, hiệu ứng ngọc, trần tốc độ đánh và AI.

### Hình ảnh tướng

Thư mục `public/siege/heroes` chứa 17 ảnh từ Warcraft III Hero Reference đối chiếu với Hero Atlas, 9 ảnh từ `hero thiếu.rar` và ảnh Ranger riêng do người dùng cung cấp. `src/hero-icon.ts` đặt khung hình theo mã tướng. Các ảnh so sánh dùng phía Reforged, các ảnh nhiều góc dùng góc trước. Một số tướng dùng mẫu chung theo lớp. Paladin dùng Uther, Knight dùng Arthas, Ranger dùng Sylvanas và hai Archmage dùng hai ảnh khác nhau.

Mô hình 3D cách điệu dùng chung giữa sân chọn và trận đấu. Hình dáng, trang bị và thú cưỡi nằm trong `src/roster-model.ts`, `src/hero-regalia.ts` và `src/hero-mount.ts`. Có thể chạy `node tests/inspect-hero-reference.mjs` khi máy chủ dev đang chạy và có Playwright cùng Chromium.

Chạy `npm test` để kiểm tra logic và `npm run build` để kiểm tra TypeScript và đóng gói. Các trạng thái dựng riêng để kiểm thử chỉ có trong thư mục `tests`, không có lệnh vượt màn trong game.

## Kiểm tra và đóng gói

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Bản build nằm trong dist. Preview dùng http://127.0.0.1:4195.
