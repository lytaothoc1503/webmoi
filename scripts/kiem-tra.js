// Kiểm tra nhanh trước khi web lên mạng. Chạy: node scripts/kiem-tra.js
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const root = path.join(__dirname, '..');
const loi = [];
const bao = (m) => loi.push(m);

// 1. Cú pháp các file JavaScript
for (const f of ['config.js', 'data.js', 'app.js', 'account.js', 'i18n.js', 'admin-auth.js', 'phieu.js', 'bieu-mau.js', 'ai-tro-ly.js', 'scripts/phan-cong.js', 'scripts/hook-cursor.js']) {
  try { cp.execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); }
  catch (e) { bao(`${f}: sai cú pháp JavaScript. ${String(e.stderr || e.message).split('\n').slice(0, 3).join(' ')}`); }
}

// 2. Nạp config.js và data.js
const sb = { window: {} };
vm.createContext(sb);
try { vm.runInContext(fs.readFileSync(path.join(root, 'config.js'), 'utf8'), sb); } catch (e) { bao('config.js không chạy được: ' + e.message); }
try { vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), sb); } catch (e) { bao('data.js không chạy được: ' + e.message); }
const D = sb.window.SITE_DATA, S = sb.window.SITE;

if (D) {
  // 3. Ảnh trong data.js phải có file thật
  const anh = [];
  for (const k of ['rooms', 'tours', 'services', 'gallery', 'hero', 'news']) for (const it of D[k] || []) if (it.image_url) anh.push([k, it.name || it.caption || it.title, it.image_url]);
  for (const [k, ten, u] of anh) if (!/^https?:/.test(u) && !fs.existsSync(path.join(root, u))) bao(`data.js (${k} - ${ten}): thiếu file ảnh ${u}`);
  // 4. Cờ "mẫu" phải tắt, và không có chữ "mẫu" trong nội dung hiển thị
  for (const c of ['catalogIsSample', 'storyIsSample', 'policyIsSample']) if (D[c] !== false) bao(`data.js: ${c} phải là false`);
  const chu = [];
  (function duyet(v) { if (typeof v === 'string') chu.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(duyet); })(D);
  for (const s of chu) if (/\bmẫu\b/i.test(s)) bao(`data.js: nội dung hiển thị còn chữ "mẫu": ${s.slice(0, 60)}`);
  // 5. Dữ liệu phòng/tour phải có tên và giá hợp lệ
  for (const k of ['rooms', 'tours']) for (const it of D[k] || []) {
    if (!it.name) bao(`data.js (${k}): có mục thiếu tên`);
    if (!Number.isFinite(Number(it.price)) || Number(it.price) < 0) bao(`data.js (${k} - ${it.name}): giá không hợp lệ`);
  }
}

// 6. Không để khóa bí mật trong file web
const quet = ['index.html', 'app.js', 'account.js', 'config.js', 'data.js', 'admin.html', 'auth.html', 'phieu.html', 'admin-auth.js', 'chinh-sach.html', 'fuli8386.html', 'bieu-mau.js'];
for (const f of quet) {
  // bỏ các dòng ghi chú (//...) để lời nhắc "đừng dán service_role" không bị coi là lỗi
  const t = fs.readFileSync(path.join(root, f), 'utf8').split('\n').filter((d) => !/^\s*(\/\/|\/\*|\*|<!--)/.test(d)).join('\n');
  if (/service_role/i.test(t)) bao(`${f}: có chữ service_role (khóa bí mật không được nằm trong web)`);
  if (/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./.test(t)) bao(`${f}: có chuỗi giống khóa JWT`);
  if (/TURNSTILE_SECRET\s*[:=]\s*['"][^'"]+/.test(t)) bao(`${f}: có Turnstile Secret`);
}
if (S && S.socialLogin && (S.socialLogin.facebook || S.socialLogin.google)) console.log('Lưu ý: socialLogin đang bật. Hãy chắc nhà cung cấp đã cấu hình trong Supabase.');

// 7. Cổng 9Pay: không hard-code khóa, và chữ ký khớp mẫu
for (const f of ['supabase/functions/ninepay-payment/index.ts', 'supabase/functions/ninepay-payment/sign.js']) {
  const t = fs.readFileSync(path.join(root, f), 'utf8');
  if (/NINEPAY_(SECRET|CHECKSUM|MERCHANT)_KEY\s*=\s*['"][^'"]+['"]/.test(t)) bao(`${f}: có khóa 9Pay ghi cứng`);
  if (/secretKey\s*=\s*['"][^'"]+['"]/.test(t)) bao(`${f}: có secretKey ghi cứng`);
}
{
  const t = fs.readFileSync(path.join(root, 'supabase/functions/ninepay-payment/index.ts'), 'utf8');
  if (!t.includes('corsFor') || !t.includes('../_shared/cors.ts')) bao('ninepay-payment: thiếu corsFor từ _shared/cors.ts');
  if (/Access-Control-Allow-Origin["'\s:]*\*/.test(t)) bao('ninepay-payment: còn CORS *');
  const m120 = fs.readFileSync(path.join(root, 'supabase/migrations/20261112000000_ninepay_payments.sql'), 'utf8');
  if (/DROP\s+FUNCTION\s+IF\s+EXISTS\s+public\.track_booking/i.test(m120) || /CREATE\s+FUNCTION\s+public\.track_booking/i.test(m120)) {
    bao('20261112000000: không được DROP/CREATE track_booking (giữ lớp che PII ở 20261116010000)');
  }
  const m200 = fs.readFileSync(path.join(root, 'supabase/migrations/20261116020000_track_booking_ninepay.sql'), 'utf8');
  if (!m200.includes('mask_person_name') || !m200.includes('pay_state')) bao('20261116020000: thiếu che PII hoặc cột pay_*');
}
try { cp.execFileSync(process.execPath, [path.join(root, 'scripts/test-ninepay.mjs')], { stdio: 'pipe' }); }
catch (e) { bao('test-ninepay: ' + String(e.stdout || e.stderr || e.message).split('\n').slice(0, 8).join(' ')); }

if (loi.length) { console.error('KIỂM TRA THẤT BẠI (' + loi.length + ' lỗi):\n- ' + loi.join('\n- ')); process.exit(1); }
if (!require('./kiem-tra-gia.js').run()) process.exit(1);
if (!require('./phan-cong.js').tuKiem()) process.exit(1);
console.log('Kiểm tra đạt: cú pháp, ảnh, cờ "mẫu", dữ liệu, khóa bí mật, sơ đồ lane đều ổn.');
