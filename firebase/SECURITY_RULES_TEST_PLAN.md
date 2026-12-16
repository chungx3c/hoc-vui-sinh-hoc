# Kiểm thử Firestore Security Rules — v1

> Tài liệu và rules draft phục vụ rà soát. Chưa kết nối Firebase project, chưa chạy Emulator Suite và tuyệt đối chưa deploy.

## Phạm vi và giả định

- File rules: firebase/firestore.rules.
- Tài khoản phải đăng nhập Firebase Authentication và có users/{uid} do backend tạo với status: "active".
- Quyền admin dựa trên custom claim request.auth.token.admin == true; claim chỉ được cấp bằng Admin SDK ở môi trường tin cậy.
- Giáo viên phải có users/{uid}.role == "teacher", UID nằm trong classes/{classId}.teacherUids và hồ sơ active.
- Học sinh phải có membership classes/{classId}/members/{uid} với status: "active".
- Tạo tài khoản, cấp vai trò, membership, lớp, bài giao, attempt, chấm điểm và audit log đều backend-only trong bản rules hạn chế này.
- Rules ưu tiên deny an toàn. Giáo viên chưa thể tạo/sửa bài trực tiếp từ client; cần Cloud Functions trước khi bật workflow đó.

## Bộ dữ liệu giả lập tối thiểu

Seed bằng withSecurityRulesDisabled trong test setup:

- users/admin-1: role admin, status active.
- users/teacher-1: role teacher, status active.
- users/student-1 và users/student-2: role student, status active.
- classes/class-a: teacherUids ["teacher-1"].
- classes/class-a/members/student-1: status active, role student.
- classes/class-a/members/teacher-1: status active, role teacher.
- assignments/assign-a: classId class-a, teacherUid teacher-1, status published.
- assignments/assign-a/items/item-1: prompt/options, không có đáp án.
- assignments/assign-a/answerKeys/item-1: correctIndex và explanation.
- attempts/attempt-a: assignmentId assign-a, classId class-a, studentUid student-1, status in_progress.
- attempts/attempt-a/responses/item-1: selectedIndex và answeredAt.

## Ma trận kiểm thử bắt buộc

| ID | Danh tính | Thao tác | Kết quả mong đợi |
| --- | --- | --- | --- |
| R01 | Chưa đăng nhập | Đọc dữ liệu riêng tư | DENY |
| R02 | Student active | Đọc hồ sơ của mình | ALLOW |
| R03 | Student active | Đọc hồ sơ student-2 | DENY |
| R04 | Student active | Sửa displayName hợp lệ | ALLOW |
| R05 | Student active | Sửa role/status/schoolId | DENY |
| R06 | Student active | Đọc lớp class-a khi là member active | ALLOW |
| R07 | Student không phải member | Đọc class-a | DENY |
| R08 | Teacher active được phân công | Đọc lớp và answer key | ALLOW |
| R09 | Teacher không phụ trách | Đọc lớp hoặc answer key | DENY |
| R10 | Student member | Đọc assignment published và item | ALLOW |
| R11 | Student member | Đọc assignment draft hoặc answerKeys | DENY |
| R12 | Student owner | Đọc attempt của mình | ALLOW |
| R13 | Student khác | Đọc attempt của student-1 | DENY |
| R14 | Teacher được phân công | Đọc attempt lớp mình | ALLOW |
| R15 | Student owner, attempt in_progress | Tạo/cập nhật response hợp lệ | ALLOW |
| R16 | Student owner | Ghi score/correctIndex hoặc field thừa | DENY |
| R17 | Student owner | Ghi response sau khi attempt submitted | DENY |
| R18 | Client bất kỳ | Tạo attempt / sửa score / đổi status | DENY |
| R19 | Client bất kỳ | Ghi audit log / đổi membership / đổi role | DENY |
| R20 | Admin có custom claim | Đọc dữ liệu quản trị | ALLOW; ghi tài nguyên backend-only vẫn DENY |
| R21 | Student active | Đọc questions/{questionId} trong ngân hàng gốc | DENY; ngân hàng gốc có thể chứa đáp án/giải thích |

## Cách chạy khi đã cài Firebase Emulator

1. Cài Firebase CLI và dependencies test trong môi trường phát triển riêng.
2. Khai báo Firestore Emulator trong cấu hình test; không trỏ tới project production.
3. Dùng @firebase/rules-unit-testing để nạp file rules này.
4. Seed dữ liệu giả lập bằng withSecurityRulesDisabled.
5. Viết test tương ứng R01–R20 bằng assertSucceeds / assertFails.
6. Chạy suite trên Emulator, lưu log và xử lý mọi test fail trước khi review rules.
7. Bổ sung test cho dữ liệu thiếu field, UID không tồn tại, membership suspended, assignment sai classId và response index ngoài số lựa chọn thực tế.

## Giới hạn cần xử lý trước khi phát hành

- Rules không xác minh hạn nộp đáng tin cậy chỉ bằng client timestamp. Cloud Function phải kiểm tra thời gian server, trạng thái assignment và attempt.
- Response hiện kiểm tra index trong khoảng 0–20; backend phải kiểm tra theo số lựa chọn thực tế.
- Cấu trúc teacherUids và members cần được duy trì nhất quán bởi backend.
- Cần rà soát giới hạn truy vấn, composite indexes, App Check, rate limiting và chính sách dữ liệu học sinh.
- Cần kiểm thử Emulator và review độc lập trước khi nạp vào bất kỳ Firebase project nào.
- Không deploy file này trực tiếp. Đây là bản khởi đầu hạn chế quyền, không phải chứng nhận an toàn.
