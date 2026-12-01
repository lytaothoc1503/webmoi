---
name: phan-cong
description: Chia việc theo lane trước khi sửa file Nhà của An, để các agent Cursor không đụng cùng một file. Dùng khi sắp viết mã, khi người dùng nêu một việc, hoặc khi có nhiều agent.
---

# Phân công trước khi sửa

1. Chạy `node scripts/phan-cong.js giao "<việc của người dùng>"`.
2. Nhận đúng lane của đợt 1: `node scripts/phan-cong.js nhan --lane <id> --agent cursor --viec "mô tả ngắn"`.
3. Nếu lệnh từ chối, dừng. Không sửa file của lane đang khóa.
4. Chỉ sửa file mà lệnh `nhan` in ra. Sửa JS thì chỉ đổi đúng dòng `?v=` ở HTML lane khác.
5. Xong thì `node scripts/kiem-tra.js`, rồi `node scripts/phan-cong.js tra --lane <id> --agent cursor`.

Một agent Cursor chỉ giữ một lane. Giao diện, phiếu và quản trị được giao cho các agent khác nhau cùng lúc vì không chung file.
