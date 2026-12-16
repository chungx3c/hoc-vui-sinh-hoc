# Mô hình dữ liệu Học Vui Sinh Học PRO — v1

> Tài liệu thiết kế, chưa phải cấu hình Firebase/Firestore đang chạy. Không ghi dữ liệu học sinh thật vào bản thử nghiệm cục bộ.

## 1. Nguyên tắc nền tảng

1. Mỗi tài khoản có một Firebase Auth UID bất biến; không dùng email làm khóa chính.
2. Vai trò được cấp bởi quản trị viên hoặc quy trình quản trị tin cậy, không lấy từ biểu mẫu đăng ký công khai.
3. Phân quyền phải được kiểm tra ở Firestore Security Rules và Cloud Functions; kiểm tra JavaScript phía trình duyệt chỉ hỗ trợ giao diện, không phải hàng rào bảo mật.
4. Học sinh chỉ nhận nội dung câu hỏi cần thiết. Đáp án đúng, giải thích dành cho giáo viên và điểm chấm phải được bảo vệ.
5. Bài làm và điểm chính thức phải được chấm/ghi bởi backend tin cậy; không tin điểm do trình duyệt gửi lên.
6. Dữ liệu có trường thời gian dùng timestamp UTC; giao diện chuyển sang giờ Việt Nam khi hiển thị.
7. Mọi truy vấn dữ liệu lớp phải giới hạn theo trường/lớp mà tài khoản có quyền truy cập.

## 2. Vai trò

| Vai trò | Phạm vi |
| --- | --- |
| `admin` | Quản trị người dùng, trường, lớp, học liệu, ngân hàng câu hỏi và báo cáo trong phạm vi hệ thống được giao. |
| `teacher` | Quản lý lớp được phân công; tạo, sửa, giao bài; xem kết quả học sinh thuộc lớp mình phụ trách. |
| `student` | Xem học liệu; tham gia lớp; làm bài được giao; xem hồ sơ và kết quả của chính mình. |

Không có vai trò nào được tự nâng cấp từ phía client. Tài khoản mới cần mặc định ở trạng thái chờ/role học sinh theo chính sách vận hành; việc xác nhận giáo viên phải do quản trị viên thực hiện.

## 3. Các collection đề xuất

### `users/{uid}`
- `uid`, `email`, `displayName`, `photoURL`
- `role`: `admin | teacher | student`
- `status`: `pending | active | suspended`
- `schoolId` (nếu triển khai theo trường)
- `createdAt`, `updatedAt`, `lastLoginAt`

Không cho người dùng tự ghi `role`, `status` hoặc `schoolId` tuỳ ý. Email xác thực lấy từ Firebase Auth, không tin email tự nhập.

### `schools/{schoolId}`
- `name`, `code`, `status`, `createdAt`
- `adminUids[]` (hoặc dùng collection liên kết nếu danh sách lớn)

### `classes/{classId}`
- `schoolId`, `name`, `grade`, `academicYear`
- `teacherUids[]`, `status`, `createdBy`
- `createdAt`, `updatedAt`

### `classes/{classId}/members/{uid}`
- `uid`, `role`: `student | teacher`
- `joinedAt`, `status`
- Thành viên chỉ được thêm bởi giáo viên có quyền với lớp, quản trị viên hoặc quy trình tham gia bằng mã được backend xác thực.

### `questions/{questionId}`
- `grade`, `topic`, `question`, `options[]`
- `correctIndex`, `explanation`
- `difficulty`, `cognitiveLevel` (để null đến khi được chuyên môn xác nhận)
- `status`: `draft | published | archived`
- `version`, `createdBy`, `updatedAt`

Bộ 183 câu hỏi hiện tại là dữ liệu nguồn để nhập sau khi rà soát. Không tự gán độ khó/cấp độ tư duy.

### `assignments/{assignmentId}`
- `classId`, `teacherUid`, `title`, `instructions`
- `durationMinutes`, `opensAt`, `dueAt`, `status`: `draft | scheduled | published | closed`
- `questionCount`, `createdAt`, `updatedAt`

### `assignments/{assignmentId}/items/{itemId}`
- Bản chụp đề được phép gửi cho học sinh: `questionId`, `position`, `prompt`, `options[]`, `questionVersion`
- Không chứa `correctIndex` hoặc `explanation` trong tài liệu học sinh được đọc.

### `assignments/{assignmentId}/answerKeys/{itemId}`
- `correctIndex`, `explanation`
- Chỉ giáo viên được phân công và quản trị viên có quyền đọc; học sinh không được đọc collection này.

### `attempts/{attemptId}`
- `assignmentId`, `classId`, `studentUid`
- `status`: `in_progress | submitted | graded`
- `startedAt`, `submittedAt`, `gradedAt`
- `score`, `maxScore`, `correctCount`, `totalCount`
- Điểm và trường chấm chỉ được backend/Cloud Function ghi.

