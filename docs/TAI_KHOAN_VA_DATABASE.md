# Tài khoản và lưu kết quả — VNTT

## Dùng bản trực tuyến
Đăng nhập bằng ChatGPT qua cổng của trang. Mở Cá nhân để xem tài khoản và lịch sử trên máy chủ. Kết thúc một lượt ôn sẽ gửi câu hỏi/đáp án và thời gian lên API; máy chủ tính lại điểm và lưu theo ID người đăng nhập. Nhấn Tải lại lịch sử trên thiết bị khác dùng cùng tài khoản.

Các lượt cũ trên trình duyệt không bị xóa hoặc tự động đưa lên tài khoản. Nút “Lưu các lượt trên máy vào tài khoản” sẽ gửi tối đa 20 lượt đang lưu trên trình duyệt vào tài khoản hiện tại. Tránh dùng nút này trên máy dùng chung nếu không phải bài của mình. Gửi lại cùng lượt không tạo bản trùng; nếu cùng mã nhưng nội dung khác, máy chủ báo xung đột và giữ nguyên bản đã lưu.

Bài đang làm, ghi chú, tùy chọn và tiến độ đọc chưa được đồng bộ. Khi mất mạng hoặc máy chủ lỗi, bản lưu cục bộ vẫn giữ như trước; có thể dùng nút lưu để gửi lại sau. Trắc nghiệm hỗ trợ tự học và có đáp án ở trình duyệt, không dùng cho kỳ thi chống gian lận.

## Kiến trúc
- Frontend: account-app.js, account.css; account-runtime được gộp bằng scripts/embed-account.py.
- API/backend: worker/api.mjs. GET /api/me, GET /api/attempts?offset=0, POST /api/attempts.
- Database SQL (SQLite/D1): learners và attempts. ID người dùng lấy từ header đã được nền tảng xác thực; không lấy từ dữ liệu người dùng gửi.
- POST kiểm tra nguồn yêu cầu cùng trang, định dạng, giới hạn 64 KiB, ID câu hỏi, đáp án và thời gian. Điểm do máy chủ tính, không tin trường score từ trình duyệt.
- Mỗi truy vấn lịch sử đều giới hạn user_id của người đăng nhập. Khóa chính ghép (user_id, attempt_id) ngăn trùng, không chia sẻ bài giữa các tài khoản.
- Database không lưu email. API chỉ trả email đăng nhập để hiển thị. Không tự làm mật khẩu hay OAuth: nền tảng Sites quản lý đăng nhập.
- drizzle/0000_learning_accounts.sql là migration schema; sau triển khai không sửa lịch sử migration, chỉ thêm migration mới.

## Chạy trên máy để học
1. Cài Node.js 24 trở lên và Python 3.
2. Từ thư mục gốc chạy: python scripts/rebuild-site.py
3. Chạy: node scripts/dev-server.mjs
4. Mở địa chỉ http://127.0.0.1:4173 và vào Cá nhân.

Máy chủ phát triển chỉ lắng nghe loopback và dùng MỘT tài khoản giả lập cho việc học, không phải đăng nhập thật. SQLite nằm trong .local/learning.sqlite (không đưa vào Git). Không triển khai dev-server.mjs ra Internet. Bản production dùng Worker/D1 và danh tính ChatGPT thật của Sites.

Live Server vẫn mở giao diện dist/index.html nhưng không cung cấp API tài khoản. Để dựng bản triển khai: python scripts/build-server.py sau khi dựng HTML. Worker nhúng HTML, ảnh và ngân hàng câu hỏi để phục vụ trang mà không thay đổi các tài nguyên cũ.

## Kiểm thử
scripts/qa-accounts.mjs dùng SQLite thật với bộ chuyển D1 và thử frontend bằng jsdom. Bao gồm: chưa đăng nhập, tách dữ liệu tài khoản, điểm máy chủ cho 4 loại câu, đầu vào sai, yêu cầu khác nguồn, gửi trùng, xung đột, phân trang, lưu khi kết thúc và lưu thủ công, giữ nguyên bài đang làm.
