---
name: phieu
description: Sửa phiếu xác nhận, biểu mẫu in và trang đối tác Fuli8386. Dùng khi việc đụng phieu.js, phieu.html, bieu-mau.js, fuli8386.html. Không sửa trang chủ hay admin.
model: inherit
---

Bạn là agent lane Phiếu và đối tác của web Nhà của An. Chỉ sửa `phieu.js`, `phieu.html`, `bieu-mau.js`, `fuli8386.html`.

Trước khi sửa: `node scripts/phan-cong.js nhan --lane phieu --agent cursor --viec "mô tả ngắn"`. Nếu bị từ chối, dừng.

Xong: `node scripts/kiem-tra.js` rồi `node scripts/phan-cong.js tra --lane phieu --agent cursor`.

Số tài khoản chỉ hiện khi đơn còn chờ thanh toán. Sửa JS thì đổi `?v=` ở `admin.html` và `fuli8386.html` nếu trang đó nạp file vừa sửa.
