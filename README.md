# X-HERO Thủ thành 3D

Dự án độc lập được tách từ bản demo Thủ thành 3D. Mã nguồn, ảnh, âm thanh tổng hợp và đồng hồ mô phỏng nằm trong thư mục này.

Yêu cầu Node.js 22.12 trở lên và npm.

```powershell
npm.cmd install
npm.cmd run dev
```

Mở http://127.0.0.1:4194. Khi đã có package-lock.json, dùng npm.cmd ci để cài đúng phiên bản.

## Chiến dịch Hero kép

Chọn **Chiến dịch · Hero kép** trên màn hình đầu hoặc mở [chiến dịch một người](http://127.0.0.1:4194/?campaign). Jaina 12 đợt vẫn ở trang chính. Hai chế độ tách riêng và không chia sẻ tiến độ. Tải lại trang sẽ bắt đầu lượt mới.

**Chọn độ khó** trước khi chọn tướng. Dễ giảm 20% máu quái và Boss, Thường giữ máu gốc, Khó tăng 25%. Bạn có thể bấm tên độ khó trên sân chọn tướng để đổi lại trước khi vào trận. Máu của công trình, tướng và quân triệu hồi giữ nguyên.

**Chọn hai tướng** trên sân 3D hoặc mở **Danh sách** để xem chân dung. Xem kỹ năng của từng tướng trước khi chọn. Chạm tướng đầu tiên để chọn tướng ra trận, tướng thứ hai để chọn dự bị. Chạm lại để bỏ chọn. Nếu đã chọn đủ hai tướng, chọn tướng mới sẽ thay dự bị. Dùng nút ⇄ để đảo thứ tự rồi bấm **Vào trận**. Đồng hồ chỉ chạy sau khi xác nhận.

Bản trích xuất v1.0 ghi nhận 30 tướng, trong đó 27 tướng xuất hiện trên sân chọn thường, gồm cả Rifleman. Storm, Earth và Fire là các dạng nguyên tố của Partition. Tên tướng và kỹ năng giữ tiếng Anh. Hai Archmage được phân biệt bằng tên riêng Jaina và Antonidas. Mỗi tướng có chỉ số và vũ khí theo dữ liệu map, cộng 30 vào từng thuộc tính khởi điểm theo luật chiến dịch. Điểm học, hồi chiêu và mana của hai tướng được theo dõi riêng. Chế độ Jaina 12 đợt giữ nguyên.

Trong màn chọn, nhấn **K** hoặc chạm **Kỹ năng** để xem hình lớn của tướng cùng các chiêu trong chiến dịch. Chân dung ở danh sách, hai ô đội hình và góc trái trong trận dùng cùng ảnh theo mã tướng. [Tra bộ kỹ năng và cấp học của 27 tướng](docs/hero-skills.md)

Mỗi lượt chiến dịch bắt đầu với **5.000 vàng**. Thanh đỏ trên đầu quân địch thể hiện máu còn lại. Mục tiêu hiện tại có viền vàng và hiện số máu ở phía trên màn hình. Lượng máu địch mất hiện bằng số màu vàng cho đòn đánh thường và màu xanh lam cho phép.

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

Quân đường xuất hiện từ giây 35 rồi mỗi 15 giây. Đợt đặc biệt có đồng hồ riêng. Bảo vệ Castle và phá Necropolis trên các đường mở để đến Survival 1. Phá cả hai tháp băng để kích hoạt đợt cuối. Khi có thể điều khiển lại, qua cổng để gặp Magtheridon. Sau lượt Ankh cuối cùng, hạ boss và dọn quân trong đấu trường để mở Survival 2. Đây là điểm dừng đã chọn cho chặng này.

Cả hai tướng dùng chung sáu ô đồ. Tướng chính nhận XP, tướng dự bị đồng bộ cấp. Cấp tối đa 30 và kỹ năng D mở ở cấp 20. Khi hết Ankh, tướng hồi sinh miễn phí sau 15 giây theo quyết định của người chơi. Các đấu trường tự chọn vẫn để quân ngoài thành tấn công. Trang bị rơi cần nhặt trong **B → Đồ rơi**.

### Nguồn và giới hạn

Các bảng trong `src/campaign-source.ts` lấy từ ZIP audit v0.3 của X Hero Siege 3.33. Chạy `python scripts/extract-campaign.py <đường-dẫn-ZIP>` để tạo lại bảng. Tên, mã và chỉ số cụ thể lấy từ map. Công thức TFT, hệ số chỉ số Hero, XP, thời gian hồi sinh và mốc quân đường dùng các lựa chọn đã chốt cho bản 3D.

Bản đồ chiến dịch dùng lưới nền W3E 97 × 225 và các tọa độ trong war3map.j của bản 3.33. Tạo lại dữ liệu bằng `python scripts/extract-world.py <đường-dẫn-ZIP-audit-v0.3>`. Thành nằm ở tâm 8 đường. Các vị trí của 8 Necropolis, 24 tháp hồn, 2 tháp băng và Magtheridon dùng cùng tỉ lệ 50 đơn vị mỗi mét. Mặt đất chơi được làm phẳng, đường lát đá và cây được dựng riêng. Khi đi giữa các đường, người chơi và quân lính cùng di chuyển trong một không gian. Mở M để chọn đường hoặc mở thêm hướng tấn công. Các công trình trên đường chưa mở chỉ dùng để hiển thị. Khu vực boss và các thử thách vẫn theo tiến độ và điều kiện vào trận. Chế độ toàn cảnh dùng dấu màu để theo dõi cả các đơn vị ngoài giới hạn 48 mô hình động gần nhất.

Nhấn **K** để học phép. Q W E R S theo đúng thứ tự năm kỹ năng của từng tướng. Nội tại tự có hiệu lực khi học. Cấp 20 mở D và các nội tại bổ sung theo dữ liệu lệnh của map. Rifleman tự nâng cấp vũ khí. Các phép thiếu khoảng cách nâng bậc dùng quy tắc 2 cấp của Jaina.

Để tạo lại `src/hero-catalog.ts`, chạy `python scripts/extract-hero-skills.py <đường-dẫn-ZIP-v1.0>`. Đối chiếu với Excel bằng `python scripts/verify-hero-skills.py <đường-dẫn-XLSX-v1.0>`. Bản trích xuất mô tả dữ liệu tĩnh. Bản 3D tự chọn mục tiêu trong tầm và mô phỏng các hiệu ứng gốc. Một số đơn vị triệu hồi dùng chỉ số thay thế khi thiếu bảng đơn vị. Partition tạo ba đồng minh nguyên tố cùng chiến đấu với Blademaster. Chưa kiểm chứng đầy đủ cơ chế ghép hào quang, hiệu ứng ngọc, trần tốc độ đánh và AI.

### Hình ảnh tướng

Thư mục `public/siege/heroes` chứa 17 ảnh từ Warcraft III Hero Reference đối chiếu với Hero Atlas, 9 ảnh từ `hero thiếu.rar` và ảnh Ranger riêng do người dùng cung cấp. `src/hero-icon.ts` đặt khung hình theo mã tướng. Các ảnh so sánh dùng phía Reforged, các ảnh nhiều góc dùng góc trước. Một số tướng dùng mẫu chung theo lớp. Paladin dùng Uther, Knight dùng Arthas, Ranger dùng Sylvanas và hai Archmage dùng hai ảnh khác nhau.

Mô hình 3D cách điệu dùng chung giữa sân chọn và trận đấu. Hình dáng, trang bị và thú cưỡi nằm trong `src/roster-model.ts`, `src/hero-regalia.ts` và `src/hero-mount.ts`. Có thể chạy `node tests/inspect-hero-reference.mjs` khi máy chủ dev đang chạy và có Playwright cùng Chromium.

Chạy `npm test` để kiểm tra logic và `npm run build` để kiểm tra TypeScript và đóng gói. Các trạng thái dựng riêng để kiểm thử chỉ có trong thư mục `tests`, không có lệnh vượt màn trong game.

## Chơi Jaina

Giữ **A** hoặc **Trượng tinh tú** ở góc dưới bên phải để tự đánh quái sống gần Jaina nhất. Vòng vàng đánh dấu mục tiêu trong cảnh và trên bản đồ. Bạn có thể vừa di chuyển vừa đánh. Trượng tự đổi mục tiêu theo khoảng cách, chờ khi chưa có quái và ngừng bắn khi bạn thả nút. Trên máy tính, giữ chuột trái trên cảnh 3D để bắn theo tâm ngắm.

Các ô viền xanh ở hàng cuối bảng Jaina hiển thị hiệu ứng đang hoạt động. Ô viền cam cạnh thanh máu quái cho biết hiệu ứng bất lợi trên mục tiêu. Số giây giảm theo thời gian trong trận và đứng yên khi tạm dừng. Dấu **∞** chỉ hiệu ứng có điều kiện duy trì, ví dụ Khiên mana tắt khi cạn MP. Khi có nhiều Thủy linh, ô hiển thị số lượng và thời gian đến lần hết hạn gần nhất.

Năm nút bao quanh lần lượt là **Q, W, E, R, S** theo chiều kim đồng hồ từ dưới bên trái. Số giây ở giữa và vòng sáng cho biết khi nào có thể dùng lại phép. **S** có sẵn từ cấp 1. **D** xuất hiện phía dưới bên phải nút trượng ở cấp 20.

Khi chọn Băng phong hay bẫy, nút trượng đổi thành **Băng** hoặc **Đặt**. Dùng thành công sẽ tự trở về đánh thường. Có thể chọn lại trượng ở ô **1** để hủy lựa chọn.

[Nút trượng](artifacts/staff-1797578925282/desktop-wheel.png) · [Tự chọn mục tiêu](artifacts/staff-1797578925282/mobile-auto.png) · [Các ô hiệu ứng](artifacts/staff-1797578925282/desktop-stacked.png)

Nhấn **K** hoặc chạm **Kỹ năng** để tạm dừng và dùng điểm. Ngay cấp 1, chọn **Triệu hồi thủy linh** rồi đóng bảng và nhấn **W**. Giữ chuột trái để bắn. Khi đội hạ ba Orc thường, Jaina sẽ đủ XP lên cấp 2. Mở lại bảng để học **Sóng nghiền**, sau đó ngắm dọc hành lang và nhấn **Q** khi đủ 110 MP.

| Phím | Phép | Cấp đầu tiên |
|---|---|---|
| Q | Sóng nghiền xuyên hàng địch | 1 |
| W | Triệu hồi thủy linh hỗ trợ trong 60 giây | 1 |
| Nội tại | Hào quang băng giá giảm tốc độ chạy và đánh của địch gần Jaina | 5 |
| E | Hút máu và mana từ quái hoặc truyền cho đồng đội đang ngắm | 8 |
| R | Đại hồng thủy gọi các đợt thủy linh lao về phía trước | 10 |
| S | Bật hoặc tắt Khiên mana, có sẵn | 1 |
| D | Mưa băng gây choáng theo vùng, tự mở | 20 |

Chạm biểu tượng phép trên màn hình cảm ứng để sử dụng. Đội nhận 25 XP mỗi Orc thường, 70 XP mỗi Orc giáp nặng và 50 XP khi kết thúc một đợt. Tổng cộng có 18 điểm học cho năm kỹ năng. Cấp tối đa là 30. Hồi sinh giữ cấp và kỹ năng. Chơi lại hoặc tải lại trang sẽ bắt đầu từ cấp 1.

[Sổ kỹ năng](artifacts/jaina-1797578937949/desktop-book.png) · [Ghi chú dữ liệu](artifacts/jaina-data-notes.md)

## Kiểm tra và đóng gói

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Bản build nằm trong dist. Preview dùng http://127.0.0.1:4195.

Phím mũi tên di chuyển, J/L xoay ngang, I/M ngắm lên xuống, chuột để ngắm và giữ chuột trái để bắn. Phím 1 dùng trượng, 2 dùng băng, 3–6 chọn bẫy. Ngắm xuống sàn và nhấp để đặt. Space bắt đầu hoặc gọi đợt tiếp theo. P tạm dừng, Home nhìn về cửa địch. Thiết bị cảm ứng dùng màn hình ngang.

Có 12 đợt quái, đồng đội AI và 25 điểm cổng. Thông số đang được cân bằng thử nghiệm. Chưa có lưu tiến độ hoặc chơi nhiều người qua mạng. Xem src để chỉnh luật và hình ảnh, public/siege để thay tài nguyên.

Bản gốc trong S03-work vẫn được giữ làm bản dự phòng. Dự án này chạy và build bằng các gói cài trong node_modules riêng.
## Tầm đánh thường

Mở **K** để xem loại vũ khí, tầm đánh và tầm tự nhận mục tiêu. Một mét trong cảnh tương ứng 50 đơn vị bản đồ. Khoảng cách được tính từ tâm đến tâm trên mặt sàn rồi trừ bán kính va chạm của hai đơn vị, tối thiểu bằng 0.

Giữ **A** hoặc giữ trượng để bắn quái gần nhất trong cả hai tầm. Bắn thủ công theo tâm ngắm chỉ cần đủ tầm đánh. Khi quái ở ngoài tầm, người chơi điều khiển Jaina tiến gần bằng phím mũi tên hoặc cần trái. Đòn thường và phép có quy tắc tầm riêng.

Các giá trị lấy từ V8, tệp units.json, trường weapons.rangeN1, weapons.acquire, weapons.weapTp1 và balance.collision. Bốn đơn vị hỗ trợ và địch dùng các mẫu tương ứng dưới đây cho bản demo.

| Đơn vị | Mẫu | Loại | Tầm đánh | Tự nhận | Bán kính |
|---|---|---|---:|---:|---:|
| Jaina | Hjai | Missile | 600 | 600 | 32 |
| Đồng đội | hrif | Instant | 400 | 600 | 32 |
| Thủy linh | hwat | Missile | 300 | 500 | 32 |
| Orc | ogru | Normal | 100 | 500 | 31 |
| Orc giáp nặng | otau | Normal | 100 | 500 | 32 |

Normal là cận chiến, kể cả khi tầm đạt 250. Missile, Instant và Artillery là đánh xa. Các mốc 90–128, 225–300 và 400–500 chỉ dùng để so sánh khoảng cách.
