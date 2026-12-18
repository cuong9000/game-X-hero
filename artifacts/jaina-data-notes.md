# Dữ liệu hero đầu tiên

Phạm vi chỉ gồm Hjai — Archmage/Jaina. Người chơi đã chọn hero này. Các hero khác chờ xác nhận sau khi xem bản đầu tiên.

## Nguồn được giữ nguyên

Tệp jaina-source.json lưu bản ghi Hjai, năm kỹ năng, A022 và các ability phụ A04S–A04V từ catalog trong ZIP người dùng gửi. Mỗi bản ghi giữ table_fields, profile_fields, dòng nguồn, W3A overlays và tooltip. Không nhập các cột cấp vượt levels khai báo vào runtime.

Hjai có STR 15, AGI 17, INT 24. Mỗi cấp tăng lần lượt 1,8 / 1 / 3,2 theo Units/UnitBalance.slk. Các trường HP=100, realHP=475, realM=285 và mana0=200 được giữ riêng trong nguồn, chưa suy ra công thức native Warcraft.

| Ability | Số bậc | Cấp mở | Khoảng cấp | Mana theo bậc | Hồi chiêu |
|---|---|---|---|---|---|
| A00G Crushing Wave | 4 | 1 | 2 | 110 / 110 / 110 / 110 | 8 giây |
| A01B Summon Sea Elemental | 4 | 1 | 2 | 125 / 150 / 200 / 250 | 20 giây |
| AHdr Drain Life & Mana | 4 | 8 | 2 theo demo | 10 / 10 / 10 / 10 | 10 giây |
| A04R Elemental Wave | 2 | 10 | 5 | 500 / 500 | 120 giây |
| A02O Frost Paralysis | 4 | 5 | 2 theo demo | Nội tại | Nội tại |

AHdr và A02O không có levelSkip trong bảng xuất. Dùng khoảng 2 cấp là lựa chọn demo, chưa xác minh default của engine. Nội tại không dùng mana và không có hồi chiêu là cách triển khai demo cho hai trường nguồn không hiện diện.

## Các quan hệ trigger

Ở cấp 20, nhánh Hjai trong Trig_Level20Abilities_Actions gọi UnitAddAbilityBJ A022 tại dòng JASS 11873. Rain of Eis có levels=1, reqLevel=20, Cost1=500, Cool1=120, Area1=400, Dur1=0,15, DataA1=A02D và DataB1=20. Tooltip mô tả nhiều frost nova gây sát thương và choáng. Không diễn giải A02D thành giá trị sát thương literal, chưa xác minh đầy đủ dependency/native. Các cột cấp 2–4 của A022 được lưu nguồn và không sử dụng.

A02D được lưu kèm để truy vết dependency. Bản ghi Dummy dùng base ANin, levels=1, DataA1=1250, DataB1=1,5, Area1=300, Dur1=2. Đây là số liệu table của helper. Không tự đồng nhất toàn bộ hành vi helper thành damage/choáng thực đo trong Warcraft.

Trigger FrostParalysisAura ở dòng 12867–12940 quản lý ability phụ theo cấp A02O. Cấp 1 thêm A04S. Cấp 2 bỏ A04S rồi thêm A04T. Cấp 3 bỏ A04T rồi thêm A04U. Cấp 4 bỏ A04U rồi thêm A04V. Module progression chỉ quản lý điểm và bậc, không tự kích hoạt thêm effect Warcraft.

## Quyết định cân bằng cho demo

ACmf Mana Shield được lưu bổ sung trong jaina-source.json để tra cứu cho tầng combat. Ability này dùng base ANms, levels=1, Cost1=25, Cool1=10, Rng1=128, DataA1=2, DataB1=1 và BuffID1=BNms. Tooltip tại Units/NeutralAbilityStrings.txt dòng 280 nêu kích hoạt khiên hấp thụ DataA1 sát thương trên mỗi điểm mana. Hai sát thương mỗi MP là diễn giải trực tiếp của tooltip và DataA1. Hành vi bật/tắt, thứ tự trừ mana và tương tác với các nguồn sát thương vẫn cần được xác định trong code demo. ACmf không thuộc năm mục heroAbilList của Hjai và không tiêu điểm kỹ năng trong module progression.

