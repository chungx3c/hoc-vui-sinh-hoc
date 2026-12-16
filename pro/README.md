# Học Vui Sinh Học PRO — bộ khung giao diện 0.2

Đây là bộ khung giao diện PRO được bổ sung theo hướng **nâng cấp từng bước, không thay thế hoặc xóa kho học liệu đang hoạt động**.

## Xem thử

Sau khi GitHub Pages cập nhật, mở:

`https://chungx3c.github.io/hoc-vui-sinh-hoc/pro/`

Có thể chạy trực tiếp bằng máy chủ tĩnh bất kỳ. Không cần npm hoặc bước build.

## Cấu trúc

- `index.html`: khung ứng dụng, menu và các khu vực tổng quan.
- `assets/css/pro.css`: giao diện responsive.
- `assets/js/app.js`: điều hướng và trạng thái các phân hệ.
- `assets/js/exam-core.mjs`: logic thuần cho đảo câu, chọn câu, tính điểm và tạo kết quả; tách riêng để kiểm thử tự động.
- `assets/js/permissions.mjs`: ma trận vai trò và các hàm kiểm tra quyền ở mức giao diện; không thay thế Firebase Security Rules.
- `docs/data-model-v1.md`: mô hình dữ liệu, vai trò, luồng giao bài/làm bài và checklist bảo mật Firestore.

## Trạng thái hiện tại

- Đã có: khung giao diện, điều hướng, tổng quan lộ trình, liên kết quay lại kho học liệu/trò chơi cũ.
- Đã có bản thử nghiệm: tạo đề ngẫu nhiên theo lớp/chủ đề, làm bài có đếm giờ, chấm điểm, giải thích và lịch sử cục bộ.
- Đã có bản nháp: giáo viên có thể soạn đề theo lớp/chủ đề, đặt thời lượng/hạn hoàn thành, xem trước, lưu JSON và quản lý tối đa 100 bản nháp cục bộ.
- Chưa có: xác thực, hồ sơ học sinh thực, tài khoản giáo viên, quản lý lớp trực tuyến, giao bài tập trung, mã tham gia, thu bài, bảng xếp hạng thật, Firebase và quản trị tập trung.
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
- `assets/js/games/question-bank.js`: ngân hàng câu hỏi theo chủ đề Sinh học, giữ nguyên cấu trúc mảng câu hỏi bốn thành phần.
- `assets/js/games/catalog-data.js`: danh mục chương trình học và dữ liệu trò chơi; ghép dữ liệu ngân hàng câu hỏi, tạo bộ câu hỏi tổng hợp cho trò chơi câu cá và nối các trò chơi ghép cặp/ô chữ.
- `assets/js/games/question-schema.js`: tạo bản ghi câu hỏi chuẩn hóa có mã định danh ổn định, lớp, chủ đề, lựa chọn, đáp án và giải thích; mức độ khó/cấp độ tư duy được để trống chờ rà soát chuyên môn, không tự gán.
- `assets/js/games/fishing-controller.js`: bộ điều khiển trò chơi câu cá, gồm cảnh hồ, phát hiện cá chạm lưỡi câu, câu hỏi và xử lý trả lời; được nạp trước `legacy-app.js`.
- `assets/js/games/quiz-controller.js`: bộ điều khiển câu hỏi trắc nghiệm, hiển thị câu hỏi, xử lý đáp án và chuyển câu; được nạp trước `legacy-app.js`.
- Các controller vẫn dùng classic script và chia sẻ trạng thái/hàm tiện ích toàn cục với `legacy-app.js` để bảo toàn các nút `onclick` và luồng hiện tại; chưa chuyển sang ES modules.
- Phần lưu kết quả cuối lượt câu cá vẫn ở `legacy-app.js` vì dùng chung hồ sơ, tiến độ và lịch sử.
- Câu hỏi ghép cặp/ô chữ được chuyển nguyên cấu trúc dữ liệu, không thay nội dung.

## Kiểm tra kỹ thuật hiện tại

- Đã kiểm tra cú pháp JavaScript cho các tệp legacy và các module dữ liệu/controller; tất cả đều phân tích cú pháp thành công.
- Danh mục chương trình học và dữ liệu trò chơi đã được tách sang `catalog-data.js`; `legacy-app.js` chỉ giữ phần hiển thị, hồ sơ, điều phối phiên chơi và lưu kết quả.
- Đã khởi tạo thử module ngân hàng câu hỏi độc lập: 12 nhóm chủ đề, tổng cộng 147 câu hỏi; cấu trúc câu hỏi và chỉ số đáp án đúng đều hợp lệ theo kiểm tra dữ liệu.
- Đã kiểm tra thứ tự nạp các script trong `index.html` và xác nhận các hàm điều khiển trò chơi được định nghĩa duy nhất trong module tương ứng.
- Đã chuẩn hóa dữ liệu câu hỏi thành các bản ghi có ID ổn định và metadata lớp/chủ đề; giữ nguyên dữ liệu nguồn legacy. Phân loại mức độ khó và cấp độ tư duy chưa được tự động suy đoán.
- Đây là kiểm tra tĩnh và kiểm tra cấu trúc dữ liệu trong môi trường JavaScript; chưa thay thế kiểm thử tương tác thực tế trên trình duyệt.

