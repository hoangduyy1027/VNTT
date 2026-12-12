# Rà soát và nâng cấp VNTT — 09/12/2026

Đánh giá theo luồng người học: vào web → chọn giai đoạn → đọc và xem tư liệu/bản đồ → tự ôn → tiếp tục sau khi tải lại. Giữ tông giấy ngà–nâu ấm và ngân hàng lịch sử hiện có.

| Vấn đề quan sát được | Mức độ | Đã điều chỉnh |
|---|---|---|
| Một số câu trắc nghiệm có đoạn đọc bị lặp nguyên văn hai lần | Cao | Chỉ dựng đoạn đọc một lần; kiểm tra với lượt học cũ đã lưu. |
| Khung học sâu có chữ sáng trên nền vàng nhạt trong chế độ tối | Cao | Dùng cùng bộ màu giao diện cho nền, chữ, viền và chú thích. Đối chiếu màu thực tế trên trình duyệt sau sửa. |
| Trang ôn tập lặp hai cách chọn giai đoạn, đẩy phạm vi nhỏ và nút bắt đầu xuống quá xa | Vừa | Giữ hộp chọn chính; chuyển sáu thẻ lựa chọn vào mục mở rộng. Mục tiêu/tiến độ của mạch học có thể mở khi cần. |
| Nút “Xem các thời kỳ” mở bài đầu nhưng không mở danh sách | Vừa | Mở đúng danh sách thời kỳ và đưa tiêu điểm bàn phím đến đó. |
| Bảng nguồn của 41 thời kỳ bị dựng lại mỗi lần đổi lớp bản đồ | Vừa | Dựng một lần; giữ các nhóm đang mở. |
| Địa danh đang chọn mất khi đổi một lớp bản đồ không liên quan | Vừa | Giữ lựa chọn nếu địa danh vẫn thuộc lớp hiện có; xóa khi tắt lớp chứa địa danh. |
| Danh sách câu đã chữa chủ yếu phân biệt bằng màu | Vừa | Thêm dấu đúng/sai và thông báo tương ứng cho trình đọc màn hình. |
| Tùy chọn thông báo có thể bấm dù chức năng chưa tồn tại | Vừa | Thay bằng các cài đặt hoạt động thực tế: giao diện, cỡ chữ, ngôn ngữ menu, thẻ gợi ý. |
| Cài đặt bị mất sau khi tải lại | Vừa | Lưu trên trình duyệt; có thông báo đúng trạng thái khi trình duyệt chặn lưu trữ. |
| Chưa có lối bỏ qua menu và một số liên kết trong bài chỉ cuộn mà không chuyển tiêu điểm | Vừa | Thêm “Đến nội dung chính”; chuyển tiêu điểm khi dùng liên kết trong trang. |
| Thẻ gợi ý còn có thể gây phân tâm khi menu nhỏ hoặc hộp tư liệu mở | Vừa | Tạm ẩn trong các tình huống này; giữ cơ chế chu kỳ 5 phút và lượt ôn đang làm. |
| Một số nhãn nhỏ, bảng dài và chuyển động chưa đồng nhất | Thấp | Tăng các nhãn thường dùng, cho ô bảng xuống dòng, tôn trọng tùy chọn giảm chuyển động. |
| Ghi chú thời kỳ cổ dễ bị hiểu là hoàn toàn chưa có bản đồ | Thấp | Ghi rõ thiếu đường ranh lịch sử, phân biệt với nền địa lý và địa điểm có nguồn. |

## Kiểm tra

- Giữ nguyên toàn bộ 487 bản ghi câu hỏi (369 trắc nghiệm hiện dùng và 118 bản ghi cũ phục vụ lịch sử học tập).
- Các luồng chọn một/nhiều thời kỳ của cả 41 bài, tra cứu năm, học theo mạch, chấm bài, ôn lại và giữ lượt dở đều được kiểm tra bằng mã.
- Kiểm tra bản đồ/tư liệu, 60 địa điểm, 15 loại ký hiệu, thẻ gợi ý, bộ lọc, nguồn và hộp xem tư liệu.
- Kiểm tra cài đặt sau tải lại, lưu trữ bị chặn, bàn phím, chọn địa danh và giữ bảng nguồn đang mở.
- Đã quan sát giao diện máy tính trên trình duyệt: tổng quan, cài đặt, chế độ tối, khung ôn tập, chọn thời kỳ và lời giải. Bố cục hẹp được kiểm tra bằng các breakpoint CSS và mô phỏng hành vi; chưa kiểm tra trực quan trên điện thoại thật.
- Quy trình tạo bản web chạy lặp lại cho cùng kết quả; các thay đổi được giữ trong các tệp nguồn tương ứng.

## Giới hạn và các hạng mục lớn hơn

Đây là lượt sửa các vấn đề quan sát được, không phải chứng nhận web không còn lỗi trên mọi thiết bị. Chưa có phép đo hiệu năng trên mạng di động hoặc bộ kiểm tra toàn bộ các trình duyệt.

Bản HTML vẫn khoảng 5,4 MB trước nén, phần lớn là dữ liệu bản đồ để giữ cách dùng bản web tĩnh hiện có. Việc tải dữ liệu theo nhu cầu cần được thực hiện thành một thay đổi kiến trúc riêng, cùng kiểm tra đường dẫn và chế độ dùng file. Lượt này giảm việc dựng DOM lặp lại, chưa tuyên bố đã giảm dung lượng tải ban đầu.

Kết quả học vẫn lưu cục bộ, chưa đồng bộ giữa thiết bị. Video và nguồn bên ngoài có thể thay đổi khả năng truy cập. Các thời kỳ thiếu dữ liệu đường ranh vẫn được thông báo rõ; lượt rà soát giao diện không thay thế việc thẩm định lại toàn bộ kiến thức và hình học lịch sử.
