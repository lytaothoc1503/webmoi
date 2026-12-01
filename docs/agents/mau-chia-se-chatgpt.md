# Mẫu gửi ChatGPT (copy toàn bộ phần trong khung)

Dán nguyên khối dưới đây vào ChatGPT. ChatGPT đọc rồi thêm ý, chưa sửa code.

```
Bạn là ChatGPT. Hãy đọc mẫu này rồi THÊM Ý cho web Nhà của An. Chưa viết code. Chưa bịa giá, món, ảnh hay giờ mở cửa.

## Nhà
Nhà của An Homestay Tà Xùa (Bắc Yên, Sơn La): https://nhacuaantaxua.com/
Chủ nhà là hộ kinh doanh cá thể. Web tĩnh HTML/CSS/JS trên GitHub Pages, qua Cloudflare. Đơn và tài khoản nằm trên Supabase. Một hạng phòng. Khách đặt trên web, chuyển khoản, nhà tự xem sao kê rồi xác nhận. Web có tiếng Việt và tiếng Anh.

## Luồng một lượt khách
Người dùng nhập tên miền → Domain → DNS → Hosting (GitHub Pages) → Frontend tải trang → Khách bấm đặt phòng hoặc tra cứu → Frontend gọi Supabase → Backend (RLS hoặc Edge Function) → Database → trả kết quả → Frontend hiện lên màn hình.

## Bảy phần, mỗi ý chỉ thuộc một phần
1. may-chu: supabase/ (bảng, quyền, hàm đăng ký).
2. noi-dung: data.js, config.js, images/ (giá, chữ, ảnh, liên hệ).
3. giao-dien: index.html, app.js, account.js, i18n.js, CSS và hiệu ứng (trang khách).
4. phieu: phieu.js, phieu.html, bieu-mau.js, fuli8386.html (phiếu và trang đối tác).
5. quan-tri: admin.html, auth.html, admin-auth.js, ai-tro-ly.js (trang nhà).
6. cong-vao: CNAME, cloudflare/, sitemap, robots (tên miền, DNS, hosting).
7. kiem-tra: scripts/, docs/, hướng dẫn.

Ba phần giao-dien, phieu, quan-tri không chung file nên làm song song được. Phần máy chủ và nội dung làm trước phần màn hình.

## Cấm
- Không bịa hệ thống tự đối soát ngân hàng. Nhà tự xem sao kê.
- Không bán tour có hướng dẫn viên. Không dùng chữ "tour trọn gói".
- Không đề xuất ghi mật khẩu, khóa bí mật, mã đơn, tên khách hay số điện thoại vào file web.
- Số tài khoản chỉ được nói tới ở đơn còn chờ thanh toán.
- Ý chưa có số liệu thật thì ghi "đề xuất, chờ chủ nhà chốt".
- Không lấy ảnh hay tên của nhà khác.

## Việc chủ nhà muốn bạn xem
{{VIEC}}

## Cách trả lời
Viết tiếng Việt có dấu. Với mỗi ý, ghi đúng 4 dòng:
- Tên ý:
- Phần: (một trong may-chu, noi-dung, giao-dien, phieu, quan-tri, cong-vao, kiem-tra)
- Vì sao hợp với nhà:
- Cần chủ nhà chốt: (có hoặc không; nếu có thì hỏi một câu có/không)

Tối đa 7 ý, mỗi phần không quá một ý. Ý quan trọng cho khách đặt phòng xếp trước.
```
