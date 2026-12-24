# X-Hero — Yêu cầu nâng cấp tạo hình 26 tướng theo chuẩn Paladin 3D

**Phiên bản 1.0 · 23/12/2026 · Đề xuất triển khai và nghiệm thu**

**Bản đối chiếu** [4b334a7](https://github.com/cuong9000/game-X-hero/commit/4b334a7ca31b454f233fab6ffc19eec336d64cd1) trên nhánh `feature/paladin-combat-preview`.

## 1. Mục tiêu và phạm vi

Đưa 26 tướng còn lại về cùng phong cách **fantasy bán chân thực** với Paladin (`Hpal`). Người chơi cần nhận ra từng tướng khi nhìn từ sau trong trận, kể cả khi ẩn tên và khi màu sắc bị ánh sáng môi trường làm thay đổi. Khi xem gần, người chơi phải thấy được cách các mảnh giáp, vũ khí và trang phục được chế tác và gắn lên cơ thể.

**Ưu tiên đầu tiên là Knight (`Harf`).** Cặp Knight và Paladin cùng có giáp, khiên và áo choàng nên dễ kiểm tra chất lượng trên cùng một góc máy. Knight vẫn dùng kiếm, khiên và màu xanh ngọc riêng. Paladin giữ vai trò mẫu đối chiếu trong suốt quá trình.

| Trong phạm vi | Giữ nguyên |
|---|---|
| Mô hình chiến đấu, mô hình chọn tướng, chất liệu, trang bị, khung xương, chuyển động và điểm phát hiệu ứng | Mã tướng, bộ kỹ năng, sát thương, tầm đánh, va chạm, tốc độ và thời gian hồi chiêu |
| Ảnh chân dung và toàn thân, giao diện chọn tướng, ảnh trong trận, hiển thị đồng đội và đối thủ | Luật chơi, giao thức Online, bố cục điều khiển và popup xoay ngang, toàn màn hình |
| Kiểm tra độ rõ của tướng trong 12 bối cảnh hiện có | Thiết kế bản đồ, quái, công trình và tiến trình chiến dịch |

Dùng tạo hình nguyên bản. Không đưa lại ảnh đại diện, biểu tượng kỹ năng hoặc tài nguyên Warcraft III cũ. Việc phát hành lên hosting nằm ngoài phạm vi tài liệu này.

## 2. Căn cứ đánh giá

Mở [bảng so sánh tương tác](../artifacts/hero-style-audit/Paladin-vs-26.html) bằng trình duyệt để chọn tướng và đổi góc trước hoặc sau. Có thể xem nhanh [ảnh toàn đội từ trước](../artifacts/hero-style-audit/front.png) và [từ sau](../artifacts/hero-style-audit/back.png). Nếu chỉ nhận tệp Markdown, tải ba tệp đối chiếu trong [thư mục báo cáo trên GitHub](https://github.com/cuong9000/game-X-hero/tree/4b334a7ca31b454f233fab6ffc19eec336d64cd1/artifacts/hero-style-audit).

**Điểm lệch lớn nhất nằm ở góc chơi thực tế.** Paladin có áo choàng đỏ với nếp rủ, đường viền và huy hiệu riêng. Nhiều tướng khác dùng hai dải áo thẳng, hai hình thoi và cùng kiểu giáp vai. Nhìn từ sau, người chơi khó phân biệt Ranger với Sorceress. Nhìn gần, khiên Knight, thân trụ của Tauren Chieftain và màng cánh của hai tướng quỷ còn thiếu độ dày hoặc chi tiết bề mặt.

| Mô hình chiến đấu trên máy tính | Tam giác | Lệnh vẽ |
|---|---:|---:|
| Paladin | 92.044 | 25 |
| Knight | 8.330 | 2 |
| Trung vị 26 tướng | 7.196 | 2 |
| Khoảng giá trị của 26 tướng | 2.462–10.310 | 2 |

Số liệu lấy từ Three.js khi dựng riêng từng tướng ở tư thế đứng yên, cùng tỉ lệ, góc máy và ánh sáng, có bóng tiếp xúc. Đây là mốc so sánh chi phí dựng hình. **Không đặt chỉ tiêu 92.044 tam giác cho mỗi tướng.** Cần đo lại trong trận đông quân và trên điện thoại thật trước khi chốt ngân sách hiệu năng.

Các nhận xét dưới đây dựa trên ảnh đối chiếu và ảnh trong trận. Các yêu cầu về chuyển động, xuyên vật thể và tốc độ khung hình là nội dung cần kiểm thử thêm.

## 3. Tiêu chuẩn chung cho mọi tướng

| Hạng mục | Yêu cầu nâng cấp | Dấu hiệu đạt |
|---|---|---|
| Dáng và tỉ lệ | Xác định nét nhận diện ở đầu, vai, lưng và vũ khí. Tôn trọng giải phẫu từng chủng loài, dáng thấp, dáng cưỡi và dáng bay. | Khi xem bóng đen ở kích thước trong trận, hai tướng cùng nhóm vẫn khác nhau ở đường viền. |
| Mặt, tóc và bàn tay | Dựng rõ hàm, gò má, hốc mắt, lọn tóc và râu. Phân biệt găng tay với cán vũ khí. | Ảnh chân dung không cắt mất mắt hoặc chi tiết nhận diện. Bàn tay ôm đúng vị trí cầm. |
| Giáp và vũ khí | Tạo độ dày, cạnh vát, mảnh chồng, khớp nối, chốt và dây giữ ở vùng nhìn thấy. | Xoay góc nghiêng thấy rõ cấu tạo. Vai, khuỷu và cổ tay cử động được mà không làm trang bị rời thân. |
| Vải, da và kim loại | Điều chỉnh độ nhám, phản xạ và chi tiết bề mặt theo vật liệu. Đặt vết mòn ở cạnh hoặc điểm tiếp xúc. | Dưới cùng ánh sáng, thép, vàng, da, vải và lông vẫn phân biệt được. Mảng sáng không xoá chi tiết. |
| Lưng, áo và cánh | Thiết kế riêng cách treo, nếp rủ, huy hiệu và gấu áo. Cánh có gốc, gân chịu lực và độ võng. | Nhận ra tướng từ sau khi ẩn nhãn. Khi chạy và đổi hướng, áo hoặc cánh không che dấu hiệu ra đòn. |
| Chuyển động | Kiểm tra đứng, chạy, dừng, lấy đà, đánh, niệm phép, trúng đòn, gục và hồi sinh theo trạng thái game hỗ trợ. | Chân trụ bám đất, thú cưỡi và người cưỡi cùng nhịp. Hiệu ứng bám đúng đầu vũ khí hoặc tay phát phép khi đổi hướng và đổi tướng. |
| Mô hình nhẹ | Giữ đường viền và điểm nhận diện trên màn chọn và điện thoại. Giảm các chi tiết nhỏ khó thấy, dùng bản đồ bề mặt khi phù hợp. | Tướng ở màn chọn, ảnh đại diện và mô hình trong trận có cùng trang bị, màu chủ đạo và đặc điểm nhận diện. |

## 4. Danh sách khắc phục theo từng tướng

Mỗi dòng nêu vấn đề quan sát được và kết quả cần kiểm tra sau khi sửa. Các giải pháp tạo hình là đề xuất cho đội mỹ thuật.

### 4.1. Giáp, kiếm và chiến binh cận chiến

| Tướng | Vấn đề hiện tại | Cần sửa và kiểm tra |
|---|---|---|
| Knight — `Harf` | Khiên phẳng, giáp vai ít lớp, áo sau lưng chia hai dải cứng. | Dựng lòng khiên cong, vành nổi, đai tay và lá giáp vai. Thêm nếp vải, huy hiệu riêng. Kiểm tra vị trí khiên khi vung kiếm. |
| Mountain King — `Hmkg` | Búa giống ống tròn, râu thành khối nhọn. | Vát mặt búa, thêm đai nối cán, chia râu thành lọn. Giữ dáng thấp và cảm giác nặng khi ra đòn. |
| Blademaster — `Obla` | Cờ phẳng, sống kiếm và lưỡi khó tách biệt. | Tạo nếp võng, đường may và điểm buộc cờ. Vát lưỡi kiếm, giữ đường viền cờ rõ khi quay người. |
| Beastmaster — `Nbst` | Hai rìu thiếu chốt nối, dây da trên thân còn cứng. | Thêm chốt, da quấn cán và khoá lưng. Kiểm tra rìu không xuyên vai khi đánh chéo. |
| Warden — `Ewar` | Các gai đều nhau, lưỡi vòng mỏng. | Phân cấp gai chính và phụ, tạo chân đỡ và tiết diện lưỡi vòng. Giữ hai cung gai đặc trưng khi thu nhỏ. |
| Demon Hunter — `Edem` | Vòng đao gãy khúc, dây lưng giống thanh cứng. | Làm liền đường cong lưỡi, tạo mép vát và khoá đai ôm cơ thể. Kiểm tra hai vòng khi xoay đánh. |

### 4.2. Cung và súng

| Tướng | Vấn đề hiện tại | Cần sửa và kiểm tra |
|---|---|---|
| Ranger — `Hvwd` | Mũ, cung, áo và ống tên gần trùng Sorceress. | Làm áo lệch vai ngắn, túi tên lộ rõ và tay áo da. So bóng đen từ sau với Sorceress. |
| Sorceress — `H009` | Dấu hiệu phân biệt chính với Ranger là màu sắc. | Giữ cung, thay dáng mũ, dùng tà dài và hoạ tiết phép ở gáy. Kiểm tra khi tắt phát sáng. |
| Marine — `H002` | Nòng súng nhìn chính diện như mặt đa giác kín. | Khoét lòng nòng, thêm vành trong, tách kính, sơn và kim loại. Kiểm tra điểm xuất phát của đạn. |
| Rifleman — `H008` | Râu trắng thành mảng, lưng giống nhóm cận chiến. | Chia lọn râu, thêm dây đeo súng và bao đạn. Giữ dáng thấp, kiểm tra báng súng tựa vai khi ngắm. |

### 4.3. Pháp sư và linh thể

| Tướng | Vấn đề hiện tại | Cần sửa và kiểm tra |
|---|---|---|
| Archmage · Jaina — `Hjai` | Trượng băng rõ nhưng lưng áo tím còn cứng và lặp hoạ tiết. | Tạo nếp rủ từ bả vai, gấu áo mềm và đường thêu băng. Kiểm tra khi chạy, dừng và niệm phép. |
| Blood Mage — `Hblm` | Dáng áo và tay nâng tinh thể giống Jaina. | Tạo cổ cao, tà xẻ nhọn và dải lửa từ vai xuống lưng. Kiểm tra dáng khi che đầu trượng. |
| Shadow Hunter — `Oshd` | Trượng có sừng nổi bật ở mặt trước, phía sau thiếu bản sắc. | Đưa mô típ mặt nạ ra lưng, thêm bùa, dây bện và vải thô. Phân biệt với Lich khi nhìn xa. |
| Lich — `Ulic` | Trượng sọ và tay phép dễ lẫn Shadow Hunter. | Tạo khoảng trống quanh sọ, cổ cao và gấu áo rách nhiều lớp. Tách độ bóng của xương và giáp. |
| Warlock — `Nklj` | Lửa trên trượng trông như các khối cứng đều nhau. | Đổi độ dài và hướng từng ngọn, tạo vết ám nhiệt trên trượng và dấu cháy ở lưng. Giữ mặt rõ trên nền đỏ. |
| Ghost — `N00W` | Thân dưới kết thúc bằng một mũi nhọn thẳng. | Chia thành các dải cong mờ so le, giữ khoảng hở với đất. Kiểm tra thứ tự hiển thị khi chồng lên quái và hiệu ứng. |

### 4.4. Thú cưỡi và cơ thể bốn chân

| Tướng | Vấn đề hiện tại | Cần sửa và kiểm tra |
|---|---|---|
| Archmage · Antonidas — `Hamg` | Mép yên, bờm và đuôi ngựa còn góc cạnh. | Phân lớp đệm yên, dây cương và cụm bờm. Kiểm tra vị trí hông, chân người cưỡi khi ngựa chạy. |
| Priestess of the Moon — `Emoo` | Vai và chân thú trắng chia mảng lớn, lưng gần giống Huntress. | Dựng cơ vai, hông, mép yên và dây cương bám thân. Giữ sọc lông và dáng cung rõ ở góc sau. |
| Huntress — `H000` | Dáng người cưỡi và đệm lưng gần trùng thú trắng. | Tạo bộ yên riêng với đường cong ăn theo vũ khí vòng. Kiểm tra khả năng phân biệt khi ánh sáng yếu. |
| Dryad — `H007` | Chỗ nối eo với thân hươu gắt, chân cứng. | Dựng vùng chuyển tiếp sườn và hông, làm rõ khớp chân, thêm nét lá ở hông. Kiểm tra cả bốn chân khi chuyển hướng. |

### 4.5. Người thú, quỷ và sinh vật đặc biệt

| Tướng | Vấn đề hiện tại | Cần sửa và kiểm tra |
|---|---|---|
| Tauren Chieftain — `Otch` | Hai trụ chéo trên lưng giống ống rỗng trơn. | Tạo đầu trụ chạm khắc, thớ gỗ, đai siết, dây buộc và lông vai. Giữ dáng chữ X từ xa. |
| Druid of the Claw — `O00B` | Giáp và đá ngực lặp mẫu chiến binh, thiếu chất thú. | Xen da, lông và móng, đổi viền lưng theo dáng móng. Kiểm tra lông vai tách khỏi sừng. |
| Pandaren Brewmaster — `Npbm` | Bụng, bàn tay và chân tròn trơn như đồ chơi. | Giữ thân tròn, tách lớp lông và đai vải. Dựng các thanh gỗ, vòng siết và quai thùng ở lưng. |
| Dreadlord — `Udre` | Màng cánh phẳng, gốc cánh gần giống Pit Lord. | Tạo gân từ vai, màng võng và mép rách riêng. Kiểm tra cả lúc cánh mở lẫn khép. |
| Pit Lord — `Nplh` | Mảng bụng và lưng trơn, cùng dáng cánh với Dreadlord. | Tăng độ dày khung cánh, thêm giáp sườn và nếp da tại khớp. Giữ rõ thân dưới đồ sộ khi nhìn sau. |
| Crypt Lord — `Ucrl` | Mai sau là một mảng xanh lớn, ít phân đốt. | Chia mai thành đốt chồng, thêm gờ và vết mòn tại khớp. Kiểm tra điểm va chạm thị giác bám đúng đầu càng khi đánh. |

## 5. Thứ tự triển khai đề xuất

1. **Làm mẫu Knight.** Chụp Knight hiện tại và Paladin cùng tỉ lệ. Dựng lại Knight, chụp lại đúng thiết lập và quay một đoạn chạy, xoay, vung kiếm rồi trở về tư thế giữ khiên. So sánh trước khi nhân rộng các chi tiết dùng chung.
2. **Xử lý các cặp dễ nhầm.** Làm Ranger cùng Sorceress, Jaina cùng Blood Mage, Dreadlord cùng Pit Lord, Priestess of the Moon cùng Huntress. Đặt từng cặp cạnh nhau ở góc nhìn trong trận.
3. **Hoàn thiện các cơ thể đặc thù.** Dùng Blademaster để kiểm tra cờ và kiếm, Antonidas cho người cưỡi, Tauren Chieftain cho da, lông và gỗ, Crypt Lord cho giáp phân đốt. Áp dụng các giải pháp đã kiểm chứng cho tướng còn lại.
4. **Đồng bộ và kiểm thử cả đội.** Cập nhật mô hình nhẹ, ảnh, chuyển động và hiệu ứng. Kiểm tra toàn bộ 27 tướng, bao gồm Paladin để phát hiện lỗi phát sinh từ mã dùng chung.

## 6. Nghiệm thu

### Mỹ thuật và khả năng nhận diện

- [ ] Mỗi tướng có ảnh trước, nghiêng và sau ở cùng khoảng cách, ánh sáng và tư thế với bản đối chiếu. Có thêm ảnh ở kích thước chơi thực tế.
- [ ] Với từng cặp dễ nhầm, ẩn tên, chuyển ảnh sang thang xám và đảo vị trí hai tướng. Người kiểm tra nhận đúng cả hai từ phía sau và chỉ ra ít nhất hai đặc điểm khác nhau về hình dáng.
- [ ] Cận cảnh cho thấy độ dày trang bị, điểm buộc và chất liệu. Kiểm tra trên nền băng sáng, nền lửa và nền tối.
- [ ] Mô hình chọn tướng và 54 ảnh WebP gồm 27 chân dung, 27 ảnh toàn thân khớp với bản chiến đấu. Giữ nguyên mã tệp và nhận diện Paladin.

### Chuyển động và gameplay

- [ ] Quay liên tục từ đứng yên sang chạy, đổi hướng, lấy đà, ra đòn, hồi thế và niệm phép. Kiểm tra tay cầm, chân trụ, yên, áo, cánh và vũ khí ở tốc độ thường và khi xem chậm.
- [ ] Vệt cận chiến, đạn và phép xuất phát đúng vị trí. Không còn vệt của tướng cũ sau đổi tướng hoặc dịch chuyển. Thời điểm trúng đòn khớp với sự kiện chiến đấu.
- [ ] Kiểm tra đổi tướng khi kỹ năng đang hồi, biến hình, tàng hình, triệu hồi, gục và hồi sinh với các tướng có trạng thái tương ứng. Không thay đổi thông số hay kết quả chiến đấu.
- [ ] Chơi 1 người và Online với ít nhất hai máy khách. Kiểm tra góc nhìn của người điều khiển và đồng đội, chọn tướng, đổi tướng và kết nối lại.
- [ ] Kiểm tra mô hình ở 324 tổ hợp gồm 27 tướng × 12 bối cảnh. Bối cảnh gồm đường chính, khu sinh tồn, màn cuối, khu trùm và 8 đấu trường. Chạy thêm trận thực tế để kiểm tra các lỗi mà tư thế đặt sẵn không thể hiện.

### Hiệu năng và bàn giao

- [ ] Ghi thiết bị, trình duyệt, độ phân giải và cấu hình đồ hoạ. So sánh bản gốc và bản mới trong cùng cảnh, cùng số người, quái và hiệu ứng. Bao gồm màn chọn 27 tướng, trận thường và trận Online bốn người đông quái.
- [ ] Đo FPS, thời gian khung hình ở phân vị 95, số tam giác và lệnh vẽ trên máy tính và điện thoại thật. Ghi rõ các thiết bị chưa thử. Chưa có ngưỡng FPS được duyệt cho dự án.
- [ ] Kiểm tra popup khi mở dọc, xoay ngang, toàn màn hình và vùng bấm trên điện thoại. Không để dòng nhắc che nút chọn tướng.
- [ ] Bàn giao mã nguồn, tài nguyên, ảnh trước và sau, video chuyển động, số đo hiệu năng, kết quả kiểm thử và danh sách lỗi còn mở theo mã tướng.

## 7. Hướng dẫn kiểm tra trong kho mã

| Khu vực | Tệp liên quan |
|---|---|
| Chuẩn Paladin và biến thể nhẹ | `demo-paladin/paladin.js`, `demo-paladin/regalia.js`, `src/knight.ts` |
| Tạo hình và chuyển động của 26 tướng | `src/roster-model.ts`, `src/champion-form.ts`, `src/champion-armor.ts`, `src/champion-crest.ts` |
| Trang bị, thú cưỡi và vật liệu | `src/hero-regalia.ts`, `src/hero-mount.ts`, `src/hero-surface.ts`, `src/actor-forge.ts` |
| Màn chọn và chiến đấu | `src/hero-court.ts`, `src/online-draft.ts`, `src/campaign-art.ts`, `src/campaign-main.ts`, `src/weapon-trail.ts` |

Chạy từ thư mục gốc của dự án. Hai lệnh dựng ảnh và kiểm tra WebGL cần Chrome cùng `playwright-core`.

```sh
npm run bake:portraits
npm run build
npm test
node tests/inspect-roster-world.mjs
```

Lệnh đầu ghi lại bộ ảnh trong `public/siege/champions/`. Lệnh cuối xuất ảnh tổng hợp và số liệu tại `artifacts/roster-world/`. Phép thử WebGL luân phiên ba tư thế lấy đà, đánh và niệm phép giữa các tổ hợp. Nó không xác nhận toàn bộ chuỗi chuyển động hoặc việc chơi hết từng màn.

### Mẫu ghi nhận kết quả cho một tướng

| Mã tướng | Bản kiểm tra | Thiết bị và cảnh | Ảnh hoặc video | Kết quả | Lỗi còn lại và cách tái hiện |
|---|---|---|---|---|---|
| `Harf` | Chưa có | Chưa kiểm tra | Chưa có | Chờ thực hiện | Điền sau khi kiểm tra Knight |