### `attempts/{attemptId}/responses/{itemId}`
- `selectedIndex`, `answeredAt`
- Học sinh chỉ được ghi câu trả lời của chính mình khi lượt làm bài còn mở; không được ghi điểm hoặc đáp án đúng.

### `auditLogs/{logId}`
- `actorUid`, `action`, `resourceType`, `resourceId`, `createdAt`
- Chỉ backend tin cậy được ghi; dùng cho thay đổi vai trò, lớp, bài giao và điểm.

## 4. Luồng giao bài và làm bài

1. Giáo viên đã xác thực tạo bản nháp; backend kiểm tra giáo viên phụ trách lớp.
2. Khi xuất bản, backend chụp nội dung câu hỏi và đáp án theo phiên bản; tách đề học sinh khỏi answer key.
3. Học sinh được kiểm tra trạng thái thành viên lớp và thời gian mở bài trước khi bắt đầu.
4. Backend tạo attempt gắn với `studentUid`; một học sinh không thể mạo danh UID khác.
5. Học sinh gửi lựa chọn; backend kiểm tra attempt còn hiệu lực, câu hỏi thuộc đề và lựa chọn hợp lệ.
6. Khi nộp hoặc hết giờ, backend chấm bằng answer key riêng, ghi điểm và trạng thái; học sinh chỉ đọc kết quả của chính mình.
7. Giáo viên chỉ xem thống kê các lớp mình phụ trách; admin xem trong phạm vi được cấp.

## 5. Quy tắc bảo mật cần triển khai trước khi mở Firebase

- Mặc định deny; chỉ mở từng thao tác đã xác định.
- Kiểm tra `request.auth != null`, trạng thái tài khoản, vai trò và quan hệ thành viên lớp.
- Không cho client tự ghi role, status, teacherUids, score, correctIndex hoặc audit log.
- Học sinh chỉ đọc/sửa hồ sơ giới hạn của chính mình; không đọc hồ sơ học sinh khác.
- Giáo viên chỉ đọc/ghi lớp, bài giao và kết quả có quan hệ phân công hợp lệ.
- Không công khai mã tham gia dạng rõ trong collection có thể đọc công khai; mã cần ngẫu nhiên, có hạn dùng/giới hạn thử và được xác minh phía server.
- Không nhúng Firebase Admin SDK credentials hoặc bí mật máy chủ trong JavaScript frontend.
- Dùng App Check, giới hạn tốc độ và nhật ký sự kiện cho các luồng nhạy cảm.
- Có chính sách lưu trữ/xóa dữ liệu học sinh, thông báo minh bạch và quy trình đồng ý phù hợp trước khi thu thập dữ liệu thật.

### Phác thảo Firestore Rules (không dùng trực tiếp)

Đây là checklist logic, không phải file rules hoàn chỉnh:
- `users/{uid}`: đọc hồ sơ của mình; cập nhật trường profile được cho phép; role/status chỉ backend/admin.
- `classes/{classId}`: chỉ thành viên hoặc admin được đọc; teacher được phân công mới được cập nhật.
- `members/{uid}`: chỉ thành viên liên quan và teacher/admin được phép đọc; thay đổi membership qua backend.
- `assignments`: học sinh thành viên lớp đọc bài đã publish; teacher phụ trách tạo/sửa bài.
- `items`: học sinh đọc đề đã publish, không đọc answerKeys.
- `answerKeys`: teacher phụ trách/admin đọc; mọi client học sinh bị từ chối.
- `attempts`: học sinh chỉ đọc lượt của mình; teacher phụ trách lớp đọc lượt của lớp; score chỉ backend ghi.
- `responses`: học sinh chỉ ghi câu trả lời trong attempt của mình; backend xác nhận và khóa sau khi nộp.

## 6. Chỉ mục và truy vấn dự kiến

- Bài giao: `classId + status + dueAt`
- Lớp của giáo viên: `teacherUids array-contains + status`
- Thành viên của học sinh: tra cứu `classes/{classId}/members/{uid}` theo class đã biết hoặc duy trì danh sách lớp tham gia có kiểm soát.
- Kết quả lớp: `classId + assignmentId + submittedAt`
- Lịch sử học sinh: `studentUid + submittedAt desc`

Tạo composite indexes theo truy vấn thực tế sau khi có dữ liệu thử nghiệm; không tạo chỉ mục dư thừa ngay từ đầu.

## 7. Lộ trình tích hợp

1. Chốt mô hình và vai trò (tài liệu này).
2. Viết Firestore Rules hoàn chỉnh và kiểm thử bằng Firebase Emulator Suite.
3. Thiết lập Firebase Authentication, xác minh email và quy trình duyệt giáo viên.
4. Tạo Cloud Functions cho mã tham gia, xuất bản bài, bắt đầu/nộp bài và chấm điểm.
5. Chuyển dữ liệu câu hỏi sau khi kiểm tra trùng lặp, nội dung và quyền sử dụng.
6. Chạy thử bằng tài khoản giả lập, không dùng dữ liệu học sinh thật trước khi kiểm tra bảo mật và quy trình bảo vệ dữ liệu.
