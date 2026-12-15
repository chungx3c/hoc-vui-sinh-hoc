# Học Vui Sinh Học PRO — bộ khung giao diện 0.1

Đây là bộ khung giao diện PRO được bổ sung theo hướng **nâng cấp từng bước, không thay thế hoặc xóa kho học liệu đang hoạt động**.

## Xem thử

Sau khi GitHub Pages cập nhật, mở:

`https://chungx3c.github.io/hoc-vui-sinh-hoc/pro/`

Có thể chạy trực tiếp bằng máy chủ tĩnh bất kỳ. Không cần npm hoặc bước build.

## Cấu trúc

- `index.html`: khung ứng dụng, menu và các khu vực tổng quan.
- `assets/css/pro.css`: giao diện responsive.
- `assets/js/app.js`: điều hướng và trạng thái các phân hệ.

## Trạng thái hiện tại

- Đã có: khung giao diện, điều hướng, tổng quan lộ trình, liên kết quay lại kho học liệu/trò chơi cũ.
- Chưa có: xác thực, hồ sơ học sinh thực, tài khoản giáo viên, quản lý lớp, bài kiểm tra tập trung, bảng xếp hạng thật, Firebase và quản trị tập trung.
- Không sử dụng dữ liệu mẫu để giả lập điểm số hoặc số lượng người học.
- Không yêu cầu người học nhập mật khẩu trong bản xem thử.

## Nguyên tắc nâng cấp

1. Giữ nguyên phiên bản hiện tại tại thư mục gốc cho đến khi các chức năng mới được kiểm thử.
2. Tách trò chơi và dữ liệu thành module riêng; không sao chép hoặc viết lại ngân hàng câu hỏi khi chưa đối chiếu.
3. Chuẩn hóa mô hình dữ liệu và quy tắc quyền trước khi kết nối Firebase.
4. Chỉ chuyển dữ liệu cục bộ lên máy chủ khi có cơ chế đồng ý, xác thực và bảo vệ dữ liệu phù hợp.

## Module trò chơi

- `assets/js/games/matching-controller.js`: bộ điều khiển ghép cặp và ô chữ được tách khỏi tệp legacy; vẫn dùng classic script để tương thích các nút `onclick` hiện tại.


- `assets/js/games/matching-data.js`: dữ liệu trò chơi ghép cặp và ô chữ, được nạp trước `legacy-app.js`.
- Bộ điều khiển và trạng thái chơi vẫn dùng chung trong `legacy-app.js` để bảo toàn luồng hiện tại; chưa tách bộ điều khiển thành ES modules.
- Câu hỏi ghép cặp/ô chữ được chuyển nguyên cấu trúc dữ liệu, không thay nội dung.

## Kế hoạch tiếp theo

- Giai đoạn 1: hoàn thiện khung PRO và tách từng trò chơi khỏi tệp HTML lớn.
- Giai đoạn 2: chuẩn hóa học liệu, câu hỏi và kết quả.
- Giai đoạn 3: thiết kế tài khoản, vai trò và quản lý lớp.
- Giai đoạn 4: tích hợp Firebase Authentication/Firestore, bảo mật và thống kê.

Bộ khung này chưa được nối vào trang chủ đang phát hành; việc đưa PRO thành trang mặc định cần kiểm thử và phê duyệt riêng.
