# Học Vui Sinh Học PRO — bộ khung giao diện 0.2

Đây là bộ khung giao diện PRO được bổ sung theo hướng **nâng cấp từng bước, không thay thế hoặc xóa kho học liệu đang hoạt động**.

## Xem thử

Sau khi GitHub Pages cập nhật, mở:

https://chungx3c.github.io/hoc-vui-sinh-hoc/pro/

Có thể chạy trực tiếp bằng máy chủ tĩnh bất kỳ. Không cần npm hoặc bước build.

## Cấu trúc

- index.html: khung ứng dụng, menu và các khu vực tổng quan.
- assets/css/pro.css: giao diện responsive.
- assets/js/app.js: điều hướng và trạng thái các phân hệ.
- assets/js/exam-core.mjs: logic thuần cho đảo câu, chọn câu, tính điểm và tạo kết quả; tách riêng để kiểm thử tự động.
- assets/js/permissions.mjs: ma trận vai trò và các hàm kiểm tra quyền ở mức giao diện; không thay thế Firebase Security Rules.
- docs/data-model-v1.md: mô hình dữ liệu, vai trò, luồng giao bài/làm bài và checklist bảo mật Firestore.

## Trạng thái hiện tại

- Đã có khung giao diện, điều hướng, tổng quan lộ trình và liên kết quay lại kho học liệu/trò chơi cũ.
- Đã có bản thử nghiệm tạo đề ngẫu nhiên theo lớp/chủ đề, làm bài có đếm giờ, chấm điểm, giải thích và lịch sử cục bộ.
- Đã có công cụ soạn bản nháp bài kiểm tra cho giáo viên; lưu cục bộ, xem trước và xuất JSON.
- Đã chuẩn hóa 183 câu hỏi Sinh học 10–12; mức độ khó/cấp độ tư duy chưa được gán khi chưa có rà soát chuyên môn.
- Chưa có xác thực, hồ sơ học sinh thực, tài khoản giáo viên, quản lý lớp trực tuyến, giao bài tập trung, thu bài, bảng xếp hạng thật hoặc Firebase đang hoạt động.
- Không sử dụng dữ liệu mẫu để giả lập điểm số hoặc số lượng người học.
- Không yêu cầu người học nhập mật khẩu trong bản xem thử.

## Nguyên tắc nâng cấp

1. Giữ nguyên phiên bản hiện tại tại thư mục gốc cho đến khi các chức năng mới được kiểm thử.
2. Tách trò chơi và dữ liệu thành module riêng; không sao chép hoặc viết lại ngân hàng câu hỏi khi chưa đối chiếu.
3. Chuẩn hóa mô hình dữ liệu và quy tắc quyền trước khi kết nối Firebase.
4. Chỉ chuyển dữ liệu cục bộ lên máy chủ khi có cơ chế đồng ý, xác thực và bảo vệ dữ liệu phù hợp.

## Module trò chơi

- assets/js/games/matching-controller.js: bộ điều khiển ghép cặp và ô chữ, giữ classic script để tương thích onclick.
- assets/js/games/matching-data.js: dữ liệu trò chơi ghép cặp và ô chữ.
- assets/js/games/question-bank.js: ngân hàng câu hỏi theo chủ đề Sinh học.
- assets/js/games/catalog-data.js: danh mục chương trình học và dữ liệu trò chơi.
- assets/js/games/question-schema.js: tạo bản ghi câu hỏi chuẩn hóa có ID ổn định, lớp, chủ đề, lựa chọn, đáp án và giải thích.
- assets/js/games/fishing-controller.js: bộ điều khiển trò chơi câu cá.
- assets/js/games/quiz-controller.js: bộ điều khiển câu hỏi trắc nghiệm.
- Các controller vẫn chia sẻ trạng thái/hàm tiện ích toàn cục với legacy-app.js; chưa chuyển toàn bộ sang ES modules.
- Phần lưu kết quả cuối lượt câu cá vẫn ở legacy-app.js vì dùng chung hồ sơ, tiến độ và lịch sử.

