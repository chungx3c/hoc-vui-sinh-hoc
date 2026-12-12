# Kho game Sinh học THPT

Trang học liệu có giao diện responsive, bộ lọc lớp 10–12, tìm kiếm, trò chơi trắc nghiệm và mục lục chương/bài tham khảo cho bộ Kết nối tri thức. Câu hỏi hiện có được biên soạn riêng, có giải thích đáp án. Lượt chơi xáo trộn thứ tự câu hỏi trong bài; tiến độ hoàn thành lưu trên thiết bị.

## Đưa lên Google Sites

Google Sites không chạy JavaScript từ một tệp HTML được nhúng trực tiếp. Trước tiên hãy lưu trữ thư mục này ở máy chủ web HTTPS tĩnh, chẳng hạn GitHub Pages hoặc hosting của trường, sau đó chọn **Chèn → Nhúng → URL** trong Google Sites, dán URL trang game, chỉnh khung và xuất bản.

Có thể dùng iframe sau khi thay bằng URL đã host:

```html
<iframe src="https://TEN-MIEN-CUA-BAN/kho-sinh-hoc/" width="100%" height="1100" style="border:0;border-radius:16px" title="Kho game Sinh học THPT"></iframe>
```

## Tài khoản và kết quả

Bản HTML tĩnh không kết nối tài khoản Google, không lưu kết quả tập trung giữa các thiết bị và không tự gửi email. Không thu mật khẩu Gmail trong trang. Muốn bật Google Sign-In, bảng điểm dùng chung và gửi kết quả qua email, cần triển khai OAuth với Google Identity Services, backend (ví dụ Firebase Authentication/Firestore) và dịch vụ gửi thư. Phải cấu hình dự án Google, miền được phép và chính sách dữ liệu học sinh trước khi phát hành; bản hiện tại chưa gửi hoặc tải dữ liệu người học lên máy chủ.

## Nguồn tham khảo mục lục

- [Sinh học 10 Kết nối tri thức – VietJack](https://vietjack.com/sinh-10-kn/trac-nghiem-sinh-hoc-lop-10-ket-noi.jsp)
- [Sinh học 11 Kết nối tri thức – VietJack](https://vietjack.com/sinh-11-kn/trac-nghiem-sinh-hoc-lop-11-ket-noi.jsp)
- [Sinh học 12 Kết nối tri thức – VietJack](https://vietjack.com/sinh-hoc-12-kn/trac-nghiem-sinh-hoc-lop-12.jsp)

Mục lục dùng để tham khảo và điều hướng chủ đề. Câu hỏi trong game được biên soạn riêng, không sao chép nguyên ngân hàng câu hỏi của nguồn.

