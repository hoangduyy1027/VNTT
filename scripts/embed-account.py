from pathlib import Path
import re
r=Path(__file__).resolve().parents[1];p=r/'dist/index.html';h=p.read_text()
for tag,attr,file in [('style','account-styles','account.css'),('script','account-runtime','account-app.js')]:
 block=f'<{tag} id="{attr}">\n'+(r/file).read_text()+f'\n</{tag}>'
 if f'id="{attr}"' in h:h=re.sub(rf'<{tag} id="{attr}">[\s\S]*?</{tag}>',lambda _:block,h)
 else:h=h.replace('</head>' if tag=='style' else '</body>',block+'\n'+('</head>' if tag=='style' else '</body>'))
h=h.replace('Kết quả chưa đồng bộ giữa các thiết bị; có thể mất khi xóa dữ liệu trình duyệt.','Mở phần Tài khoản để xem lịch sử trên máy chủ hoặc lưu các lượt cũ; bản lưu trên máy có thể mất khi xóa dữ liệu trình duyệt.')
h=h.replace('Kết quả và lượt đang làm được lưu trên trình duyệt này; chưa đồng bộ giữa các thiết bị.','Bài đang làm lưu trên trình duyệt; lượt hoàn thành được gửi lên tài khoản khi có kết nối. Xem trạng thái trong Cá nhân.')
p.write_text(h)