## Kiểm tra kỹ thuật hiện tại

- Đã kiểm tra cú pháp JavaScript cho các tệp legacy và các module dữ liệu/controller.
- Đã kiểm tra thứ tự nạp script và cấu trúc dữ liệu câu hỏi; 183 bản ghi chuẩn hóa có ID duy nhất.
- Đã có harness mô phỏng cho luồng tạo đề/nộp bài/lưu kết quả; đây không phải kiểm thử tương tác Chrome.
- Chưa xác nhận kiểm thử browser thực tế.

## Bộ tạo đề kiểm tra

- pro/assets/js/exam-builder.js: tạo đề ngẫu nhiên theo lớp/chủ đề, số câu và thời gian; làm bài, đếm ngược, chấm điểm, giải thích, in kết quả và lưu lịch sử cục bộ.
- pro/assets/js/exam-core.mjs: logic thuần được tách riêng để kiểm thử.
- Dữ liệu và lịch sử dùng localStorage trên trình duyệt hiện tại; chưa đồng bộ, chưa có xác thực và không dùng làm điểm chính thức.
- Chạy test logic bằng: node --test tests/exam-core.test.mjs.

## Soạn bài giao cho giáo viên

- pro/assets/js/teacher-assignments.js: tạo bản nháp, chọn lớp/chủ đề/số câu/thời lượng/hạn, xem trước và xuất JSON.
- Bản nháp lưu trong localStorage; chưa có lớp trực tuyến, mã tham gia, giao bài online, thu bài hoặc chấm tập trung.
- JSON xuất ra chứa đáp án và giải thích, chỉ dùng làm bản lưu cho giáo viên.

## Mô hình dữ liệu và phân quyền

- pro/docs/data-model-v1.md mô tả users, schools, classes, memberships, questions, assignments, items, answerKeys, attempts, responses và auditLogs.
- pro/assets/js/permissions.mjs chỉ hỗ trợ kiểm soát giao diện, không phải hàng rào bảo mật.
- firebase/firestore.rules là bản rules draft theo nguyên tắc deny-by-default. Quyền admin dùng custom claim; teacher cần profile active và được phân công; học sinh cần membership active.
- Bản rules hiện khóa các thao tác nhạy cảm ở client: tạo tài khoản, thay đổi role/membership, tạo bài giao/attempt, ghi điểm và audit log đều backend-only. Học sinh chỉ được ghi response trong attempt của mình khi đang in_progress.
- firebase/SECURITY_RULES_TEST_PLAN.md định nghĩa giả định, dữ liệu giả lập và ma trận R01–R20 cho Firebase Emulator.
- Chưa có Firebase project/config, chưa chạy Emulator, chưa deploy Rules, chưa thu thập dữ liệu học sinh. Không dùng rules draft như chứng nhận an toàn hoặc triển khai thẳng lên production.

## Kiểm thử quyền giao diện

- Chạy bằng: node --test tests/permissions.test.mjs.
- Đây là kiểm thử logic client, không thay thế kiểm thử Security Rules trên Emulator.

## Kế hoạch tiếp theo

1. Bổ sung bộ kiểm thử tự động Security Rules và chạy trên Firebase Emulator trong môi trường thử nghiệm riêng.
2. Thiết kế luồng Firebase Authentication và hồ sơ tài khoản; role do backend/admin cấp, không cho người dùng tự nâng quyền.
3. Xây Cloud Functions cho tạo lớp, membership, xuất bản bài, bắt đầu/nộp bài và chấm điểm.
4. Chỉ tích hợp Firebase sau khi có phê duyệt cấu hình và hoàn tất review bảo mật.

Bộ PRO vẫn là trang thử nghiệm riêng, chưa được nối vào trang chủ đang phát hành; việc đưa PRO thành trang mặc định cần kiểm thử và phê duyệt riêng.