Hero bắt đầu cấp 1, một điểm kỹ năng. Mỗi cấp nhận một điểm đến tổng 18 điểm, vừa đủ tổng số bậc của năm kỹ năng. Cấp tối đa 30 lấy từ common_hero_mechanics ghi MaxHeroLevel=30 trong war3mapMisc.txt.

XP cần cho cấp kế bằng 70 + 15 × (cấp hiện tại − 1). Mức HP tối đa bằng 100 + 18 × (cấp − 1), MP tối đa bằng 285 + 32 × (cấp − 1), sát thương trượng bằng 47 + 3 × (cấp − 1). Mana đầu trận 200 được tầng mô phỏng gán riêng. Công thức tăng MP cho phép chiêu 500 mana sử dụng từ cấp 10. Đây là quy tắc demo, chưa phải kết quả tái hiện engine Warcraft.

Trong trận, mỗi Orc thường bị hạ cho 25 XP, Orc giáp nặng cho 70 XP và hoàn thành một đợt cho 50 XP. Cả bẫy, đồng đội và thủy linh đều giúp Jaina tích lũy XP. Không tính quái vượt cổng. Lượng XP dư được chuyển sang cấp tiếp theo. Khi lên cấp, máu và mana hiện tại tăng ứng với phần giới hạn mới. Hồi mana mỗi giây bằng 5 + 0,1 × INT. Khiên trừ 25 MP khi bật, sau đó ưu tiên sử dụng mana để chặn sát thương trước khi trừ HP. Hết mana sẽ hạ khiên.

## Ánh xạ vào trận thủ thành

Đã đối chiếu các trang Hero, Hero_Skill, Skill_Level và Cap_20 của XHERO_Hero_Skill_Catalog_v1.0.xlsx với dữ liệu ZIP. Năm mã học, chỉ số và các dòng JASS được lưu trong [hồ sơ nguồn](jaina-source.json). Tệp war3mapMisc.txt trong ZIP ghi MaxHeroLevel=30, IntManaBonus=10.0 và IntRegenBonus=0.1. Dữ liệu không chứa mô hình và chân dung gốc của Hjai. Demo dùng mẫu pháp sư hiện có và biểu tượng SVG mới.

Các phép dưới đây dùng mức sát thương và khoảng cách đã điều chỉnh cho hành lang. Đây là quy tắc của bản thử, chưa đối chiếu bằng chạy engine Warcraft.

| Phép | Cách xử lý |
|---|---|
| Sóng nghiền | Tầm 13–16 mét theo bậc. Gây 50, 100, 200 hoặc 400 sát thương một lần lên mỗi quái trúng sóng. |
| Triệu hồi thủy linh | Mỗi lần gọi một thủy linh trong 60 giây, bậc 4 gọi hai. Máu 80, 120, 170, 170. Sát thương 17, 26, 38, 38 mỗi phát, tầm 18 mét. Quái có thể đánh thủy linh. |
| Hút sinh lực và mana | Liên kết trong phạm vi 20 mét, mỗi giây chuyển tối đa 25, 50, 100 hoặc 200 máu và mana, tối đa 6 lần. Orc thường có 60 MP, Orc nặng có 180 MP trong bản thử. Truyền máu cho đồng đội luôn chừa lại ít nhất 1 HP của Jaina. |
| Đại hồng thủy | Trong 30 giây có 10 hoặc 20 thủy linh lao theo hướng ngắm ban đầu. Va chạm gây 30 hoặc 60 sát thương trong bán kính 3 mét. |
| Hào quang băng giá | Giảm 10%, 20%, 30% hoặc 40% tốc độ chạy và đánh trong phạm vi 12 mét. Đọc bậc đang học để lấy đúng một mức giảm, không cộng dồn các mã phụ. |
| Mưa băng | Bản thử diễn giải DataB1 và Dur1 của A022 thành 20 vụ nổ cách nhau 0,15 giây. Mỗi vụ gây 125 sát thương và choáng 2 giây trong bán kính 3 mét. |

Sáu ô công cụ của chế độ thủ thành vẫn có thể dùng song song. Băng phong ở ô 2 là công cụ sẵn có của chế độ chơi. Học phép chỉ áp dụng cho trận hiện tại.
