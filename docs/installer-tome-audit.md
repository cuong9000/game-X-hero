# Installer Tome.mpq (Warcraft III 1.27 enUS TFT)

> Biên bản dưới đây ghi lại lần trích xuất ban đầu. Game hiện dùng SVG cho kỹ năng. Bốn ảnh từ bộ cài đã chuyển sang [legacy-skill-art/installer-127](legacy-skill-art/installer-127/).

Nguồn: `C:\Users\cuongnm.RUNSYSTEM\Desktop\War3-1.27-Installer-enUS-TFT\Installer Tome.mpq`, SHA-256 `04256FE676F359EE6B983FEBC49B42FE4D7972D3F28C64064E3E545FF73965B1`.

Archive bộ cài có 452 block, gồm `Common\War3x.mpq` (339.930.539 byte, SHA-256 `1267CC0FF95DB37BB1E0D644C63B08A52615FBABA1A972E7A1A0BE65A7DBEC37`) và `Common\War3Patch.mpq` (27.514.828 byte, SHA-256 `8A12B06367F52B9834246D623D1BD1774BD7DC0B4E43ECE175F5D99B8BC655B2`). Không có `War3.mpq` chứa phần lớn ảnh gốc.

Đối chiếu 99 đường dẫn ảnh còn thiếu trong `missing-icons.csv` với hai MPQ con: 4 đường dẫn trùng khớp chính xác. Đã chuyển BLP 64 × 64 thành PNG và gắn theo mã kỹ năng:

| Hero | Mã | Kỹ năng trong danh mục | Ảnh gốc |
|---|---|---|---|
| Marine | A02T | Cluster Rockets | `BTNClusterRockets.blp` |
| Blood Mage | ANic | Incinerate | `PASBTNIncinerate.blp` |
| Huntress | A02C | Elune's Grace | `PASBTNElunesBlessing.blp` |
| Rifleman | A03D | Shield | `PASBTNEngineeringUpgrade.blp` |

Không tìm thấy 95 đường dẫn ảnh còn lại trong hai MPQ. Bộ cài không mang dữ liệu kỹ năng tùy biến của map X-Hero, nên không bổ sung hay thay đổi cơ chế chiêu từ nguồn này. Ảnh thiếu tiếp tục dùng ảnh hiện tại. `PASBTNEngineeringUpgrade` có tên khác kỹ năng Shield nhưng là đường dẫn Art chính xác được ghi trong danh mục X-Hero; cần đối chiếu map gốc nếu muốn xác nhận ý nghĩa hình.

Kiểm tra: `npm run build` và `node tests/roster.mjs` đều PASS. Chưa kiểm tra hình trực tiếp trong trình duyệt.
