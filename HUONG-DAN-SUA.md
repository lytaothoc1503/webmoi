# Hướng dẫn sửa web nhanh (dành cho chủ nhà)

Mọi nội dung nằm ở **`data.js`** (giá, mô tả, món ăn, ảnh). Liên hệ và ngân hàng nằm ở **`config.js`**.
Sửa xong và lưu lên GitHub thì sau 1-3 phút web tự cập nhật.

## Trước khi sửa
Trên VS Code gõ (PowerShell): `git pull --rebase`. Trên điện thoại (github.dev) cũng làm bước này trước khi sửa.

## Việc hay làm
| Muốn làm | Sửa ở đâu |
| --- | --- |
| Đổi giá phòng | `data.js`, mục `rooms`, ô `price` (số tiền, ví dụ `850000`) |
| Đổi giá tour hoặc dịch vụ | `data.js`, mục `tours` hoặc `services`, ô `price` (`0` = hiện "Liên hệ") |
| Thêm món ăn, đồ uống | `data.js`, mục `dining` (có dòng mẫu, bỏ dấu `//` rồi sửa tên và giá) |
| Thêm ảnh | Bỏ ảnh vào thư mục `images/`, rồi ghi `'images/ten-anh.jpg'` ở ô `image_url` |
| Thêm ảnh khách hàng | `data.js`, mục `coffee`, ô `guestPhotos` |
| Đổi giờ mở cửa, thông tin quán | `data.js`, mục `coffee`, ô `facts` |
| Điền tài khoản ngân hàng (hiện mã QR) | `config.js`, mục `bank`: tên ngân hàng, mã BIN, số tài khoản, chủ tài khoản. Nội dung QR chỉ tạo khi khách bấm "Tạo mã QR đặt phòng" |
| Điền email nhận đơn | `config.js`, ô `email` trong `contacts` |

## Gửi ChatGPT để thêm ý
Mở file `docs/agents/mau-chia-se-chatgpt.md`, copy khối trong khung, dán vào ChatGPT. Muốn nói việc cụ thể thì sửa dòng "Việc chủ nhà muốn bạn xem" trước khi dán. ChatGPT chỉ thêm ý, chưa sửa web.

## Mở bằng Cursor
Cài Cursor trên máy tính từ [cursor.com](https://cursor.com), rồi File → Open Folder và chọn thư mục repo này. Trong ô chat của Agent, nói việc cần làm. Cursor tự chia phần: mỗi agent một lane, agent rà soát chỉ đọc. Mục Models để **Auto**.

## Khi nhờ nhiều AI cùng sửa
Mỗi AI một việc, không đụng cùng một file. Trong VS Code: Ctrl+Shift+P > Tasks: Run Task > "Giao việc cho Agent", gõ việc cần làm (ví dụ `sửa giá phòng trên trang chủ`). Máy sẽ nói AI nào sửa file nào. Cài thêm tiện ích Codex (gợi ý sẵn) nếu muốn ChatGPT sửa ngay trong VS Code. Trên Chrome, mở ChatGPT và làm theo file `AGENTS.md`.

## Lưu ý để web không lỗi
- Giữ nguyên dấu nháy `'`, dấu phẩy `,` ở cuối mỗi dòng và các ngoặc `{ }` `[ ]`.
- Số tiền viết liền, không có dấu chấm: `850000`, không viết `850.000`.
- Không ghi mật khẩu hay khóa bí mật vào file nào.
- Không hiện ngày "cập nhật" lên web.
- Sau khi lưu, tab **Actions** trên GitHub báo xanh là ổn. Báo đỏ thì nhắn lại, sẽ có người sửa giúp.
