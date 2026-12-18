# X-HERO Thủ thành 3D

Dự án độc lập được tách từ bản demo Thủ thành 3D. Mã nguồn, ảnh, âm thanh tổng hợp và đồng hồ mô phỏng nằm trong thư mục này.

Yêu cầu Node.js 22.12 trở lên và npm.

```powershell
npm.cmd install
npm.cmd run dev
```

Mở http://127.0.0.1:4194. Khi đã có package-lock.json, dùng npm.cmd ci để cài đúng phiên bản.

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