## Bộ tạo đề kiểm tra (bản thử nghiệm)

- `pro/assets/js/exam-builder.js`: tạo đề ngẫu nhiên theo lớp/chủ đề, số câu và thời gian; làm bài, đếm ngược, chấm điểm, giải thích đáp án, in kết quả và lưu lịch sử cục bộ.
- PRO nạp các module dữ liệu hiện có từ thư mục gốc; không nhân bản ngân hàng câu hỏi.
- Kết quả dùng `localStorage` trên trình duyệt hiện tại, chưa đồng bộ, chưa có xác thực hoặc chức năng giáo viên giao bài trực tuyến. Không dùng dữ liệu này làm điểm chính thức.
- Câu hỏi được lấy từ ngân hàng hiện có; các trường độ khó/cấp độ tư duy chưa được phân loại.

## Soạn bài giao cho giáo viên (bản thử nghiệm)

- `assets/js/teacher-assignments.js`: tạo và quản lý bản nháp bài kiểm tra; chọn lớp, chủ đề, số câu, thời lượng, hạn hoàn thành; xem trước đáp án và xuất bản sao JSON.
- Bản nháp lưu tại `localStorage` trên trình duyệt hiện tại. Đây chưa phải chức năng giao bài trực tuyến: không có mã tham gia, danh sách học sinh, đồng bộ thiết bị, thu bài hoặc chấm bài tập trung.
- JSON xuất ra chứa đáp án và giải thích; chỉ dùng làm bản lưu cho giáo viên, không gửi trực tiếp cho học sinh.

## Kiểm thử tự động bộ tạo đề

- `tests/exam-core.test.mjs` dùng test runner tích hợp của Node.js, không cần cài thư viện bên ngoài.
- Bao phủ đảo câu không làm thay đổi dữ liệu nguồn, giới hạn số câu, định dạng đồng hồ, tính điểm, đáp án không hợp lệ và trạng thái tự nộp khi hết giờ.
- Chạy tại thư mục gốc bằng lệnh: `node --test tests/exam-core.test.mjs`.
- Đây là kiểm thử logic độc lập; chưa thay thế kiểm thử giao diện trên Chrome.

## Mô hình dữ liệu và phân quyền (thiết kế v1)

- Định nghĩa ba vai trò `admin`, `teacher`, `student` cùng quyền tương ứng.
- Mô hình hóa users, schools, classes, memberships, questions, assignments, assignment items, answer keys, attempts, responses và audit logs.
- Tách dữ liệu đề học sinh khỏi đáp án/giải thích; điểm chính thức chỉ được backend tin cậy ghi.
- `permissions.mjs` chỉ hỗ trợ ẩn/hiện và kiểm tra luồng giao diện. Không dùng nó để bảo vệ dữ liệu; phải có Firestore Security Rules và Cloud Functions kiểm soát ở server.
- Chưa cấu hình Firebase, chưa thu thập dữ liệu học sinh và chưa triển khai tài khoản thật.

## Kiểm thử quyền giao diện

- `tests/permissions.test.mjs` kiểm tra ma trận vai trò, quyền quản lý lớp, phạm vi xem bài làm và quyền chỉnh điểm.
- Chạy bằng: `node --test tests/permissions.test.mjs`.
- Đây là kiểm thử logic phía client, không phải kiểm thử bảo mật Firebase.

## Kế hoạch tiếp theo

- Giai đoạn 1: tiếp tục tách phần dữ liệu và kiểm thử tương tác cả năm trò chơi; chưa thay đổi trang đang phát hành.
- Giai đoạn 2: xây dựng công cụ tạo đề kiểm tra từ ngân hàng câu hỏi chuẩn hóa; tiếp tục bổ sung phân loại độ khó/cấp độ tư duy sau khi rà soát nội dung.
- Giai đoạn 3: hoàn thiện Firestore Security Rules và kiểm thử bằng Firebase Emulator; sau đó mới xây luồng tài khoản, vai trò, lớp và giao bài trực tuyến.
- Giai đoạn 4: tích hợp Firebase Authentication/Firestore, bảo mật và thống kê.

Bộ PRO vẫn là trang thử nghiệm riêng, chưa được nối vào trang chủ đang phát hành; việc đưa PRO thành trang mặc định cần kiểm thử và phê duyệt riêng.
