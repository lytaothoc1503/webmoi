# Quy tắc cho Codex, ChatGPT và VS Code

Web Nhà của An (https://nhacuaantaxua.com/). Đọc thêm `CLAUDE.md`. File này chỉ nói cách chia việc để nhiều agent không sửa trùng file.

## Trước khi sửa

1. `git pull --rebase`
2. `node scripts/phan-cong.js giao "mô tả việc"`
3. Nhận đúng một lane của đợt 1. Một agent chỉ giữ một lane: `node scripts/phan-cong.js nhan --lane <id> --agent <tên> --viec "..."`
4. Commit riêng `docs/agents/khoa-viec.json` và push trước khi sửa file khác.
5. Chỉ sửa file của lane đó. Lane đang khóa thì dừng.
6. Xong: `node scripts/kiem-tra.js`, rồi `node scripts/phan-cong.js tra --lane <id> --agent <tên>`.

Tên agent: `cursor`, `codex`, `chatgpt`, `claude`, `copilot`, `chu-nha`.

## Lane

| Lane | Phần trên sơ đồ web | File |
| --- | --- | --- |
| `may-chu` | Backend, API, Database | `supabase/` |
| `noi-dung` | Dữ liệu trang đọc | `data.js`, `config.js`, `images/` |
| `giao-dien` | Frontend khách | `index.html`, `app.js`, `account.js`, `i18n.js`, CSS/JS hiệu ứng, trang chính sách và săn mây |
| `phieu` | Phiếu, biểu mẫu | `phieu.js`, `phieu.html`, `bieu-mau.js`, `fuli8386.html` |
| `quan-tri` | Màn hình nhà | `admin.html`, `auth.html`, `admin-auth.js`, `ai-tro-ly.js` |
| `cong-vao` | Domain, DNS, Hosting, SSL, CDN | `CNAME`, `cloudflare/`, `sitemap.xml`, `robots.txt` |
| `kiem-tra` | Công cụ | `scripts/`, `docs/`, hướng dẫn |

Việc chạm nhiều lane thì làm lần lượt: máy chủ → nội dung → giao diện / phiếu / quản trị (ba lane này được làm song song vì không chung file) → cổng vào → kiểm tra.

Sửa file JS thì được đổi đúng dòng `?v=` của file đó trong HTML lane khác. Không sửa chữ hay bố cục của HTML đó.

## Cấm

- Không bịa đối soát ngân hàng tự động.
- Không bán tour có hướng dẫn viên.
- Số tài khoản chỉ hiện ở đơn còn chờ thanh toán.
- Không ghi mật khẩu, khóa bí mật, mã đơn, tên khách hay số điện thoại vào repo.
- Chuỗi đưa vào `innerHTML` phải qua `esc()`.
- Chữ Việt mới trên trang khách phải có bản Anh trong `i18n.js`.

## Pull request

Thêm đúng một dòng `Lane: <id>` vào mô tả PR, ví dụ `Lane: kiem-tra`. Bước kiểm tra trên GitHub đối chiếu các file thay đổi với sơ đồ lane ở nhánh đích. File chưa có lane cũng báo lỗi. HTML thuộc lane khác chỉ được đổi giá trị `?v=` của thẻ script trỏ đến đúng file JS đã sửa trong lane của PR.

## Trong Cursor

Mở thư mục repo bằng Cursor. Để mô hình ở **Auto** (Settings → Models). Agent viết mã nhận một lane. Agent `ra-soat` chỉ đọc. Hook từ chối sửa file khi lane chưa được `cursor` nhận.

## Chạy ở đâu

- Máy tính, VS Code: cài tiện ích Codex (`openai.chatgpt`). Codex đọc file này.
- Chrome: mở ChatGPT, dán mẫu `docs/agents/mau-chia-se-chatgpt.md` (hoặc `node scripts/phan-cong.js chia-se "việc cần thêm ý"`) để ChatGPT đọc và thêm ý. Codex trên repo thì đọc file này.
