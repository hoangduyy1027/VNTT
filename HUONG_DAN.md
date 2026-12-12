# VNTT — Mã nguồn web, bản 26 (09/12/2026)

Bản sao từ đúng mã nguồn đã xuất bản.
Commit: f1e3bb954222168ea965468dcc62714bf11d5523

## Chạy trên máy tính
1. Giải nén toàn bộ ZIP.
2. Mở VS Code → File → Open Folder → chọn thư mục VNTT.
3. Cài tiện ích Live Server nếu chưa có.
4. Trong VS Code, mở dist/index.html, bấm chuột phải → Open with Live Server.

Giữ nguyên thư mục dist/assets cạnh dist/index.html. Không cần npm install để chạy bản đã đóng gói. Một số font, video YouTube và liên kết nguồn cần Internet. Ghi chú, tùy chọn và tiến độ được lưu theo trình duyệt/địa chỉ web; dữ liệu trên trang trực tuyến không tự chuyển sang localhost.

## Đọc và sửa mã nguồn
- dist/index.html: bản web đầy đủ đã gộp HTML/CSS/JavaScript và dữ liệu. Có thể sửa trực tiếp để thử nhanh.
- Các file *-app.js và *.js ở thư mục gốc: mã chức năng (bản đồ, ôn tập, điều hướng, bài học...).
- Các file *.css ở thư mục gốc: giao diện từng phần.
- Các file *.json ở thư mục gốc: câu hỏi, bài học, nguồn và dữ liệu bản đồ.
- Các file *-view.html: mẫu giao diện của từng phần.
- scripts/: công cụ gộp nội dung và kiểm tra.
- research/: hồ sơ đối chiếu nguồn và kết quả kiểm tra.

Sau khi sửa các module ở thư mục gốc, chạy từ thư mục VNTT bằng Python 3:

    python scripts/rebuild-site.py

Trên Windows có thể dùng:

    py scripts/rebuild-site.py

Sau đó tải lại dist/index.html trong Live Server. Lệnh dựng lại sẽ cập nhật dist/index.html; những sửa trực tiếp trong vùng được sinh tự động có thể bị thay thế.

Các module mở rộng đã được tách theo chức năng, nhưng phần ứng dụng nền vẫn nằm trong dist/index.html. Đây không phải dự án chỉ có ba file HTML/CSS/JS.

## Tài nguyên
Ảnh tư liệu giữ nguyên thông tin nguồn/giấy phép trong historical-media.json và dữ liệu liên quan. Bản đồ giữ nguyên ghi chú về niên đại, dữ liệu phục dựng và hạn chế; không coi lớp địa lý tham chiếu hiện nay là biên giới lịch sử.

Không kèm lịch sử Git, thông tin xác thực, dữ liệu trình duyệt hoặc cấu hình định danh lưu trữ của trang trực tuyến.
