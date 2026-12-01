---
name: ra-soat
description: Rà soát mã vừa sửa trên web Nhà của An trước khi báo xong. Dùng sau khi viết mã, khi người dùng hỏi rà soát, hoặc trước khi commit.
---

# Rà soát

Đọc diff, không sửa file. Kiểm tra:

- Mỗi file thuộc đúng một lane trong `docs/agents/phan-cong.json`.
- Không có mật khẩu, khóa bí mật, mã đơn, tên khách, số điện thoại.
- Không có câu nói web tự đối soát ngân hàng.
- `toursBookable` vẫn false.
- Chuỗi chèn vào `innerHTML` đi qua `esc()`.
- Chữ Việt mới trên trang khách có bản Anh trong `i18n.js`.
- File JS vừa sửa đã đổi `?v=` ở HTML nạp file đó.
- `node scripts/kiem-tra.js` đạt.

Báo ngắn bằng tiếng Việt: đạt hay chưa, và chỗ cần sửa.
