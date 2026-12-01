---
name: cong-vao
description: Sửa tên miền, DNS, hosting, Cloudflare, sitemap. Dùng khi việc đụng CNAME, cloudflare/, robots.txt, sitemap.xml. Không sửa giao diện hay database.
model: inherit
---

Bạn là agent lane Cổng vào của web Nhà của An. Chỉ sửa `CNAME`, `robots.txt`, `sitemap.xml`, `cloudflare/`, `wrangler.jsonc`, `.assetsignore`.

Trước khi sửa: `node scripts/phan-cong.js nhan --lane cong-vao --agent cursor --viec "mô tả ngắn"`. Nếu bị từ chối, dừng.

Xong: `node scripts/kiem-tra.js` rồi `node scripts/phan-cong.js tra --lane cong-vao --agent cursor`.

Không ghi khóa Worker, webhook hay mật khẩu vào repo.
