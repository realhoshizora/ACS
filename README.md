# Asahi Championship

Trang theo dõi giải cầu lông: tổng điểm, trận đang đánh, trận sắp tới, kết quả và đội hình. Trang tĩnh, đọc thẳng Google Sheet của giải và tự làm mới sau mỗi 10 giây.

## Trang trọng tài

Địa chỉ: thêm `/trong-tai/` vào sau địa chỉ web. Nhập PIN, chọn trận bất kỳ (không cần theo thứ tự trong sheet), bấm "Bắt đầu", rồi chạm nửa màn hình của đội nào thì đội đó +1. Hết trận bấm "Kết thúc" hai lần.

Giờ bắt đầu và kết thúc lấy theo đồng hồ của máy trọng tài, lưu ở hai cột "Bắt đầu", "Kết thúc" mà script tự thêm vào cuối sheet. Mở lại trận để sửa điểm thì giờ kết thúc cũ được giữ; cần sửa giờ thì gõ lại trong sheet, dạng 19:05.

Mất mạng thì điểm giữ trên máy và tự gửi lại khi có mạng, miễn là trang còn mở hoặc được mở lại trên cùng máy đó.

### Nối với sheet (làm một lần, bằng tài khoản sửa được sheet)

1. Mở sheet, chọn Tiện ích mở rộng > Apps Script. Xóa code có sẵn, dán toàn bộ [cham-diem.gs](google-apps-script/cham-diem.gs) vào rồi lưu.
2. Bấm bánh răng Cài đặt dự án > Thuộc tính tập lệnh > Thêm: tên `PIN`, giá trị là mã bạn tự đặt, từ 6 ký tự trở lên. Đừng ghi PIN vào repo.
3. Bấm Triển khai > Tùy chọn triển khai mới > loại Ứng dụng web. "Thực thi bằng tên": Tôi. "Người có quyền truy cập": Bất kỳ ai. Google sẽ hỏi quyền sửa sheet, đồng ý để script ghi được điểm.
4. Sao chép địa chỉ kết thúc bằng `/exec`, dán vào `SCORE_URL` ở đầu `public/data.js`, rồi push.

Sửa file `.gs` sau này thì vào Triển khai > Quản lý các tùy chọn triển khai > sửa > Phiên bản mới, địa chỉ sẽ giữ nguyên. Đổi PIN thì chỉ cần sửa thuộc tính tập lệnh.

Mỗi trận chỉ nên có một người chấm: nếu hai máy cùng chấm một trận thì điểm gửi sau sẽ thắng.

## Nhập tỉ số thẳng trong sheet

Vẫn dùng được khi cần sửa tay. Đừng sửa trận đang có trọng tài chấm, vì lần chạm tiếp theo sẽ ghi đè.


| Lúc | Làm gì | Web hiện |
|---|---|---|
| Bắt đầu trận | Nhập điểm hai bên ở "Tỉ số", ví dụ 0 và 0 | Đang đánh |
| Trong trận | Sửa hai ô điểm | Tỉ số mới |
| Hết trận | Tick "Check" | Kết quả, đội thắng được 3 điểm |

- Cách này không tự ghi giờ. Cần thì gõ vào cột "Bắt đầu", "Kết thúc", dạng 19:05.
- Tick khi hai bên bằng điểm hoặc chưa có tỉ số thì web chưa tính là xong.
- Web không dùng hai cột "Điểm", vì công thức ở đó cho Bảng B 3 điểm cả khi trận chưa đánh.
- Đổi tên, đổi cặp, thêm người thoải mái. Đừng đổi tên các cột ở dòng đầu, và giữ dấu " – " giữa hai tên trong một cặp.
- Sheet phải để "Bất kỳ ai có đường liên kết: Người xem". Ai được quyền sửa sheet thì sửa được tỉ số trên web.

## Chạy thử trên máy

    python -m http.server 4174 -d public

Mở http://localhost:4174. Kiểm tra phần tính điểm: `node --test`

## Đưa lên Render

Đẩy repo lên GitHub. Trên Render chọn New > Blueprint rồi chọn repo; `render.yaml` đã khai báo sẵn. Mỗi lần push, Render tự cập nhật.

Đổi sang sheet khác: sửa `SHEET` và `GID` ở đầu `public/data.js`.
