/* Nhà của An Homestay Tà Xùa — logic trang chủ */
const S = window.SITE, D = window.SITE_DATA, C = S.contacts;

// Đo lượt xem bằng Cloudflare Web Analytics (không cookie). Chỉ chạy khi config.js có analyticsToken.
(function () { const t = S.analyticsToken; if (!t || !/^[a-f0-9]{32}$/i.test(t)) return; if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return; const s = document.createElement('script'); s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.setAttribute('data-cf-beacon', JSON.stringify({ token: t })); document.head.appendChild(s); })();
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^(https?:\/\/|images\/|\.\/)/.test(u || '') ? u : '');
const money = (n) => (Number(n) > 0 ? Number(n).toLocaleString('vi-VN') + ' đ' : 'Liên hệ');
const db = S.supabase.url && S.supabase.anonKey && window.supabase ? window.supabase.createClient(S.supabase.url, S.supabase.anonKey) : null;

let roomsData = [], toursData = [], currentItem = { name: '', price: 0 }, pending = null;

/* ===== THÔNG TIN THƯƠNG HIỆU ===== */
document.querySelectorAll('[data-site]').forEach((el) => (el.textContent = S[el.dataset.site] || ''));

/* ===== LIÊN HỆ (để trống = "Đang cập nhật") ===== */
const CONTACTS = [['facebook', 'Facebook', 'f', 'btn-fb'], ['phone', 'Gọi điện', '📞', 'btn-call'], ['email', 'Gmail', '✉', 'btn-mail']];
function chref(k) {
  const v = (C[k] || '').trim();
  if (!v) return '';
  return k === 'phone' ? 'tel:' + v.replace(/[^\d+]/g, '') : k === 'email' ? 'mailto:' + v : v;
}
function cval(k) { const v = (C[k] || '').trim(); return !v ? 'Đang cập nhật' : k === 'facebook' ? 'Fanpage Nhà của An' : k === 'zalo' ? 'Chat Zalo' : v; }
function contactList() { return CONTACTS.filter(([k]) => !(S.hideEmptyContacts && !chref(k))); }
function renderContacts() {
  $('floating-tools').innerHTML = contactList().map(([k, label, icon, cls]) => {
    const h = chref(k);
    return h ? `<a href="${esc(h)}" ${k === 'phone' || k === 'email' ? '' : 'target="_blank" rel="noopener"'} class="tool-btn ${cls}" title="${label}">${icon}</a>`
      : `<span class="tool-btn ${cls} is-empty" title="${label}: đang cập nhật" onclick="toast('${label}: thông tin đang được cập nhật')">${icon}</span>`;
  }).join('');
  $('contact-cards').innerHTML = contactList().map(([k, label, icon, cls]) => {
    const h = chref(k);
    return `<${h ? 'a href="' + esc(h) + '"' + (k === 'phone' || k === 'email' ? '' : ' target="_blank" rel="noopener"') : 'div'} class="contact-card ${h ? '' : 'is-empty'}"><span class="cc-icon ${cls}">${icon}</span><span><strong>${label}</strong><small>${esc(cval(k))}</small></span></${h ? 'a' : 'div'}>`;
  }).join('');
  $('topbar-links').innerHTML = contactList().filter(([k]) => chref(k)).map(([k, l]) => `<a href="${esc(chref(k))}" ${k === 'phone' || k === 'email' ? '' : 'target="_blank" rel="noopener"'}>${l}</a>`).join('');
  $('footer-contacts').innerHTML = contactList().map(([k, l]) => `<p>${l}: ${chref(k) ? `<a href="${esc(chref(k))}" ${k === 'phone' || k === 'email' ? '' : 'target="_blank" rel="noopener"'} style="color:#ffd2a6;text-decoration:underline">${esc(k === 'facebook' ? 'Nhà của An' : k === 'zalo' ? 'Chat Zalo' : C[k])}</a>` : '<span style="opacity:.7">Đang cập nhật</span>'}</p>`).join('');
}
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ===== MENU + TÊN MỤC TRÊN TAB/THANH ĐỊA CHỈ ===== */
const SECTIONS = [['trang-chu', 'Trang Chủ'], ['gioi-thieu', 'Giới Thiệu'], ['kham-pha', 'Khám Phá'], ['bang-gia', 'Bảng Giá'], ['hang-phong', 'Homestay'], ['coffee', 'Coffee'], ['tin-du-lich', 'Tin Tà Xùa'], ['tour-ta-xua', 'Trải Nghiệm'], ['thu-vien', 'Thư Viện'], ['khach-noi', 'Khách Nói'], ['faq', 'FAQ'], ['tra-cuu-don', 'Tra Cứu Đơn'], ['dich-vu', 'Dịch Vụ Thêm'], ['lien-he', 'Liên Hệ']];
const LEGACY = { home: 'trang-chu', about: 'gioi-thieu', rooms: 'hang-phong', tours: 'tour-ta-xua', gallery: 'thu-vien', reviews: 'khach-noi', track: 'tra-cuu-don', services: 'dich-vu' };
let currentSec = '';
const NAV_MORE = ['gioi-thieu', 'tin-du-lich', 'thu-vien', 'dich-vu', 'khach-noi', 'faq', 'tra-cuu-don', 'lien-he']; // gom vào menu "Thêm" trên máy tính
function closeNavMore(except) { document.querySelectorAll('.nav-more.open').forEach((li) => { if (li === except) return; li.classList.remove('open'); li.querySelector('.nav-more-btn').setAttribute('aria-expanded', 'false'); }); }
function toggleNavMore(e) { e.stopPropagation(); const li = e.currentTarget.parentElement; closeNavMore(li); const o = li.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); }
document.addEventListener('click', () => closeNavMore());
function visibleSections() { return SECTIONS.filter(([id]) => $(id) && !$(id).hidden).sort((x, y) => ($(x[0]).compareDocumentPosition($(y[0])) & 4 ? -1 : 1)); } // luôn theo thứ tự trên trang
function buildNav() {
  const vs = visibleSections();
  const main = vs.filter(([id]) => id !== 'trang-chu' && !NAV_MORE.includes(id)), more = vs.filter(([id]) => NAV_MORE.includes(id));
  const svc = D.services || [];
  const svcMenu = svc.length ? `<li class="nav-more"><a href="javascript:void(0)" class="nav-more-btn" role="button" aria-haspopup="true" aria-expanded="false" onclick="toggleNavMore(event)">Dịch Vụ <span class="caret">▾</span></a><ul class="nav-dropdown">${svc.map((s, i) => `<li><a href="javascript:void(0)" onclick="openInfo('s', ${i})">${esc(s.icon || '')} ${esc(s.name)}</a></li>`).join('')}</ul></li>` : '';
  const links = main.map(([id, l]) => `<li><a href="#${id}" data-sec="${id}">${l}</a></li>`).join('') + svcMenu
    + (more.length ? `<li class="nav-more"><a href="javascript:void(0)" class="nav-more-btn" role="button" aria-haspopup="true" aria-expanded="false" onclick="toggleNavMore(event)">Thêm <span class="caret">▾</span></a><ul class="nav-dropdown">${more.map(([id, l]) => `<li><a href="#${id}" data-sec="${id}">${l}</a></li>`).join('')}</ul></li>` : '');
  $('nav-links').innerHTML = links + accountNavHtml() + (C.phone ? `<li><a href="tel:${esc(C.phone)}" class="btn-nav-call">📞 Gọi</a></li>` : '') + `<li><a href="javascript:void(0)" onclick="openBookingModal('', 0)" class="btn-nav-book">Đặt Phòng</a></li>`;
  $('mobile-nav').innerHTML = visibleSections().map(([id, l]) => `<a href="#${id}" data-sec="${id}" onclick="closeMobileNav()">${l}</a>`).join('')
    + (svc.length ? `<span class="mn-h">Dịch Vụ</span>` + svc.map((s, i) => `<a href="javascript:void(0)" class="mn-sub" onclick="closeMobileNav(); openInfo('s', ${i})">${esc(s.icon || '')} ${esc(s.name)}</a>`).join('') : '')
    + (currentUser ? `<a href="javascript:void(0)" onclick="closeMobileNav(); signOutUser()">Đăng xuất</a>` : (db ? `<a href="javascript:void(0)" onclick="closeMobileNav(); openAuthModal()">Đăng nhập / Đăng ký</a>` : ''))
    + `<a href="javascript:void(0)" onclick="closeMobileNav(); openBookingModal('', 0)" style="background: var(--accent-orange); text-align: center;">Đặt Phòng Ngay</a>`;
}
function spy() {
  const vs = visibleSections(); if (!vs.length) return;
  const line = window.innerHeight * 0.35; let cur = vs[0][0];
  for (const [id] of vs) if ($(id).getBoundingClientRect().top <= line) cur = id;
  if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = vs[vs.length - 1][0];
  if (cur === currentSec) return;
  currentSec = cur;
  const label = (SECTIONS.find(([i]) => i === cur) || [])[1];
  document.title = cur === 'trang-chu' ? `${S.name} | ${S.slogan}` : `${label} | ${S.name}`;
  history.replaceState(null, '', '#' + cur);
  document.querySelectorAll('[data-sec]').forEach((a) => a.classList.toggle('active', a.dataset.sec === cur));
  document.querySelectorAll('.nav-more').forEach((li) => li.querySelector('.nav-more-btn').classList.toggle('active', NAV_MORE.includes(cur)));
}
let spyTick = false;
window.addEventListener('scroll', () => document.body.classList.toggle('scrolled', window.scrollY > 600), { passive: true });
window.addEventListener('scroll', () => { if (!spyTick) { spyTick = true; requestAnimationFrame(() => { spy(); spyTick = false; }); } }, { passive: true });
function goHash() {
  let h = location.hash.slice(1);
  if (LEGACY[h]) { h = LEGACY[h]; history.replaceState(null, '', '#' + h); }
  if (h && $(h) && !$(h).hidden) $(h).scrollIntoView();
  currentSec = ''; spy();
}
window.addEventListener('hashchange', goHash);
let userMoved = false;
['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, () => (userMoved = true), { passive: true, once: true }));

/* ===== MENU DI ĐỘNG ===== */
const hamburgerBtn = $('hamburger-btn'), mobileNav = $('mobile-nav'), mobileOverlay = $('mobile-overlay');
mobileNav.inert = true; // ngăn kéo đóng thì không cho Tab vào các liên kết nằm ngoài màn hình
hamburgerBtn.addEventListener('click', () => {
  mobileNav.classList.add('open'); mobileOverlay.classList.add('active'); hamburgerBtn.classList.add('active'); mobileNav.inert = false;
  hamburgerBtn.setAttribute('aria-expanded', 'true'); hamburgerBtn.setAttribute('aria-label', 'Đóng menu');
  const first = mobileNav.querySelector('a'); if (first) first.focus({ preventScroll: true });
});
mobileOverlay.addEventListener('click', () => closeMobileNav());
function closeMobileNav(restoreFocus) {
  const had = mobileNav.classList.contains('open');
  mobileNav.classList.remove('open'); mobileOverlay.classList.remove('active'); hamburgerBtn.classList.remove('active'); mobileNav.inert = true;
  hamburgerBtn.setAttribute('aria-expanded', 'false'); hamburgerBtn.setAttribute('aria-label', 'Mở menu');
  if (restoreFocus === true && had) hamburgerBtn.focus({ preventScroll: true });
}

/* ===== LỐI VÀO QUẢN TRỊ (nhấp 3 lần vào logo). Đăng nhập thật nằm ở auth.html ===== */
let secretClicks = 0, secretTimer = null;
$('admin-logo-trigger').addEventListener('click', () => {
  secretClicks++; clearTimeout(secretTimer); secretTimer = setTimeout(() => (secretClicks = 0), 700);
  if (secretClicks >= 3) { secretClicks = 0; window.location.href = 'auth.html'; }
});

/* ===== TẢI DỮ LIỆU: Supabase nếu có, không thì dùng data.js ===== */
async function getList(table, fallback, flag) {
  if (db) {
    try {
      const cols = table === 'reviews' ? 'id,author_name,author_avatar,rating,content,is_published,sort_order,created_at' : '*'; // không tải booking_code của đánh giá
      const { data, error } = await db.from(table).select(cols).eq(flag, true).order('sort_order');
      if (!error && data && data.length) return data;
    } catch (e) { /* dùng dữ liệu có sẵn */ }
  }
  return fallback || [];
}
// Cài đặt chung (giờ nhận/trả phòng, địa chỉ, liên hệ) — admin sửa trong trang quản trị, bảng site_settings ghi đè
// lên mặc định của config.js nếu có giá trị (giai đoạn 1: không gồm ngân hàng, xem CLAUDE.md). Sửa S/C tại chỗ
// (không gán lại S.contacts) để các biến đã đọc tham chiếu từ đầu (C ở app.js, phieu.js...) vẫn đúng.
async function loadSiteSettings() {
  if (!db) return;
  try {
    const { data, error } = await db.from('site_settings').select('key,value');
    if (error || !data || !data.length) return;
    const v = {};
    data.forEach((r) => { if (r.value != null && String(r.value).trim() !== '') v[r.key] = String(r.value).trim(); });
    if (v.checkin) S.checkin = v.checkin;
    if (v.checkout) S.checkout = v.checkout;
    if (v.address) S.address = v.address;
    if (v.contact_phone) C.phone = v.contact_phone;
    if (v.contact_messenger) C.messenger = v.contact_messenger;
    if (v.contact_facebook) C.facebook = v.contact_facebook;
    if (v.contact_email) C.email = v.contact_email;
    const hero = heroFromSettings(v);
    if (hero.length) window.NCA_HERO = hero;
    document.querySelectorAll('[data-site]').forEach((el) => (el.textContent = S[el.dataset.site] || ''));
    if (window.NCA_refreshHero) window.NCA_refreshHero();
  } catch (e) { /* lỗi mạng thì dùng config.js có sẵn */ }
}
// Slide Hero do admin lưu ở site_settings (hero_1…hero_8). Không có slide đang bật thì web giữ mảng hero trong data.js.
function heroFromSettings(map) {
  const out = [];
  for (let n = 1; n <= 8; n++) {
    const raw = map['hero_' + n];
    if (!raw) continue;
    let o; try { o = JSON.parse(raw); } catch (e) { continue; }
    if (!o || o.on === 0 || !o.i || !/^(images\/|https:\/\/)/.test(o.i)) continue;
    out.push({ image_url: String(o.i), caption: String(o.c || ''), caption_en: String(o.e || '') });
  }
  return out;
}
const img = (u, alt, cls = '') => `<img ${cls ? `class="${cls}"` : ''} src="${esc(safeUrl(u))}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="imgFail(this)" />`;
const rateMoney = (n) => (Number(n) > 0 ? money(n) : 'Liên hệ');
const priceHtml = (n, unit) => (Number(n) > 0 ? `${money(n)} <span style="font-size:12px;color:var(--text-muted);font-weight:normal">${unit}</span>` : '<span style="font-size:15px">Liên hệ báo giá</span>');
const arg = (s) => esc(String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

async function loadRooms() {
  roomsData = await getList('rooms', D.rooms, 'is_active');
  $('rooms-grid').innerHTML = roomsData.map((r) => `
    <div class="room-card" data-price="${Number(r.price) || 0}" onclick="openRoom(${roomsData.indexOf(r)})" style="cursor:pointer">${img(r.image_url, r.name, 'room-thumb')}
      <div class="room-info"><h3 class="room-name">${esc(r.name)}</h3>
        <div class="room-price">${r.rates ? 'Từ ' : ''}${priceHtml(r.price, '/ đêm')}</div>
        ${(r.guests || r.bed || r.view) ? `<div class="room-specs">${[['👥', r.guests], ['🛏️', r.bed], ['🏔️', r.view]].filter((x) => x[1]).map((x) => `<span>${x[0]} ${esc(x[1])}</span>`).join('')}</div>` : ''}
        ${r.rates ? `<div class="room-rates"><span>Thứ 2–5 <b>${esc(rateMoney(r.rates.weekday))}</b></span><span>Thứ 6 và CN <b>${esc(rateMoney(r.rates.friSun))}</b></span><span>Thứ 7 <b>${esc(rateMoney(r.rates.sat))}</b></span></div>` : ''}
        <ul class="room-perks">${(r.perks || []).slice(0, 2).map((p) => `<li>✓ ${esc(p)}</li>`).join('')}</ul>
        ${comboPerPerson() > 0 ? `<a class="room-combo-hint" href="#combo" onclick="event.stopPropagation(); event.preventDefault(); scrollToCombo()"><span>Giá chỉ gồm tiền phòng. Muốn kèm ăn sáng và trà chiều: xem</span> <b>${esc(D.combo.name || 'Combo')}</b></a>` : ''}
        <button class="btn-book-room" onclick="event.stopPropagation(); openBookingModal('${arg(r.name)}', ${Number(r.price) || 0})">Đặt Hạng Phòng Này</button><span class="room-more">Xem chi tiết →</span></div></div>`).join('');
  renderComboCard();
  renderPriceBoard();
}
// Thẻ nổi bật Combo: đọc hoàn toàn từ D.combo + D.services; ẩn hẳn nếu không có combo hoặc giá = 0
function renderComboCard() {
  const el = $('combo'); if (!el) return;
  const blocks = [];
  const per = comboPerPerson(), c = D.combo;
  if (c && per > 0) {
    const items = (c.items || []).map((nm) => (D.services || []).find((x) => x.name === nm)).filter(Boolean);
    blocks.push(`<article class="combo-card"><div class="combo-head"><span class="combo-badge">☁️ Gói nổi bật</span><h3 class="combo-name">${esc(c.name || 'Combo')}</h3></div>
      <ul class="combo-list">${items.map((s) => `<li>✓ <span>${esc(s.name)}</span></li>`).join('')}${c.waterNote ? `<li>✓ <span>${esc(c.waterNote.charAt(0).toUpperCase() + c.waterNote.slice(1))}</span></li>` : ''}</ul>
      <p class="price-miss">Cộng thêm vào tiền phòng, tính theo từng khách, từng đêm. Không gồm xe.</p>
      <div class="combo-foot"><div class="combo-price"><span>Từ</span> <b>${esc(money(per))}</b> <span>/ người / đêm</span></div>
      <button type="button" class="btn-book-room combo-btn" onclick="openBookingWithCombo()">Chọn phòng + combo</button></div></article>`);
  }
  (D.comboMore || []).forEach((x) => {
    const unit = x.unit ? ' <span>' + esc(x.unit) + '</span>' : '';
    const price = Number(x.price) > 0 ? esc(money(x.price)) + unit : 'Liên hệ';
    const wk = Number(x.weekendPrice) > 0 ? `<p class="price-miss">${esc(x.weekendLabel || 'Đêm thứ Sáu và thứ Bảy')}: <b>${esc(money(x.weekendPrice))}</b>${unit}</p>` : '';
    blocks.push(`<article class="combo-card combo-wide"><div class="combo-head"><span class="combo-badge">Gói nhà đang nhận</span><h3 class="combo-name">${esc(x.name || '')}</h3></div>
      <ul class="combo-list">${(x.lines || []).map((l) => `<li>✓ <span>${esc(l)}</span></li>`).join('')}</ul>
      ${wk}${x.note ? `<p class="price-miss">${esc(x.note)}</p>` : ''}
      <div class="combo-foot"><div class="combo-price"><b>${price}</b></div>
      <button type="button" class="btn-book-room combo-btn" onclick="askCombo()">Nhắn nhà về gói này</button></div></article>`);
  });
  if (!blocks.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = blocks.join('');
  el.hidden = false;
  if (location.hash === '#combo' || location.hash === '#bang-gia') scrollToCombo();
}
function renderPriceBoard() {
  const board = $('price-board'); if (!board) return;
  const rooms = (roomsData && roomsData.length) ? roomsData : (D.rooms || []);
  board.innerHTML = rooms.map((r) => {
    const rates = r.rates || null;
    const rows = [];
    if (rates) {
      rows.push(['Thứ 2 – thứ 5', rateMoney(rates.weekday), 'Mỗi đêm, cho 2 khách']);
      rows.push(['Thứ 6 và Chủ nhật', rateMoney(rates.friSun), 'Mỗi đêm, cho 2 khách']);
      rows.push(['Thứ 7', rateMoney(rates.sat), Number(rates.sat) > 0 ? 'Mỗi đêm, cho 2 khách' : 'Nhà chưa gửi giá đêm thứ Bảy']);
      rows.push(['Ngày lễ', rates.holiday > 0 ? money(rates.holiday) : 'Liên hệ', 'Nhà chưa niêm yết giá ngày lễ']);
    } else rows.push(['Giá phòng', Number(r.price) > 0 ? money(r.price) : 'Liên hệ', '']);
    if (Number(r.extraGuestFee) > 0) rows.push(['Khách thứ 3', '+' + money(r.extraGuestFee), 'Mỗi đêm, từ khách thứ 3']);
    return `<article class="price-card">${img(r.image_url, r.name)}<div class="price-body"><h3>${esc(r.name)}</h3>
      <p class="price-guests">${esc(r.guests || '')}${r.bed ? ' · ' + esc(r.bed) : ''}</p>
      <dl class="price-rates">${rows.map((x) => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>${x[2] ? `<small>${esc(x[2])}</small>` : ''}</div>`).join('')}</dl>
      <button type="button" class="btn-book-room" onclick="openBookingModal('${arg(r.name)}', ${Number(r.price) || 0})">Đặt phòng</button></div></article>`;
  }).join('');
}
function renderOffers() {
  const el = $('uu-dai'); if (!el) return;
  const today = todayISO();
  const list = (D.offers || []).filter((o) => o && o.title && (!o.until || o.until >= today));
  if (!list.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<div class="offer-strip">${list.map((o) => `<div><strong>${esc(o.title)}</strong><p>${esc(o.detail || '')}</p>${o.until ? `<small>Dùng đến hết ${esc(o.until.split('-').reverse().join('/'))}</small>` : ''}</div>`).join('')}</div>`;
}
function renderNews() {
  const sec = $('tin-du-lich'); if (!sec) return;
  const list = (D.news || []).filter((n) => n && n.title && n.summary && /^https:\/\//.test(n.url || ''));
  if (!list.length) { sec.hidden = true; return; }
  const when = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  $('news-grid').innerHTML = list.map((n) => `<article class="news-card">${n.image_url ? img(n.image_url, n.title) : ''}<div><h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p><p class="news-src"><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.source || 'Nguồn')}</a>${n.date ? ' · ' + esc(when(n.date)) : ''}</p></div></article>`).join('');
}
function scrollToCombo() { const el = $('combo'); if (el && !el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
function openBookingWithCombo() {
  const r = roomsData[0];
  openBookingModal(r ? r.name : '', r ? Number(r.price) || 0 : 0);
  const cb = $('bk-combo'), cr = $('bk-combo-row');
  if (cb && cr && cr.style.display !== 'none') { cb.checked = true; calculateTotal(); }
}
function syncLodgingPrice() { // giữ priceRange trong dữ liệu có cấu trúc đúng theo giá phòng hiện tại
  try {
    const ps = (roomsData || []).map((r) => Number(r.price)).filter((n) => n > 0); if (!ps.length) return;
    const el = document.getElementById('ld-lodging'), d = JSON.parse(el.textContent), f = (n) => n.toLocaleString('vi-VN') + '₫';
    d.priceRange = Math.min(...ps) === Math.max(...ps) ? f(ps[0]) : f(Math.min(...ps)) + ' - ' + f(Math.max(...ps));
    el.textContent = JSON.stringify(d);
  } catch (e) { /* bỏ qua */ }
}
async function loadTours() {
  toursData = await getList('tours', D.tours, 'is_active');
  $('tours-grid').innerHTML = toursData.map((t, i) => `
    <div class="tour-arch-card" onclick="openInfo('t', ${i})" style="cursor:pointer">${img(t.image_url, t.name)}
      <div class="tour-overlay"><div class="tour-name">${esc(t.name)}</div>
        <div class="tour-price-tag">${Number(t.price) > 0 && D.toursBookable ? money(t.price) + ' / người' : 'Trao đổi rồi báo giá sau'}</div>
        <span class="tour-link">Xem chi tiết</span></div></div>`).join('');
}
function loadServices() {
  const main = (D.coffee && D.coffee.menuFrom) || [];  // dịch vụ chính đã nằm ở mục Coffee; mục này chỉ là dịch vụ thêm
  const list = (D.services || []).map((s, i) => ({ s, i })).filter((x) => !main.includes(x.s.name));
  $('dich-vu').hidden = true; // dịch vụ nay nằm trong menu "Dịch Vụ", bấm vào xem chi tiết
  $('services-grid').innerHTML = list.map(({ s, i }) => `
    <div class="svc-card" onclick="openInfo('s', ${i})">${s.image_url ? img(s.image_url, s.name) : `<div class="svc-ph">${esc(s.icon || '✨')}</div>`}
      <div class="svc-body"><h3>${esc(s.name)}</h3>
        <div class="svc-price">${Number(s.price) > 0 ? money(s.price) + ` <small>${esc(s.unit || '')}</small>` : 'Liên hệ báo giá'}</div>
        <p>${esc(s.description || '')}</p><span class="svc-more">Xem chi tiết →</span></div></div>`).join('');
}
function openRoom(i) {
  const r = roomsData[i]; if (!r) return;
  const imgs = [r.image_url].concat(r.images || []).filter(Boolean);
  const rows = [['👥', 'Sức chứa', r.guests], ['🛏️', 'Giường', r.bed], ['🏔️', 'View', r.view], ['⏰', 'Nhận phòng', S.checkin], ['🚪', 'Trả phòng', S.checkout]].filter((x) => x[2]);
  if (r.rates) rows.push(['📅', 'Thứ 2 - Thứ 5', rateMoney(r.rates.weekday)], ['📅', 'Thứ 6 và Chủ nhật', rateMoney(r.rates.friSun)], ['📅', 'Thứ 7', rateMoney(r.rates.sat)], ['👤', 'Khách thứ 3', '+' + money(r.extraGuestFee) + ' / đêm'], ['🧒', 'Trẻ dưới 6 tuổi', 'Miễn phí'], ['🍳', 'Giá phòng', 'Chưa gồm bữa sáng']);
  const fb = messengerHref(), tel = C.phone;
  $('info-box').style.maxWidth = '900px';
  $('info-body').innerHTML = `<div class="rd-wrap"><div class="rd-grid">
    <div class="rd-left">${img(imgs[0], r.name, 'rd-main')}
      ${imgs.length > 1 ? `<div class="rd-thumbs">${imgs.map((u) => `<button type="button" onclick="document.querySelector('.rd-main').src='${arg(safeUrl(u))}'">${img(u, r.name)}</button>`).join('')}</div>` : ''}
      <h3 class="rd-title">${esc(r.name)}</h3>
      ${r.description ? `<p class="rd-desc">${esc(r.description)}</p>` : ''}
      ${(r.perks || []).length ? `<ul class="rd-perks">${r.perks.map((p) => `<li>✓ ${esc(p)}</li>`).join('')}</ul>` : ''}</div>
    <div class="rd-card"><div class="rd-head"><small>GIÁ THAM KHẢO</small><strong>${Number(r.price) > 0 ? esc(money(r.price)) + ' <span>/ đêm</span>' : 'Liên hệ'}</strong></div>
      <div class="rd-rows">${rows.map((x) => `<div><span>${x[0]} ${x[1]}</span><b>${esc(x[2])}</b></div>`).join('')}</div>
      <div class="rd-btns"><a class="btn-submit-booking" href="javascript:void(0)" onclick="closeInfo(); openBookingModal('${arg(r.name)}', ${Number(r.price) || 0})">ĐẶT PHÒNG NGAY</a>
        ${tel ? `<a class="btn-submit-booking rd-call" href="tel:${esc(tel)}">📞 Gọi điện</a>` : ''}
        ${fb ? `<a class="btn-submit-booking rd-fb" href="${esc(fb)}" target="_blank" rel="noopener">Nhắn Messenger</a>` : ''}</div></div></div></div>`;
  $('info-modal').classList.add('active');
}
function openInfo(kind, i) {
  $('info-box').style.maxWidth = '';
  const it = (kind === 't' ? toursData : (D.services || []))[i]; if (!it) return;
  const bookable = kind === 't' && D.toursBookable;
  const price = kind === 't' && !bookable ? 'Chi phí tùy nhu cầu, nhà trao đổi với bạn rồi báo sau' : Number(it.price) > 0 ? money(it.price) + (kind === 't' ? ' / người' : ' ' + (it.unit || '')) : 'Liên hệ báo giá';
  const meta = (kind === 't' ? [['⏱', it.duration], ['⛰️', it.level && 'Mức độ: ' + it.level], ['📅', it.best && 'Thời điểm đẹp: ' + it.best], ['📍', 'Điểm hẹn: ' + (it.meet || '')]] : [['🕒', it.time]]).filter((m) => m[1] && !/: $/.test(m[1]));
  const sample = D.catalogIsSample ? '<span class="sample-tag">giá & nội dung mẫu</span>' : '';
  const act = bookable
    ? `<a class="btn-submit-booking" href="javascript:void(0)" onclick="closeInfo(); openBookingModal('${arg(it.name)}', ${Number(it.price) || 0})">ĐẶT TOUR NÀY</a>`
    : '';
  const fb = messengerHref();
  $('info-body').innerHTML = `${it.image_url ? img(it.image_url, it.name, 'info-hero') : ''}
    <div class="info-in"><h3>${esc(it.name)} ${sample}</h3>
      <div class="svc-price" style="font-size:18px;margin-bottom:6px">${esc(price)}</div>
      ${meta.map((m) => `<div class="info-meta">${m[0]} ${esc(m[1])}</div>`).join('')}
      <p style="font-size:14px;margin:8px 0">${esc(it.details || it.description || '')}</p>
      ${(it.includes || []).length ? `<strong style="font-size:13.5px">Bao gồm</strong><ul>${it.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${it.note ? `<p class="info-meta">💡 ${esc(it.note)}</p>` : ''}
      <div class="info-actions">${act}${fb ? `<a class="btn-submit-booking alt" href="${esc(fb)}" target="_blank" rel="noopener">${kind === 't' ? (bookable ? 'Hỏi thêm qua Messenger' : 'Nhắn nhà để được tư vấn') : 'Nhắn nhà để đặt / hỏi giá'}</a>` : ''}</div>
    </div>`;
  $('info-modal').classList.add('active');
}
/* ===== BÀN PHÍM + TRÌNH ĐỌC MÀN HÌNH: hộp thoại, tab, Esc, phần tử role="button" ===== */
const DIALOG_CLOSERS = { 'booking-modal': () => closeBookingModal(), 'auth-modal': () => closeAuthModal(), 'review-modal': () => closeReview(), 'info-modal': () => closeInfo(), 'phieu-modal': () => $('phieu-modal').classList.remove('active') };
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const isShown = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
let lastFocus = null;
document.addEventListener('focusin', (e) => { if (!e.target.closest('.modal-overlay.active, #lightbox.active')) lastFocus = e.target; });
function topDialog() {
  const lb = $('lightbox'); if (lb && lb.classList.contains('active')) return lb;
  const act = document.querySelectorAll('.modal-overlay.active'); return act.length ? act[act.length - 1] : null;
}
const dialogBox = (d) => (d.id === 'lightbox' ? d : d.querySelector('.modal-box'));
function decorateDialog(d) {
  const box = dialogBox(d); if (!box) return;
  if (d.id !== 'lightbox') {
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); if (!box.hasAttribute('tabindex')) box.tabIndex = -1;
    if (d.id === 'info-modal') { // nội dung đổi mỗi lần mở: gắn tên hộp thoại theo tiêu đề hiện tại
      const h = box.querySelector('#info-body h3');
      if (h) { if (!h.id) h.id = 'info-title'; box.setAttribute('aria-labelledby', h.id); box.removeAttribute('aria-label'); } else box.setAttribute('aria-label', 'Chi tiết');
    } else if (!box.getAttribute('aria-labelledby') || !document.getElementById(box.getAttribute('aria-labelledby'))) {
      const h = box.querySelector('h3, h2');
      if (h) { if (!h.id) h.id = d.id + '-title'; box.setAttribute('aria-labelledby', h.id); } else box.setAttribute('aria-label', 'Phiếu đặt phòng');
    }
  }
  d.querySelectorAll('.modal-close, .gallery-lightbox-close').forEach((c) => { c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-label', 'Đóng'); });
}
function restoreFocusTo(el) {
  let t = el;
  if (t && t.isConnected && t.closest('[inert]')) t = null;
  if (t && t.isConnected && !isShown(t)) { const li = t.closest('.nav-more'); t = li ? li.querySelector('.nav-more-btn') : null; }
  if ((!t || !t.isConnected) && isShown(hamburgerBtn)) t = hamburgerBtn;
  if (t && t.isConnected && isShown(t)) t.focus({ preventScroll: true });
}
const dialogState = new WeakMap(); // hộp thoại -> phần tử đã mở nó
new MutationObserver((muts) => {
  for (const m of muts) {
    const d = m.target; if (!(d.classList && (d.classList.contains('modal-overlay') || d.id === 'lightbox'))) continue;
    const on = d.classList.contains('active'), was = dialogState.has(d);
    if (on && !was) {
      const ae = document.activeElement;
      dialogState.set(d, ae && ae !== document.body ? ae : lastFocus);
      decorateDialog(d);
      const box = dialogBox(d); // hộp thoại đang hiện dần (visibility chuyển cảnh) nên thử lại vài lần cho tới khi nhận được focus
      let tries = 0;
      const tryFocus = () => {
        if (!d.classList.contains('active') || !box || box.contains(document.activeElement)) return;
        box.focus({ preventScroll: true });
        if (document.activeElement !== box && ++tries < 6) setTimeout(tryFocus, 40);
      };
      tryFocus();
    } else if (!on && was) {
      const opener = dialogState.get(d); dialogState.delete(d);
      if (!topDialog()) restoreFocusTo(opener);
    }
  }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const d = topDialog();
    if (d) { e.preventDefault(); if (d.id === 'lightbox') closeLightbox(); else if (DIALOG_CLOSERS[d.id]) DIALOG_CLOSERS[d.id](); return; }
    if (mobileNav.classList.contains('open')) { e.preventDefault(); closeMobileNav(true); return; }
    const open = document.querySelector('.nav-more.open');
    if (open) { e.preventDefault(); closeNavMore(); open.querySelector('.nav-more-btn').focus({ preventScroll: true }); }
    return;
  }
  if (e.key === 'Tab') {
    const d = topDialog(); if (!d) return;
    const box = dialogBox(d), items = [...box.querySelectorAll(FOCUSABLE)].filter(isShown);
    if (!items.length) { e.preventDefault(); box.focus(); return; }
    const i = items.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === items.length - 1)) { e.preventDefault(); items[0].focus(); }
    return;
  }
  if (e.key === 'Enter' || e.key === ' ') { // phần tử role="button" không phải nút thật: Enter / Space = bấm
    const el = e.target.closest && e.target.closest('[role="button"]'); if (!el || el !== e.target) return;
    const tag = el.tagName;
    if (tag === 'BUTTON' || (e.key === 'Enter' && tag === 'A' && el.hasAttribute('href'))) return;
    e.preventDefault(); el.click();
  }
});
/* thẻ bấm được dựng bằng div / figure: thêm role + tabindex để dùng được bằng bàn phím (không đổi giao diện) */
function enhanceClickables() {
  document.querySelectorAll('.room-card, .tour-arch-card, .svc-card, .cf-item, #cf-photos figure, #cf-guest figure, .tool-btn.is-empty').forEach((el) => {
    if (el.hasAttribute('role')) return;
    el.setAttribute('role', 'button'); el.tabIndex = 0;
  });
  document.querySelectorAll('.tool-btn:not([aria-label])').forEach((a) => { if (a.title) a.setAttribute('aria-label', a.title); });
}
let enhanceQueued = false;
new MutationObserver(() => { if (enhanceQueued) return; enhanceQueued = true; requestAnimationFrame(() => { enhanceQueued = false; enhanceClickables(); }); }).observe(document.body, { childList: true, subtree: true });
enhanceClickables();
function toggleFaq(q) { const o = q.parentElement.classList.toggle('open'); q.setAttribute('aria-expanded', String(o)); }
let placesList = [];
function openPlace(i) {
  const x = placesList[i]; if (!x) return;
  $('info-box').style.maxWidth = '';
  const fb = messengerHref();
  $('info-body').innerHTML = `${x.image_url ? img(x.image_url, x.name, 'info-hero') : '<div class="kp-band" style="height:70px"></div>'}
    <div class="info-in"><small class="kp-tag">${esc(x.tag || '')}</small><h3>${esc(x.name)}</h3>
      <p style="font-size:14px;margin:8px 0">${esc(x.text)}</p>
      ${(x.more || []).map((p) => `<p style="font-size:14px;margin:8px 0">${esc(p)}</p>`).join('')}
      ${x.tip ? `<p class="info-meta">💡 <strong>Lưu ý:</strong> ${esc(x.tip)}</p>` : ''}
      <div class="info-actions">${fb ? `<a class="btn-submit-booking alt" href="javascript:void(0)" onclick="askPlace(${i})">Hỏi nhà về điểm này</a>` : ''}<a class="btn-submit-booking alt" href="javascript:void(0)" onclick="closeInfo()">Đóng</a></div>
    </div>`;
  $('info-modal').classList.add('active');
}
function closeInfo() { $('info-modal').classList.remove('active'); }
function setupIntroVideo() {
  const v = S.introVideo, box = $('about-media');
  if (!v || !box || !/^(images\/|https:\/\/)[^"'<>\s]+$/.test(v)) return;
  box.innerHTML = `<video src="${esc(v)}" poster="${esc(S.introPoster || '')}" controls playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"></video>`;
}
function setupStoryAndHero() {
  const st = D.story;
  if (st && st.length && $('about-story')) {
    $('about-story').hidden = false;
    $('about-story').innerHTML = st.map((p) => `<p>${esc(p)}</p>`).join('') + (D.storySign ? `<span class="sign">${esc(D.storySign)}</span>` : '') + (D.storyIsSample ? '<span class="sample-tag">nội dung mẫu</span>' : '');
  }
  const hv = S.heroVideo, hero = $('trang-chu');
  const saver = (navigator.connection && navigator.connection.saveData) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (hv && hero && !saver && /^(images\/|https:\/\/)[^"'<>\s]+$/.test(hv)) {
    const v = document.createElement('video');
    v.className = 'hero-video'; v.src = hv; v.poster = S.heroPoster || ''; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.preload = 'metadata'; v.setAttribute('aria-hidden', 'true');
    hero.prepend(v);
  }
}
function askCombo() {
  const msg = 'Chào nhà, mình muốn hỏi Combo 2 ngày 1 đêm (phòng + xe giường nằm khứ hồi + bữa sáng + trà chiều).';
  const h = messengerHref();
  if (!h) { toast('Bạn gọi ' + (C.phone || 'nhà') + ' để hỏi combo nhé.'); return; }
  const pr = copyText(msg); window.open(h, '_blank', 'noopener');
  pr.then((ok) => toast(ok ? 'Đã sao chép câu hỏi. Hãy dán vào tin nhắn gửi nhà.' : 'Hãy nhắn nhà để hỏi combo.'));
}
function askCloud() {
  const msg = 'Chào nhà, sáng mai ở Tà Xùa có săn mây được không ạ?', h = messengerHref();
  if (!h) { toast('Facebook của nhà đang được cập nhật. Bạn gọi ' + (C.phone || 'nhà') + ' để hỏi nhé.'); return; }
  const pr = copyText(msg); window.open(h, '_blank', 'noopener');
  pr.then((ok) => toast(ok ? 'Đã sao chép câu hỏi. Hãy dán vào tin nhắn gửi nhà.' : 'Hãy nhắn nhà để hỏi về mây sáng mai.'));
}
function askPlace(i) { // sao chép sẵn câu hỏi về địa điểm rồi mở Messenger (giống askCloud)
  const x = placesList[i], h = messengerHref(); if (!x) return;
  const msg = 'Chào nhà, mình muốn hỏi về ' + x.name + ': hôm nay đường đi và thời tiết thế nào ạ?';
  if (!h) { toast('Facebook của nhà đang được cập nhật. Bạn gọi ' + (C.phone || 'nhà') + ' để hỏi nhé.'); return; }
  const pr = copyText(msg); window.open(h, '_blank', 'noopener');
  pr.then((ok) => toast(ok ? 'Đã sao chép câu hỏi. Hãy dán vào tin nhắn gửi nhà.' : 'Hãy nhắn nhà để hỏi về ' + x.name + '.'));
}
async function loadCoffee() {
  const c = D.coffee; if (!c) { $('coffee').hidden = true; return; }
  const set = (id, v) => { $(id).textContent = v || ''; };
  set('cf-sub', c.sub); set('cf-title', c.title); set('cf-tagline', c.tagline);
  if (c.image_url) $('cf-hero').style.setProperty('--cf-bg', `url('${safeUrl(c.image_url)}')`);
  $('cf-map').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.mapQuery);
  $('cf-intro').innerHTML = (c.intro || []).map((t) => `<p>${esc(t)}</p>`).join('');
  $('cf-hl').innerHTML = (c.highlights || []).map((x) => `<div><span>${esc(x.icon || '')}</span><strong>${esc(x.title)}</strong><p>${esc(x.text)}</p></div>`).join('');
  const li = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  $('cf-pn').innerHTML = ((c.goods || []).length ? `<div class="cf-good"><strong>👍 Điểm nổi bật</strong>${li(c.goods)}</div>` : '') + ((c.notes || []).length ? `<div class="cf-note"><strong>💡 Lưu ý</strong>${li(c.notes)}</div>` : '');
  $('cf-facts').innerHTML = (c.facts || []).filter((f) => f.value).map((f) => `<div><span>${esc(f.icon || '')} ${esc(f.label)}</span><b>${esc(f.value)}</b></div>`).join('');
  const fb = messengerHref();
  $('cf-btns').innerHTML = (C.phone ? `<a class="btn-submit-booking rd-call" href="tel:${esc(C.phone)}">📞 Gọi điện</a>` : '') + (fb ? `<a class="btn-submit-booking rd-fb" href="${esc(fb)}" target="_blank" rel="noopener">Nhắn Messenger</a>` : '') + `<a class="btn-submit-booking" href="#hang-phong">🛏️ Xem phòng nghỉ tại nhà</a>`;
  const menu = (c.menuFrom || []).map((n) => (D.services || []).findIndex((s) => s.name === n)).filter((i) => i >= 0).map((i) => Object.assign({ _i: i }, D.services[i]));
  $('cf-menu').innerHTML = menu.map((s) => `<div class="cf-item" onclick="openInfo('s', ${s._i})" style="cursor:pointer">${s.image_url ? img(s.image_url, s.name) : ''}<div><strong>${esc(s.icon || '')} ${esc(s.name)}</strong><em>${Number(s.price) > 0 ? esc(money(s.price) + ' ' + (s.unit || '')) : 'Liên hệ'}</em><p>${esc(s.description || '')}${s.time ? ' (' + esc(s.time) + ')' : ''}</p></div></div>`).join('');
  $('cf-menu-box').hidden = !menu.length; $('cf-menu-btn').hidden = !menu.length;
  const groups = (c.dining || []).map((g) => ({ g, items: (g.items || []).filter((x) => x && x.name) })).filter((x) => x.items.length);
  $('cf-dining').innerHTML = groups.map(({ g, items }) => `<div class="dn-group">${g.image_url ? `<div class="dn-banner">${img(g.image_url, g.title)}</div>` : ''}<h4>${esc(g.title)}</h4>${g.note ? `<p class="kp-note" style="text-align:left;margin:0 0 8px">${esc(g.note)}</p>` : ''}<div class="dn-list">${items.map((x) => `<div class="dn-item">${x.image_url ? img(x.image_url, x.name) : ''}<div><strong>${esc(x.name)}</strong>${x.desc ? `<p>${esc(x.desc)}</p>` : ''}</div><em>${Number(x.price) > 0 ? esc(money(x.price)) : 'Liên hệ'}</em></div>`).join('')}</div></div>`).join('');
  $('cf-dining-note').textContent = c.diningNote || '';
  $('cf-dining-box').hidden = !groups.length;
  const fig = (u, cap) => `<figure data-full="${esc(safeUrl(u))}">${img(u, cap || 'Ảnh quán')}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
  const photos = (c.photos || []).map((u) => fig(u, '')), gp = (c.guestPhotos || []).map((g) => fig(g.image_url, g.caption));
  $('cf-photos').innerHTML = photos.join(''); $('cf-photos-box').hidden = !photos.length;
  $('cf-guest').innerHTML = gp.join(''); $('cf-guest-box').hidden = !gp.length;
  document.querySelectorAll('#cf-photos figure, #cf-guest figure').forEach((el) => el.addEventListener('click', () => openLightbox(el.dataset.full)));
  const rv = (await getList('reviews', D.reviews, 'is_published')).filter((r) => /caf[eé]|cà phê|ca phe|quán/i.test(r.content || '')).slice(0, 4);
  $('cf-rv').innerHTML = rv.map((r) => `<blockquote>${esc(String(r.content).slice(0, 260))}${String(r.content).length > 260 ? '…' : ''}<cite>${'★'.repeat(Math.min(5, Math.max(1, Number(r.rating) || 5)))} ${esc(r.author_name)}</cite></blockquote>`).join('');
  $('cf-rv-box').hidden = !rv.length;
}
function loadExplore() {
  const tips = D.cloudTips || [], at = D.attractions || [];
  if (!tips.length && !at.length) { $('kham-pha').hidden = true; return; }
  $('kp-tips').innerHTML = tips.map((t) => `<div class="kp-tip">${t.icon ? `<span class="ic">${esc(t.icon)}</span>` : ''}<strong>${esc(t.title)}</strong><p>${esc(t.text)}</p></div>`).join('');
  placesList = at.filter((x) => x.image_url).concat(at.filter((x) => !x.image_url));
  $('kp-grid').innerHTML = placesList.map((x, i) => `<div class="kp-card${x.image_url ? '' : ' kp-noimg'}" role="button" tabindex="0" onclick="openPlace(${i})">${x.image_url ? img(x.image_url, x.name) : '<div class="kp-band"></div>'}<div class="kp-body"><small>${esc(x.tag || '')}</small><h4>${esc(x.name)}</h4><p>${esc(x.text)}</p>${(x.more || []).length ? '<span class="kp-more">Xem thêm ›</span>' : ''}</div></div>`).join('');
  $('kp-seasons').innerHTML = (D.seasons || []).map((x) => `<div class="kp-season">${x.image_url ? img(x.image_url, x.title) : ''}<div><small>${esc(x.months)}</small><h4>${esc(x.title)}</h4><p>${esc(x.text)}</p></div></div>`).join('');
  $('kp-seasons-box').hidden = !(D.seasons || []).length;
  $('kp-plan').innerHTML = (D.itinerary || []).map((d) => `<div class="kp-day"><h4>${esc(d.day)}</h4>${d.steps.map((st) => `<div class="kp-step">${st.image_url ? img(st.image_url, st.title) : ''}<div><small>${esc(st.time)}</small><strong>${esc(st.title)}</strong><p>${esc(st.text)}</p></div></div>`).join('')}</div>`).join('');
  $('kp-plan-box').hidden = !(D.itinerary || []).length;
  $('kp-note').textContent = D.attractionsNote || '';
}
function bindGalleryClicks() {
  $('gallery-grid').querySelectorAll('.gallery-item').forEach((el) => el.addEventListener('click', () => openLightbox(el.dataset.full, el.dataset.alt)));
}
async function loadGallery() {
  const list = await getList('gallery', D.gallery, 'is_active');
  const sec = $('thu-vien');
  if (!list.length) { if (sec) sec.hidden = true; return; }
  const cats = [];
  list.forEach((g) => { const c = String(g.category || 'Khác').trim() || 'Khác'; if (!cats.includes(c)) cats.push(c); });
  const tabs = $('gallery-tabs');
  const paint = (cat) => {
    const rows = cat === 'Tất cả' ? list : list.filter((g) => (String(g.category || 'Khác').trim() || 'Khác') === cat);
    $('gallery-grid').innerHTML = rows.map((g) => `<div class="gallery-item" role="button" tabindex="0" aria-label="${esc('Xem ảnh lớn: ' + (g.caption || 'Ảnh'))}" data-full="${esc(safeUrl(g.image_url))}" data-alt="${esc(g.caption || '')}">${img(g.image_url, g.caption || 'Ảnh')}<div class="gallery-caption">${esc(g.caption || '')}</div></div>`).join('');
    bindGalleryClicks();
  };
  if (tabs) {
    tabs.innerHTML = ['Tất cả'].concat(cats).map((c, i) => `<button type="button" class="gal-tab${i === 0 ? ' on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
    tabs.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      tabs.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      paint(b.dataset.cat);
    };
  }
  paint('Tất cả');
}
function reviewAvatar(r) {
  const u = safeUrl(r.author_avatar);
  if (u && !/ui-avatars\.com/i.test(u)) return `<img src="${esc(u)}" class="review-avatar" alt="${esc(r.author_name)}" width="48" height="48" loading="lazy" decoding="async" />`;
  const parts = String(r.author_name || '').trim().split(/\s+/).filter(Boolean);
  const letters = ((parts[0] || '?').charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
  return `<span class="review-avatar review-initial" aria-hidden="true">${esc(letters)}</span>`;
}
async function loadReviews() {
  const list = await getList('reviews', D.reviews, 'is_published');
  if (!list.length) { $('khach-noi').hidden = true; $('trust-reviews').hidden = true; return; }
  $('reviews-grid').innerHTML = list.map((r) => {
    const n = Math.min(5, Math.max(1, Number(r.rating) || 5));
    return `<div class="review-card"><div class="review-header">${reviewAvatar(r)}<div><div class="review-name">${esc(r.author_name)}</div>${r.stayed ? `<div class="review-stay">Ở ${esc(r.stayed)}</div>` : ''}<div class="review-stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</div></div></div><p class="review-content">"${esc(r.content)}"</p></div>`;
  }).join('');
  const box = $('review-photos');
  const gp = (D.coffee && D.coffee.guestPhotos) || [];
  if (box) {
    if (!gp.length) box.hidden = true;
    else {
      box.hidden = false;
      box.innerHTML = `<h3 class="cf-h">Ảnh khách đã chụp tại nhà</h3><p class="sec-lead">Đây là ảnh góc nhà, không phải chân dung khách.</p><div class="cf-photos">${gp.map((g) => `<figure data-full="${esc(safeUrl(g.image_url))}" data-alt="${esc(g.caption || '')}">${img(g.image_url, g.caption || 'Ảnh khách')}${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}</figure>`).join('')}</div>`;
      box.querySelectorAll('figure').forEach((el) => el.addEventListener('click', () => openLightbox(el.dataset.full, el.dataset.alt)));
    }
  }
}
async function loadFAQ() {
  const list = await getList('faq', D.faq, 'is_active');
  $('faq-list').innerHTML = list.map((f, i) => `<div class="faq-item"><div class="faq-question" role="button" tabindex="0" aria-expanded="false" aria-controls="faq-a-${i}" onclick="toggleFaq(this)">${esc(f.question)}<span class="faq-icon" aria-hidden="true">+</span></div><div class="faq-answer" id="faq-a-${i}">${esc(f.answer)}</div></div>`).join('');
  // Dữ liệu có cấu trúc FAQPage, tự đồng bộ với nội dung FAQ đang hiển thị
  const old = document.getElementById('faq-jsonld'); if (old) old.remove();
  if (list.length) {
    const s = document.createElement('script');
    s.type = 'application/ld+json'; s.id = 'faq-jsonld';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) });
    document.head.appendChild(s);
  }
}
function openLightbox(url, alt) { $('lightbox-img').src = url; $('lightbox-img').alt = alt || ''; $('lightbox').classList.add('active'); }
function closeLightbox() { $('lightbox').classList.remove('active'); }

/* ===== ĐẶT PHÒNG ===== */
function populateRoomSelect() {
  let o = '<option value="">-- Chọn hạng phòng' + (D.toursBookable ? ' hoặc tour' : '') + ' --</option>';
  if (roomsData.length) o += '<optgroup label="Hạng Phòng">' + roomsData.map((r, i) => `<option value="r:${i}">${esc(r.name)} - ${Number(r.price) > 0 ? (r.rates ? 'từ ' : '') + money(r.price) + '/đêm' : 'Liên hệ báo giá'}</option>`).join('') + '</optgroup>';
  if (toursData.length && D.toursBookable) o += '<optgroup label="Tour Trải Nghiệm">' + toursData.map((t, i) => `<option value="t:${i}">${esc(t.name)} - ${money(t.price)}</option>`).join('') + '</optgroup>';
  $('bk-room-select').innerHTML = o;
}
function onRoomSelectChange() {
  const v = $('bk-room-select').value, [k, i] = v.split(':');
  const it = v ? (k === 'r' ? roomsData : toursData)[Number(i)] : null;
  currentItem = it ? { name: it.name, price: Number(it.price) || 0, perPerson: k === 't', rates: k === 'r' && it.rates ? it.rates : null, extraGuestFee: Number(it.extraGuestFee) || 0, maxGuests: Number(it.maxGuests) || 0 } : { name: '', price: 0, perPerson: false };
  const pr = $('bk-people-row'); if (pr) pr.style.display = currentItem.perPerson ? 'block' : 'none';
  const cr = $('bk-combo-row'), cb = $('bk-combo');
  if (cb) cb.checked = false;
  if (cr) { cr.style.display = comboPerPerson() > 0 && k === 'r' && it ? 'block' : 'none'; const m = $('bk-combo-money'); if (m) m.textContent = money(comboPerPerson()); }
  calculateTotal();
}
// Ngày theo giờ máy khách (không dùng toISOString vì nó tính theo giờ quốc tế UTC, lệch ngày với Việt Nam lúc 0h-7h sáng)
const localISO = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const todayISO = () => localISO(new Date());
const tomorrowISO = () => { const d = new Date(); d.setDate(d.getDate() + 1); return localISO(d); };
function openBookingModal(name, price) {
  const today = todayISO(), tom = tomorrowISO();
  $('bk-checkin').value = today; $('bk-checkout').value = tom; $('bk-checkin').min = today; $('bk-checkout').min = tom;
  const sel = $('bk-room-select'); sel.selectedIndex = 0;
  if (name) { for (const o of sel.options) { const [k, i] = o.value.split(':'); const it = o.value ? (k === 'r' ? roomsData : toursData)[Number(i)] : null; if (it && it.name === name) { o.selected = true; break; } } }
  onRoomSelectChange(); backToStep1(); $('booking-modal').classList.add('active');
}
function closeBookingModal() { $('booking-modal').classList.remove('active'); $('booking-form-step1').reset(); }
function validateDates() {
  const a = $('bk-checkin').value, b = $('bk-checkout').value, err = $('date-error'), today = todayISO();
  if (a && a < today) { err.textContent = 'Ngày nhận phòng không được trong quá khứ.'; err.classList.add('show'); return false; }
  if (a && b && (new Date(b) - new Date(a)) / 864e5 < 1) { err.textContent = 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 ngày.'; err.classList.add('show'); return false; }
  err.classList.remove('show'); calculateTotal(); return true;
}
// Combo = tổng giá các dịch vụ trong D.combo.items (mỗi khách, mỗi đêm); nước uống tặng kèm
function comboPerPerson() {
  const c = D.combo; if (!c || !(c.items || []).length) return 0;
  let sum = 0;
  for (const nm of c.items) { const s = (D.services || []).find((x) => x.name === nm); if (!s || !(Number(s.price) > 0)) return 0; sum += Number(s.price); }
  return sum;
}
const guestCount = () => { const m = String(($('bk-guests') || {}).value || '').match(/\d+/); return m ? Math.max(1, Math.min(99, parseInt(m[0], 10))) : 2; };
let priceHold = false;
function nightAmount(rates, day) {
  if (!rates) return null;
  const n = day === 6 ? rates.sat : (day === 5 || day === 0) ? rates.friSun : rates.weekday;
  return Number(n) > 0 ? Number(n) : null;
}
function calculateTotal() {
  priceHold = false;
  let n = Math.ceil((new Date($('bk-checkout').value) - new Date($('bk-checkin').value)) / 864e5);
  if (isNaN(n) || n < 1) n = 1;
  if (currentItem.rates) {
    // Giá theo từng đêm: T2-T5, T6 và CN, T7. Khách thứ 3 phụ thu; combo ăn uống tính theo đầu người.
    const a = new Date($('bk-checkin').value + 'T00:00:00'), R = currentItem.rates, valid = !isNaN(a.getTime());
    let base = 0, missing = false;
    for (let i = 0; i < n; i++) {
      const d = valid ? new Date(a.getFullYear(), a.getMonth(), a.getDate() + i).getDay() : 1;
      const amt = nightAmount(R, d);
      if (amt == null) missing = true; else base += amt;
    }
    if (missing) {
      priceHold = true;
      $('bk-total-display').textContent = 'Kỳ này có đêm thứ Bảy. Nhà chưa niêm yết giá đêm thứ Bảy. Bạn nhắn nhà để được báo trước khi đặt.';
      return 0;
    }
    const g = Math.min(guestCount(), currentItem.maxGuests || 99);
    const extra = Math.max(0, g - 2) * currentItem.extraGuestFee * n;
    const cb = $('bk-combo'), combo = cb && cb.checked ? comboPerPerson() * g * n : 0;
    const total = base + extra + combo, parts = [n + ' đêm'];
    if (extra) parts.push('phụ thu khách thứ 3: ' + extra.toLocaleString('vi-VN') + ' đ');
    if (combo) parts.push('combo: ' + combo.toLocaleString('vi-VN') + ' đ');
    $('bk-total-display').textContent = total.toLocaleString('vi-VN') + ' đ (' + parts.join(', ') + ')';
    return total;
  }
  // Tour tính theo đầu người (giá x số người); phòng tính theo đêm (giá x số đêm)
  const people = Math.max(1, Math.min(99, parseInt(($('bk-people') || {}).value, 10) || 1));
  const total = currentItem.perPerson ? people * currentItem.price : n * currentItem.price;
  const how = currentItem.perPerson ? ` (${people} người x ${currentItem.price.toLocaleString('vi-VN')} đ)` : (n > 1 ? ` (${n} đêm)` : '');
  $('bk-total-display').textContent = currentItem.price > 0 ? total.toLocaleString('vi-VN') + ' đ' + how : 'Báo giá khi nhà liên hệ';
  return total;
}
function showStep(which) {
  $('booking-form-step1').style.display = which === 1 ? 'block' : 'none';
  $('order-view').style.display = which === 2 ? 'block' : 'none';
  $('modal-heading').textContent = which === 1 ? 'Phiếu Đặt Phòng Trực Tuyến' : 'Đơn Đặt Phòng Của Bạn';
}
function backToStep1() { showStep(1); }
const bankOn = () => S.bank.bankId && S.bank.accountNo;
const transferBase = () => String((S.bank && S.bank.transferBase) || 'AL0IO721');
function transferQrContent() {
  const n = new Uint32Array(1);
  (window.crypto || window.msCrypto).getRandomValues(n);
  return transferBase() + String(n[0] % 1000).padStart(3, '0');
}
function bookingQrUrl(addInfo, amount) {
  const parts = [];
  if (amount > 0) parts.push('amount=' + encodeURIComponent(String(Math.round(amount))));
  if (addInfo) parts.push('addInfo=' + encodeURIComponent(addInfo));
  if (S.bank.accountName) parts.push('accountName=' + encodeURIComponent(S.bank.accountName));
  const q = parts.join('&');
  return 'https://api.vietqr.io/image/' + encodeURIComponent(S.bank.bankId) + '-' + encodeURIComponent(S.bank.accountNo) + '-compact2.png' + (q ? '?' + q : '');
}

/* ===== THANH TOÁN THẺ QUA 9PAY (tắt cho đến khi máy chủ báo đã bật) ===== */
let ninepayCfg = { enabled: false, depositPercent: null };
function ninepayLocalPreview() {
  const h = location.hostname;
  if (h !== 'localhost' && h !== '127.0.0.1') return null;
  const q = new URLSearchParams(location.search);
  if (q.get('xem-9pay') !== '1') return null;
  const pct = Number(q.get('coc'));
  return { enabled: true, depositPercent: Number.isInteger(pct) && pct >= 1 && pct <= 99 ? pct : null };
}
async function loadNinepay() {
  const preview = ninepayLocalPreview();
  if (preview) { ninepayCfg = preview; return; }
  ninepayCfg = { enabled: false, depositPercent: null };
  if (!S.supabase || !S.supabase.url || !S.supabase.anonKey) return;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(S.supabase.url.replace(/\/$/, '') + '/functions/v1/ninepay-payment', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', apikey: S.supabase.anonKey, Authorization: 'Bearer ' + S.supabase.anonKey },
      body: JSON.stringify({ action: 'status' }),
    });
    if (!r.ok) return;
    const j = await r.json();
    const pct = Number(j && j.depositPercent);
    ninepayCfg = { enabled: !!(j && j.enabled === true), depositPercent: Number.isInteger(pct) && pct >= 1 && pct <= 99 ? pct : null };
  } catch (e) { /* cổng tắt hoặc chưa triển khai: giữ VietQR */ }
  finally { clearTimeout(timer); }
}
function ninepayPortalUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return '';
    if (u.hostname !== 'payment.9pay.vn' && u.hostname !== 'sand-payment.9pay.vn') return '';
    if (u.pathname !== '/portal') return '';
    return u.toString();
  } catch (e) { return ''; }
}
const NINE_ERR = {
  disabled: 'Nhà chưa bật thanh toán thẻ. Bạn dùng chuyển khoản VietQR giúp nhé.',
  not_ready: 'Nhà chưa bật thanh toán thẻ. Bạn dùng chuyển khoản VietQR giúp nhé.',
  deposit: 'Nhà chưa mở đặt cọc bằng thẻ. Bạn có thể thanh toán đủ hoặc chuyển khoản VietQR.',
  amount: 'Số tiền chưa đủ điều kiện thanh toán thẻ. Bạn chuyển khoản VietQR hoặc nhắn nhà nhé.',
  not_found: 'Không tìm thấy đơn để thanh toán. Bạn tra lại mã đơn hoặc nhắn nhà nhé.',
  closed: 'Đơn này không còn chờ thanh toán.',
  rate: 'Bạn thao tác hơi nhanh. Đợi một lát rồi thử lại nhé.',
};

/* ===== TRẠNG THÁI ĐƠN: Chờ thanh toán -> Đã thanh toán, chờ xác nhận -> Đặt phòng thành công -> Hoàn thành (hoặc Hủy) ===== */
const ST = { WAIT: 'Chờ thanh toán', PAID: 'Đã thanh toán - chờ xác nhận', OK: 'Đặt phòng thành công', DONE: 'Hoàn thành', CANCEL: 'Hủy đơn', INVALID: 'Sai nội dung chuyển khoản', CONTACT: 'Cần liên hệ nhà' };
const normStatus = (s) => ({ 'Chờ duyệt tiền cọc': ST.WAIT, 'Đã duyệt phòng': ST.OK }[s] || s || ST.WAIT);
const RANK = { [ST.WAIT]: 0, [ST.PAID]: 1, [ST.OK]: 2, [ST.DONE]: 3 };
const STEPS = ['Đã tạo đơn', 'Đã thanh toán, chờ xác nhận', 'Đặt phòng thành công', 'Hoàn thành'];
const STCLASS = { [ST.WAIT]: 'st-wait', [ST.PAID]: 'st-paid', [ST.OK]: 'st-ok', [ST.DONE]: 'st-done', [ST.CANCEL]: 'st-cancel', [ST.INVALID]: 'st-invalid', [ST.CONTACT]: 'st-contact' };
const STMSG = {
  [ST.WAIT]: 'Đơn đã được tạo. Hoàn tất chuyển khoản để nhà giữ chỗ cho bạn.',
  [ST.PAID]: 'Nhà đã nhận thông báo thanh toán của bạn và đang đối chiếu giao dịch. Nhắn Facebook của nhà kèm mã đơn và ảnh chụp giao dịch để được xác nhận nhanh hơn.',
  [ST.OK]: 'Đặt phòng thành công! Hãy nhắn Facebook của nhà để nhận phiếu xác nhận dịch vụ chính thức.',
  [ST.DONE]: 'Cảm ơn bạn đã ở cùng Nhà của An. Hẹn gặp lại bạn!',
  [ST.CANCEL]: 'Đơn này đã được hủy. Cần hỗ trợ, bạn hãy liên hệ nhà qua Facebook.',
  [ST.CONTACT]: 'Đơn này cần trao đổi thêm với nhà. Bạn vui lòng nhắn Messenger hoặc gọi hotline kèm mã đơn để nhà hỗ trợ; không cần chuyển thêm khoản tiền nào cho đến khi nhà xác nhận lại.',
  [ST.INVALID]: 'Nhà nhận được một giao dịch chuyển khoản nhưng nội dung ghi chưa đúng mã đơn, nên chưa đối chiếu được đây có phải khoản thanh toán cho đơn này không. Bạn vui lòng nhắn Facebook của nhà kèm mã đơn và ảnh chụp giao dịch chuyển khoản để được kiểm tra, xác nhận lại.',
};
const NEXT = {
  [ST.WAIT]: 'Chuyển khoản đúng số tiền và đúng nội dung chuyển khoản đang hiện, rồi bấm "Tôi đã chuyển khoản". Chưa sẵn sàng, bạn cứ nhắn nhà, chưa mất phí gì.',
  [ST.PAID]: 'Chờ nhà đối chiếu giao dịch. Gửi ảnh chụp giao dịch kèm mã đơn qua Facebook để nhà xác nhận nhanh hơn.',
  [ST.OK]: 'Lưu hoặc in Phiếu xác nhận bên dưới. Ngày đến, người đại diện đặt phòng mang CCCD hoặc VNeID để nhà làm thủ tục lưu trú (khách nước ngoài mang hộ chiếu). Cần hỏi đường đi, đổi lịch hay hủy, bạn nhắn nhà kèm mã đơn.',
  [ST.DONE]: 'Bạn có thể viết đánh giá để giúp khách sau chọn phòng dễ hơn.',
  [ST.CANCEL]: 'Nếu bạn đã chuyển khoản, xem chính sách hoàn hủy hoặc nhắn nhà kèm mã đơn. Tiền hoàn về đúng tài khoản bạn cung cấp và có biên bản xác nhận.',
  [ST.CONTACT]: 'Nhắn Messenger hoặc gọi hotline kèm mã đơn để nhà giải thích và xử lý đơn cho bạn.',
  [ST.INVALID]: 'Nhắn Facebook của nhà kèm mã đơn và ảnh chụp giao dịch chuyển khoản (ngày giờ, số tiền, nội dung) để nhà đối chiếu và xác nhận lại đơn cho bạn.',
};
const vdate = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s.split('-').reverse().join('/') : s || '');
function newCode() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint32Array(8);
  (window.crypto || window.msCrypto).getRandomValues(r);
  return 'NA' + [...r].map((n) => a[n % a.length]).join(''); // 8 ký tự ngẫu nhiên: đủ dài để không thể đoán mò
}

/* ===== LIÊN HỆ QUA FACEBOOK ===== */
function fbSlug() { const m = (C.facebook || '').match(/facebook\.com\/(?:profile\.php\?id=)?([^/?#]+)/); return m && !['share', 'profile.php', 'people', 'groups'].includes(m[1]) ? m[1] : ''; } // link dạng /share/... không có tên trang nên dùng thẳng link Facebook
function messengerHref() { return C.messenger || (fbSlug() ? 'https://m.me/' + fbSlug() : chref('facebook')); }
function orderText(o) {
  return [`ĐƠN ĐẶT PHÒNG - ${S.name}`, `Mã đơn: ${o.code}`, `Dịch vụ: ${o.room}`, `Khách: ${o.name} - ${o.phone}`, `Nhận phòng: ${vdate(o.checkin)} | Trả phòng: ${vdate(o.checkout)}`, `Số khách: ${o.guests || ''}`, `Tổng tiền: ${o.total > 0 ? o.total.toLocaleString('vi-VN') + ' đ' : 'Chờ nhà báo giá'}`, `Nội dung chuyển khoản: ${o.qrNote || transferBase()}`, `Ghi chú: ${o.notes || 'Không có'}`].join('\n');
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); return ok;
  }
}
function sendViaFacebook(o) {
  const h = messengerHref();
  if (!h) { copyText(orderText(o)); toast('Facebook của nhà đang được cập nhật. Đã sao chép nội dung đơn.'); return; }
  const p = copyText(orderText(o));
  window.open(h, '_blank', 'noopener');
  p.then((ok) => toast(ok ? 'Đã sao chép nội dung đơn. Hãy dán vào tin nhắn Facebook.' : 'Hãy gửi mã đơn ' + o.code + ' cho nhà qua Facebook.'));
}

/* ===== LỊCH SỬ ĐƠN TRÊN THIẾT BỊ ===== */
/* Lịch sử đơn thuộc về TÀI KHOẢN đang đăng nhập (mỗi người một ngăn riêng). Chưa đăng nhập thì không có lịch sử. */
const lsKey = () => (currentUser ? 'na_orders:' + (currentUser.id || 'u') : (db ? '' : 'na_orders:local'));
try { localStorage.removeItem('na_orders'); } catch (e) { /* bỏ lịch sử công khai kiểu cũ */ }
function getLocal() { const k = lsKey(); if (!k) return []; try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function setLocal(a) { const k = lsKey(); if (!k) return; try { localStorage.setItem(k, JSON.stringify(a.slice(0, 20))); } catch (e) { /* bỏ qua */ } }
function saveOrder(o) { const a = getLocal().filter((x) => x.code !== o.code); a.unshift(o); setLocal(a); }
function updateLocal(code, patch) { const a = getLocal(); const o = a.find((x) => x.code === code); if (o) { Object.assign(o, patch); setLocal(a); } return o; }

/* ===== ĐẶT PHÒNG ===== */
async function createOrder(o) {
  if (!db) return { ok: true, offline: true };
  for (let i = 0; i < 3; i++) {
    let error = null, data = null;
    try {
      // Vẫn gửi total_price để bản CSDL chưa chạy migration giá vẫn nhận đơn. Sau khi có trigger, máy chủ ghi đè và select trả số đã tính.
      ({ data, error } = await db.from('bookings').insert({ booking_code: o.code, room: o.room, fullname: o.name, phone: o.phone, checkin: o.checkin, checkout: o.checkout, guests: o.guests, notes: o.notes, total_price: o.total, transfer_code: o.tcode, status: ST.WAIT, user_id: currentUser ? currentUser.id : null }).select('total_price').maybeSingle());
    } catch (e) { error = { message: String(e && e.message || e) }; }
    if (!error) {
      if (data && data.total_price != null && Number.isFinite(Number(data.total_price))) o.total = Number(data.total_price);
      return { ok: true };
    }
    if (error.code === '23505') { o.code = newCode(); o.tcode = o.code; continue; }
    return { ok: false, msg: error.message };
  }
  return { ok: false, msg: 'Trùng mã đơn, vui lòng thử lại.' };
}

$('booking-form-step1').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateDates()) return;
  if (db && !currentUser) { pendingBooking = true; openAuthModal('Vui lòng đăng nhập hoặc đăng ký để đặt dịch vụ. Thông tin bạn vừa điền được giữ nguyên.'); return; }
  if (!currentItem.name) { alert(D.toursBookable ? 'Vui lòng chọn hạng phòng hoặc tour.' : 'Vui lòng chọn hạng phòng.'); return; }
  if (!/\d/.test($('bk-guests').value)) { alert('Vui lòng ghi số khách bằng chữ số, ví dụ: 2 người lớn.'); return; }
  if (priceHold || (currentItem.rates && calculateTotal() === 0 && priceHold)) { alert('Kỳ ở này có đêm thứ Bảy. Nhà chưa niêm yết giá đêm thứ Bảy, bạn nhắn nhà để được báo trước khi đặt.'); return; }
  if (currentItem.rates && currentItem.maxGuests && guestCount() > currentItem.maxGuests) { alert('Mỗi phòng ở tối đa ' + currentItem.maxGuests + ' khách. Bạn đặt thêm phòng hoặc nhắn nhà để được hỗ trợ nhé.'); return; }
  const phone = $('bk-phone').value.trim();
  if (phone.replace(/\D/g, '').length < 9) { alert('Số điện thoại chưa hợp lệ.'); return; }
  const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true; const label = btn.textContent; btn.textContent = 'ĐANG TẠO ĐƠN...';
  const code = newCode();
  const withCombo = currentItem.rates && $('bk-combo') && $('bk-combo').checked;
  const o = { code, phone, room: currentItem.name + (withCombo ? ' + ' + ((D.combo && D.combo.name) || 'Combo') : ''), name: $('bk-name').value.trim(), checkin: $('bk-checkin').value, checkout: $('bk-checkout').value, guests: $('bk-guests').value.trim(), notes: $('bk-notes').value.trim() || 'Không có', total: calculateTotal(), tcode: code, status: ST.WAIT, created: new Date().toISOString() };
  const r = await createOrder(o);
  btn.disabled = false; btn.textContent = label;
  if (!r.ok) { alert('Chưa gửi được đơn: ' + r.msg + '\nBạn thử lại hoặc nhắn Facebook của nhà nhé.'); return; }
  o.synced = !r.offline;
  saveOrder(o); renderHistory(); openOrderView(o);
});

let currentOrder = null;
let pendingBooking = false; // khách bấm đặt khi chưa đăng nhập
let currentUser = null; // khách đã đăng nhập (do account.js cập nhật)
const accountNavHtml = () => (currentUser ? `<li><a href="javascript:void(0)" onclick="signOutUser()" title="${esc(currentUser.email || '')}">Đăng xuất</a></li>` : (db ? `<li><a href="javascript:void(0)" onclick="openAuthModal()">Đăng nhập</a></li>` : ''));
function openOrderView(o) { currentOrder = o; renderOrderView(); showStep(2); $('booking-modal').classList.add('active'); }
function renderOrderView() {
  const o = currentOrder, st = normStatus(o.status), total = Number(o.total) || 0;
  const money2 = (n) => Number(n).toLocaleString('vi-VN') + ' đ';
  const hasQR = bankOn() && total > 0;
  const hours = '<small>Nhà hỗ trợ 24/7. Nhắn tin bất cứ lúc nào, nhà sẽ phản hồi sớm nhất.</small> <small><a href="chinh-sach.html#hoan-huy" target="_blank" rel="noopener">Xem chính sách hoàn / hủy</a></small>';
  const contactOthers = [C.phone ? `<a href="tel:${esc(C.phone)}">📞 ${esc(C.phone)}</a>` : ''].filter(Boolean).join(' · ');
  let body = '';
  if (st === ST.WAIT) {
    const paidSoFar = Math.max(0, Number(o.payAmount) || 0);
    const due = Math.max(0, total - paidSoFar);
    const cardOn = ninepayCfg.enabled && total > 0 && due >= 10000;
    const depositPct = cardOn && paidSoFar === 0 ? ninepayCfg.depositPercent : null;
    const depositAmt = depositPct ? Math.floor(total * depositPct / 100) : 0;
    const deposited = paidSoFar > 0 ? `<div class="pay-note ok"><span>Đã đặt cọc qua 9Pay: </span><strong>${money2(paidSoFar)}</strong><span>. Còn lại: </span><strong>${money2(due)}</strong></div>` : '';
    if (hasQR && due > 0) {
      const qrBlock = `<h4 class="ov-h">QUÉT MÃ QR ĐỂ HOÀN TẤT ĐẶT PHÒNG</h4><p class="ov-sub">Vui lòng quét mã QR chuyển khoản giữ chỗ qua tài khoản nhà:</p>
        <button type="button" class="btn-submit-booking" data-ov="qr">Tạo mã QR đặt phòng</button>
        <table class="bank-info-table"><tr><td>Ngân hàng:</td><td>${esc(S.bank.bankName || S.bank.bankId)}</td></tr><tr><td>Số tài khoản:</td><td style="color:var(--accent-orange);font-size:16px;letter-spacing:1px">${esc(S.bank.accountNo)}</td></tr>${S.bank.accountName ? `<tr><td>Chủ tài khoản:</td><td style="font-weight:bold">${esc(S.bank.accountName)}</td></tr>` : ''}<tr><td>Số tiền:</td><td style="font-weight:bold;color:#059669">${money2(due)}</td></tr><tr><td>Cú pháp:</td><td id="ov-qr-note" style="font-family:monospace;font-weight:bold">${esc(transferBase())}</td></tr></table>
        <button type="button" class="btn-submit-booking" data-ov="paid">TÔI ĐÃ CHUYỂN KHOẢN XONG</button>`;
      const later = `<div class="ov-card"><strong>Chưa muốn thanh toán ngay?</strong><p>Đơn đã được lưu vào lịch sử của bạn. Bạn có thể xem lại, thanh toán sau hoặc trao đổi thêm với nhà trước khi chuyển khoản.</p>
          <div class="ov-row"><button type="button" class="oc-btn" data-ov="later">Lưu vào lịch sử, thanh toán sau</button><button type="button" class="oc-btn" data-ov="fb">Trao đổi với nhà qua Messenger</button></div></div>`;
      if (cardOn) {
        const kinds = depositAmt >= 10000 && depositAmt < due
          ? `<div class="pay-choice pay-amounts"><label><input type="radio" name="pay-kind" value="deposit" checked> <span>Đặt cọc ${depositPct}%: <strong>${money2(depositAmt)}</strong></span></label><label><input type="radio" name="pay-kind" value="full"> <span>Thanh toán đủ phần còn lại: <strong>${money2(due)}</strong></span></label></div>`
          : `<p class="ov-sub">Thanh toán đủ phần còn lại trên trang 9Pay: <strong>${money2(due)}</strong>.</p>`;
        body = `${deposited}<div class="pay-choice" role="radiogroup" aria-label="Cách thanh toán"><label class="on"><input type="radio" name="pay-method" value="vietqr" checked> <span>Chuyển khoản VietQR</span></label><label><input type="radio" name="pay-method" value="ninepay"> <span>Thẻ Visa/Mastercard, Apple Pay, Google Pay (qua 9Pay)</span></label></div><p class="pay-card-note">Thanh toán thẻ chỉ diễn ra trên trang bảo mật của 9Pay — Nhà của An không thu thập số thẻ.</p><div id="pay-vietqr">${qrBlock}</div><div id="pay-ninepay" hidden>${kinds}<button type="button" class="btn-submit-booking" data-ov="ninepay">THANH TOÁN QUA 9PAY</button></div>${later}`;
      } else {
        body = deposited + qrBlock + later;
      }
    } else if (cardOn) {
      body = `${deposited}<p class="pay-card-note">Thanh toán thẻ chỉ diễn ra trên trang bảo mật của 9Pay — Nhà của An không thu thập số thẻ.</p><p class="ov-sub">Thẻ Visa/Mastercard, Apple Pay, Google Pay (qua 9Pay)</p><button type="button" class="btn-submit-booking" data-ov="ninepay">THANH TOÁN QUA 9PAY</button>`;
    } else {
      body = `<div class="pay-note">Mức giá hoặc thông tin thanh toán của dịch vụ này sẽ được nhà gửi cho bạn qua Messenger. Bạn hãy nhắn kèm <strong>mã đơn</strong>.</div>
        <div class="ov-row"><button type="button" class="oc-btn" data-ov="fb">Trao đổi với nhà qua Messenger</button><button type="button" class="oc-btn" data-ov="later">Lưu vào lịch sử</button></div>`;
    }
    body += `<div class="ov-card support"><strong>🕑 Liên hệ homestay 24/7</strong><p>Cần hỏi thêm về phòng, giá, đường đi hay lịch trình? Nhắn nhà ngay, không cần thanh toán trước.</p>${hours}${contactOthers ? `<div class="ov-others">${contactOthers}</div>` : ''}</div>`;
  } else if (st === ST.PAID) {
    const paidMsg = o.payState === 'paid'
      ? '9Pay đã báo thanh toán thành công. Nhà đang xác nhận đơn. Bạn không cần chuyển khoản thêm.'
      : 'Đã ghi nhận bạn chuyển khoản. Nhà đang đối chiếu giao dịch.';
    body = `<div class="pay-note ok">${paidMsg}</div>
      <div class="ov-card confirm"><strong>📄 Nhận phiếu xác nhận dịch vụ chính thức</strong><p>Liên hệ homestay qua Messenger kèm <strong>mã đơn ${esc(o.code)}</strong> và ảnh chụp giao dịch. Nhà sẽ gửi phiếu xác nhận dịch vụ chính thức cho bạn.</p>
      <button type="button" class="btn-send-fb" data-ov="fb">LIÊN HỆ HOMESTAY ĐỂ NHẬN PHIẾU XÁC NHẬN</button>${hours}</div>`;
  } else if (st === ST.OK) {
    body = `<div class="pay-note ok">${esc(STMSG[st])}${o.note ? '<br><em>' + esc(o.note) + '</em>' : ''}</div>
      <div class="ov-card confirm"><strong>📄 Phiếu xác nhận dịch vụ chính thức</strong><p>Liên hệ homestay qua Messenger kèm mã đơn <strong>${esc(o.code)}</strong> để nhận phiếu.</p><button type="button" class="btn-send-fb" data-ov="fb">LIÊN HỆ HOMESTAY ĐỂ NHẬN PHIẾU XÁC NHẬN</button></div>`;
  } else {
    body = `<div class="pay-note ${(st === ST.CANCEL || st === ST.INVALID) ? 'bad' : 'ok'}">${esc(STMSG[st] || '')}${o.note ? '<br><em>' + esc(o.note) + '</em>' : ''}</div>`;
  }
  $('order-view').innerHTML = `<div class="booking-code-display">MÃ ĐƠN CỦA BẠN: <strong>${esc(o.code)}</strong><br>Hãy lưu mã này để tra cứu tình trạng đơn</div>
    <div style="text-align:center;margin:8px 0"><span class="oc-badge ${STCLASS[st] || ''}">${esc(st)}</span></div>
    <p class="ov-sum">${esc(o.room)} · ${esc(vdate(o.checkin))} → ${esc(vdate(o.checkout))} · ${total > 0 ? money2(total) : 'Chờ báo giá'}</p>
    ${body}
    <div class="ov-links"><a href="#" data-ov="copy">Sao chép nội dung đơn</a><a href="#" data-ov="track">Xem tình trạng đơn</a></div>`;
}
$('order-view').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ov]'); if (!b) return; e.preventDefault();
  const o = currentOrder; if (!o) return;
  const act = b.dataset.ov;
  if (act === 'fb') sendViaFacebook(o);
  else if (act === 'qr') {
    const content = transferQrContent();
    o.qrNote = content;
    const note = document.getElementById('ov-qr-note');
    if (note) note.textContent = content;
    let box = document.getElementById('ov-qr');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ov-qr';
      box.className = 'qr-container';
      b.parentNode.insertBefore(box, b);
    }
    const img = document.createElement('img');
    img.alt = 'VietQR';
    img.src = bookingQrUrl(content, Math.max(0, (Number(o.total) || 0) - (Number(o.payAmount) || 0)));
    box.replaceChildren(img);
  }
  else if (act === 'later') { closeBookingModal(); toast('Đã lưu đơn ' + o.code + ' vào lịch sử. Bạn có thể thanh toán sau.'); $('tra-cuu-don').scrollIntoView(); }
  else if (act === 'copy') { toast((await copyText(orderText(o))) ? 'Đã sao chép nội dung đơn' : 'Không sao chép được'); }
  else if (act === 'track') { closeBookingModal(); $('tra-cuu-don').scrollIntoView(); refreshHistory(); }
  else if (act === 'paid') await markPaid(o, b);
  else if (act === 'ninepay') await startNinepay(o, b);
});
$('order-view').addEventListener('change', (e) => {
  if (e.target && e.target.name === 'pay-method') syncPayChoice();
});
function syncPayChoice() {
  const v = (document.querySelector('input[name="pay-method"]:checked') || {}).value || 'vietqr';
  const q = $('pay-vietqr'), n = $('pay-ninepay');
  if (q) q.hidden = v !== 'vietqr';
  if (n) n.hidden = v !== 'ninepay';
  document.querySelectorAll('.pay-choice label').forEach((lb) => {
    const inp = lb.querySelector('input[name="pay-method"]');
    if (inp) lb.classList.toggle('on', inp.checked);
  });
}
async function startNinepay(o, btn) {
  if (!db || !S.supabase || !S.supabase.url) { toast('Nhà chưa bật thanh toán thẻ. Bạn dùng chuyển khoản VietQR giúp nhé.'); return; }
  const kindEl = document.querySelector('input[name="pay-kind"]:checked');
  const kind = kindEl && kindEl.value === 'deposit' ? 'deposit' : 'full';
  btn.disabled = true;
  const old = btn.textContent;
  btn.textContent = 'Đang chuyển sang trang thanh toán 9Pay...';
  try {
    const r = await fetch(S.supabase.url.replace(/\/$/, '') + '/functions/v1/ninepay-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: S.supabase.anonKey, Authorization: 'Bearer ' + S.supabase.anonKey },
      body: JSON.stringify({ action: 'create', code: o.code, kind, lang: window.getLang ? window.getLang() : 'vi' }),
    });
    const j = await r.json().catch(() => ({}));
    const portal = ninepayPortalUrl(j && j.url);
    if (!r.ok || !portal) { toast(NINE_ERR[j && j.code] || 'Chưa mở được trang thanh toán. Bạn chuyển khoản VietQR hoặc nhắn nhà nhé.'); btn.disabled = false; btn.textContent = old; return; }
    location.href = portal;
  } catch (e) {
    toast('Chưa mở được trang thanh toán. Bạn chuyển khoản VietQR hoặc nhắn nhà nhé.');
    btn.disabled = false; btn.textContent = old;
  }
}
async function markPaid(o, btn) {
  if (!db) { toast('Chưa kết nối cơ sở dữ liệu. Hãy nhắn Facebook để nhà xác nhận.'); return; }
  btn.disabled = true;
  const { data, error } = await db.rpc('mark_booking_paid', { p_code: o.code, p_phone: o.phone });
  btn.disabled = false;
  if (error) { toast('Chưa cập nhật được. Bạn thử lại hoặc nhắn Facebook nhé.'); return; }
  if (data) { o.status = ST.PAID; updateLocal(o.code, { status: ST.PAID }); toast('Đã ghi nhận thanh toán của bạn'); }
  renderOrderView(); renderHistory(); if (!data) refreshHistory();
}

/* ===== TRA CỨU ĐƠN + LỊCH SỬ ===== */
// Dữ liệu đơn lấy từ hệ thống (track_booking) — luôn là bản admin lưu mới nhất, giống nhau trên mọi máy
function rowToOrder(r) {
  return { code: r.booking_code, phone: '', room: r.room, name: r.fullname, checkin: r.checkin, checkout: r.checkout, guests: r.guests || '', notes: '', total: r.total_price, tcode: r.transfer_code || r.booking_code, status: r.status, review: r.review_status, note: r.admin_note || '', created: r.created_at, synced: true,
    roomNo: r.slip_room_no || '', promo: r.slip_promo || '', slipNote: r.slip_note || '', bankName: r.slip_bank_name || '', accountNo: r.slip_bank_account || '', accountName: r.slip_bank_holder || '',
    payState: r.pay_state || '', payAmount: Number(r.pay_amount) || 0, payMethod: r.pay_method || '' };
}
// Tham số vẽ phiếu: dùng chung cho tra cứu, lịch sử và trang phieu.html để phiếu ở đâu cũng giống nhau
function slipArgs(o) {
  const st = normStatus(o.status), done = st === ST.OK || st === ST.DONE, inv = st === ST.INVALID, total = Number(o.total) || 0;
  return { code: o.code, tcode: o.tcode || o.code, name: o.name, phone: o.phone || '', guests: o.guests || '', room: o.room, roomNo: o.roomNo || '', checkin: o.checkin, checkout: o.checkout, total, paid: done ? total : 0, promo: o.promo || '', extra: o.slipNote || '', bankName: o.bankName || '', accountNo: o.accountNo || '', accountName: o.accountName || '', hideBank: st !== ST.WAIT, invalid: inv, invalidReason: inv ? (o.note || '') : '', contact: st === ST.CONTACT, contactReason: st === ST.CONTACT ? (o.note || '') : '', nowStep: st === ST.DONE ? 3 : (done ? 2 : 1) };
}
const slipLink = (o) => location.origin + location.pathname.replace(/[^/]*$/, '') + 'phieu.html?ma=' + encodeURIComponent(o.code);
// Phần thêm khi khách tra mã đơn: ảnh phiếu đầy đủ + các mục hỗ trợ
function lookupExtras(o) {
  const st = normStatus(o.status), c = esc(o.code);
  const mapUrl = S.mapQuery ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.mapQuery) : '';
  const slip = st !== ST.CANCEL && window.NCA_slip ? `<div class="lk-slip"><div class="lk-title">📄 Phiếu ${st === ST.INVALID ? 'chờ tra soát' : (st === ST.CONTACT ? 'đặt phòng (cần liên hệ nhà)' : 'xác nhận đặt phòng')} của bạn</div><div class="lk-slip-box" id="lk-slip-${c}">${window.NCA_slip(slipArgs(o))}</div>
    <div class="oc-actions"><button class="oc-btn primary" data-act="png" data-code="${c}">🖼️ Tải ảnh phiếu</button><button class="oc-btn" data-act="slip" data-code="${c}">🖨️ In / Lưu PDF</button><button class="oc-btn" data-act="link" data-code="${c}">🔗 Sao chép link phiếu</button></div></div>` : '';
  const help = [
    `<button class="oc-btn" data-act="fb" data-code="${c}">💬 Nhắn Messenger kèm mã đơn</button>`,
    C.phone ? `<a class="oc-btn" href="tel:${esc(String(C.phone).replace(/[^\d+]/g, ''))}">📞 Gọi hotline ${esc(C.phone)}</a>` : '',
    `<button class="oc-btn" data-act="copycode" data-code="${c}">📋 Sao chép mã đơn</button>`,
    mapUrl ? `<a class="oc-btn" href="${esc(mapUrl)}" target="_blank" rel="noopener">🗺️ Chỉ đường đến nhà</a>` : '',
    '<a class="oc-btn" href="chinh-sach.html#hoan-huy" target="_blank" rel="noopener">↩️ Chính sách đổi / hủy</a>',
    '<a class="oc-btn" href="#faq">❓ Câu hỏi thường gặp</a>'
  ].filter(Boolean).join('');
  const tips = {
    [ST.WAIT]: 'Chuyển khoản đúng số tiền và ghi đúng nội dung chuyển khoản đang hiện để nhà nhận ra giao dịch của bạn ngay.',
    [ST.PAID]: 'Gửi ảnh chụp giao dịch kèm mã đơn qua Messenger để nhà xác nhận nhanh hơn.',
    [ST.INVALID]: 'Gửi ảnh chụp biên lai chuyển khoản thành công (thấy rõ ngày giờ, số tiền, nội dung) kèm mã đơn để nhà đối chiếu với sao kê.',
    [ST.OK]: 'Lưu ảnh phiếu trong điện thoại. Ngày đến, người đặt phòng mang CCCD hoặc VNeID; khách đi cùng gửi trước họ tên và số định danh.',
    [ST.DONE]: 'Cảm ơn bạn đã ở cùng nhà. Bạn có thể viết đánh giá để giúp khách sau.',
    [ST.CANCEL]: 'Nếu bạn đã chuyển khoản, nhắn nhà kèm mã đơn để được hướng dẫn hoàn tiền theo chính sách.',
    [ST.CONTACT]: 'Nhắn Messenger hoặc gọi hotline kèm mã đơn. Không cần chuyển thêm khoản tiền nào cho đến khi nhà xác nhận lại đơn.'
  };
  return slip + `<div class="lk-help"><div class="lk-title">🤝 Hỗ trợ cho đơn ${c}</div>${tips[st] ? `<p class="oc-note">${esc(tips[st])}</p>` : ''}<div class="oc-actions">${help}</div><p class="oc-note"><small>Nhà hỗ trợ 24/7. Khi nhắn, bạn chỉ cần gửi mã đơn — nhà xem được toàn bộ thông tin đơn.</small></p></div>`;
}
let h2cLoading = null;
function loadH2C() {
  if (window.html2canvas) return Promise.resolve();
  return h2cLoading || (h2cLoading = new Promise((ok, bad) => { const sc = document.createElement('script'); sc.src = 'vendor/html2canvas.min.js'; sc.onload = ok; sc.onerror = bad; document.head.appendChild(sc); }));
}
async function saveSlipImage(o) {
  // Luôn vẽ bản khổ ngang đầy đủ ngoài màn hình để ảnh giống phiếu in, dù khách đang xem trên điện thoại
  let el = null, tmp = null;
  { tmp = document.createElement('div'); tmp.style.cssText = 'position:fixed;left:-99999px;top:0;width:1060px'; tmp.innerHTML = window.NCA_slip(slipArgs(o)); document.body.appendChild(tmp); el = tmp.firstElementChild; }
  toast('Đang tạo ảnh phiếu...');
  try {
    await loadH2C();
    const canvas = await window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, windowWidth: 1100 });
    const a = document.createElement('a'); a.download = 'phieu-' + o.code + '.png'; a.href = canvas.toDataURL('image/png'); a.click();
    toast('Đã tải ảnh phiếu ' + o.code);
  } catch (e) { toast('Chưa tạo được ảnh, bạn dùng nút In / Lưu PDF nhé'); }
  finally { if (tmp) tmp.remove(); }
}
function orderCard(o, opt) {
  opt = opt || {};
  const st = normStatus(o.status), r = RANK[st] ?? 0, cancel = st === ST.CANCEL || st === ST.INVALID || st === ST.CONTACT, c = esc(o.code);
  const steps = STEPS.map((l, i) => `<li class="${!cancel && r >= i ? 'done' : ''}${!cancel && r === i ? ' now' : ''}"><span>${i + 1}</span>${l}</li>`).join('');
  const act = [];
  if (st === ST.WAIT) act.push(`<button class="oc-btn primary" data-act="pay" data-code="${c}">Tiếp tục thanh toán</button>`);
  if (st === ST.WAIT || st === ST.PAID || st === ST.OK || st === ST.INVALID || st === ST.CONTACT) act.push(`<button class="oc-btn" data-act="fb" data-code="${c}">${st === ST.OK ? 'Nhắn Facebook nhận phiếu xác nhận' : 'Gửi minh chứng qua Facebook'}</button>`);
  if (st !== ST.CANCEL && window.NCA_slip && !opt.lookup) act.unshift(`<button class="oc-btn primary" data-act="slip" data-code="${c}">Xem / in phiếu ${st === ST.INVALID ? 'chờ tra soát' : 'xác nhận'}</button>`);
  if (st === ST.OK || st === ST.DONE) {
    if (o.review === 'published') act.push('<span class="oc-chip ok">Đánh giá của bạn đã hiển thị ✓</span>');
    else if (o.review === 'pending') act.push('<span class="oc-chip">Đánh giá đang chờ nhà duyệt</span>');
    else if (db) act.push(`<button class="oc-btn" data-act="review" data-code="${c}">Viết đánh giá</button>`);
  }
  if (!opt.lookup) act.push(`<button class="oc-link" data-act="remove" data-code="${c}">Xóa khỏi lịch sử</button>`);
  const note = o.gone ? 'Không tìm thấy đơn này trên hệ thống của nhà (có thể đã được xóa).' : !o.synced && !db ? 'Đơn lưu trên thiết bị này. Hãy nhắn Facebook của nhà kèm mã đơn để được xác nhận.' : STMSG[st] || '';
  return `<div class="oc ${cancel ? 'is-cancel' : ''}"><div class="oc-head"><div><strong class="oc-code">${c}</strong><small>${esc(vdate(o.created ? localISO(new Date(o.created)) : ''))}</small></div><span class="oc-badge ${STCLASS[st] || ''}">${esc(st)}</span></div>
    <div class="oc-body"><strong>${esc(o.room)}</strong><br>${esc(vdate(o.checkin))} → ${esc(vdate(o.checkout))}${o.guests ? ' · ' + esc(o.guests) : ''} · ${Number(o.total) > 0 ? Number(o.total).toLocaleString('vi-VN') + ' đ' : 'Chờ báo giá'}${o.payState === 'paid' ? '<br><small>Thanh toán qua 9Pay</small>' : ''}${o.payState === 'partial' ? '<br><small>Đã đặt cọc qua 9Pay: <b>' + Number(o.payAmount).toLocaleString('vi-VN') + ' đ</b></small>' : ''}</div>
    ${cancel ? '' : `<ol class="oc-steps">${steps}</ol>`}
    ${NEXT[st] ? `<p class="oc-note oc-next"><strong>Bước tiếp theo:</strong> ${esc(NEXT[st])}${st === ST.CANCEL ? ' <a href="chinh-sach.html#hoan-huy" target="_blank" rel="noopener">Chính sách hoàn hủy</a>' : ''}</p>` : ''}
    <p class="oc-note">${esc(note)}${o.note ? '<br><em>Nhà nhắn: ' + esc(o.note) + '</em>' : ''}</p>
    <div class="oc-actions">${act.join('')}</div></div>`;
}
function renderHistory() {
  const list = getLocal(), box = $('order-history');
  if (db && !currentUser) { box.innerHTML = '<div class="oh-empty">Lịch sử đặt phòng là riêng tư, mỗi người chỉ xem được đơn của chính mình.<br><button type="button" class="oc-btn primary" style="margin-top:12px" onclick="openAuthModal()">Đăng nhập để xem lịch sử đơn</button><br><small>Có mã đơn? Nhập vào ô tra cứu phía trên, không cần đăng nhập.</small></div>'; return; }
  box.innerHTML = list.length ? list.map(orderCard).join('') : '<div class="oh-empty">Tài khoản của bạn chưa có đơn nào. Sau khi đặt phòng, đơn sẽ hiện ở đây trên mọi thiết bị bạn đăng nhập. Có mã đơn từ nhà? Nhập vào ô tra cứu phía trên.</div>';
}
let refreshing = false;
const phoneTail = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : null; };
async function refreshHistory() {
  if (!db || refreshing) return; refreshing = true;
  try {
    const list = getLocal(); const updates = {};
    await Promise.all(list.map(async (o) => {
      let res; try { res = await db.rpc('track_booking', { p_code: o.code, p_phone: phoneTail(o.phone) }); } catch (e) { return; }
      if (res.error) return;
      const r = res.data && res.data[0];
      updates[o.code] = r ? Object.assign(rowToOrder(r), { gone: false, phone: o.phone, notes: o.notes }) : { gone: true };
    }));
    const cur = getLocal(); cur.forEach((o) => { if (updates[o.code]) Object.assign(o, updates[o.code]); }); setLocal(cur);
  } finally { refreshing = false; renderHistory(); }
}
const lookupCache = {};
async function trackOrder() {
  const code = $('track-code').value.trim().toUpperCase(), phone = $('track-phone').value.trim(), out = $('track-result');
  const show = (cls, html) => { out.className = 'track-result ' + cls + ' show'; out.innerHTML = html; };
  const digits = phone.replace(/\D/g, '');
  if (!code && digits.length < 9) { show('notfound', 'Vui lòng nhập Mã đơn hoặc Số điện thoại đã dùng khi đặt phòng.'); return; }
  if (code && !/^[A-Z0-9]{6,20}$/.test(code)) { show('notfound', 'Mã đơn chưa đúng định dạng. Bạn kiểm tra lại giúp nhé.'); return; }
  if (!db) { show('notfound', 'Tra cứu trực tuyến chưa được bật. Bạn hãy nhắn Facebook của nhà kèm mã đơn để được kiểm tra.'); return; }
  if (code) {
    const prev = getLocal().find((x) => x.code === code);
    const tail = phoneTail(digits) || phoneTail(prev && prev.phone);
    let res; try { res = await db.rpc('track_booking', { p_code: code, p_phone: tail }); } catch (e) { res = { error: e }; }
    if (res.error) { show('notfound', 'Chưa tra cứu được lúc này, bạn vui lòng thử lại sau.'); return; }
    const r = res.data && res.data[0];
    if (!r) { show('notfound', 'Không tìm thấy đơn với mã này. Vui lòng kiểm tra lại Mã đơn.'); return; }
    const o = rowToOrder(r);
    if (digits.length >= 9) o.phone = digits;
    else if (prev && prev.phone) o.phone = prev.phone;
    else if (tail) o.phone = tail;
    lookupCache[o.code] = o;
    show('found', npBanner(o) + orderCard(o, { lookup: true }) + lookupExtras(o));
    if (currentUser) { saveOrder(o); renderHistory(); }
    scheduleNinepayPoll(o.code);
    return;
  }
  let res; try { res = await db.rpc('track_by_phone', { p_phone: phone }); } catch (e) { res = { error: e }; }
  if (res.error) { show('notfound', 'Chưa tra cứu được lúc này, bạn vui lòng thử lại sau.'); return; }
  const rows = res.data || [];
  if (!rows.length) { show('notfound', 'Không tìm thấy đơn nào với số điện thoại này. Bạn thử nhập Mã đơn nhé.'); return; }
  show('found', '<div class="oc-note">Tìm thấy ' + rows.length + ' đơn với số điện thoại này. Vì lý do riêng tư, chỉ hiện thông tin tối thiểu. Hãy nhập đủ <strong>Mã đơn</strong> để xem chi tiết.</div>' + rows.map((r) => { const st = normStatus(r.status); return `<div class="oc"><div class="oc-head"><div><strong class="oc-code">${esc(r.code_hint)}</strong><small>${esc(vdate((r.created_at || '').slice(0, 10)))}</small></div><span class="oc-badge ${STCLASS[st] || ''}">${esc(st)}</span></div><div class="oc-body">${esc(r.room)}</div></div>`; }).join(''));
}
function npBanner(o) {
  const np = new URLSearchParams(location.search).get('np') || '';
  if (!np) return '';
  const st = normStatus(o.status);
  if (o.payState === 'paid' || st === ST.PAID || st === ST.OK || st === ST.DONE) return '<div class="pay-note ok">9Pay đã báo thanh toán thành công. Nhà đang xác nhận đơn. Bạn không cần chuyển khoản thêm.</div>';
  if (o.payState === 'partial') return '<div class="pay-note ok">Đã ghi nhận khoản đặt cọc qua 9Pay. Phần còn lại bạn chuyển khoản hoặc thanh toán tiếp bằng thẻ.</div>';
  if (np === 'failed') return '<div class="pay-note bad">Giao dịch thẻ chưa thành công. Đơn vẫn chờ thanh toán. Bạn thử lại hoặc chuyển khoản VietQR.</div>';
  return '<div class="pay-note">9Pay đang gửi kết quả thanh toán. Bạn bấm Tra cứu lại sau một lát nếu trạng thái chưa đổi.</div>';
}
let npTries = 0;
function scheduleNinepayPoll(code) {
  const np = new URLSearchParams(location.search).get('np') || '';
  if (!np || npTries >= 4) return;
  const o = lookupCache[code];
  if (!o) return;
  const st = normStatus(o.status);
  if (o.payState === 'paid' || o.payState === 'partial' || st === ST.PAID || st === ST.OK || st === ST.DONE || st === ST.CANCEL) return;
  npTries += 1;
  setTimeout(() => { if ($('track-code') && $('track-code').value.trim().toUpperCase() === code) trackOrder(); }, 2000);
}
function onOrderAction(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const o = getLocal().find((x) => x.code === b.dataset.code) || lookupCache[b.dataset.code]; if (!o) return;
  const act = b.dataset.act;
  if (act === 'pay') openOrderView(o);
  else if (act === 'fb') sendViaFacebook(o);
  else if (act === 'review') openReview(o);
  else if (act === 'slip') openPhieu(o);
  else if (act === 'png') saveSlipImage(o);
  else if (act === 'link') copyText(slipLink(o)).then((ok) => toast(ok ? 'Đã sao chép link phiếu. Mở được trên mọi máy, không cần đăng nhập.' : slipLink(o)));
  else if (act === 'copycode') copyText(o.code).then((ok) => toast(ok ? 'Đã sao chép mã đơn ' + o.code : o.code));
  else if (act === 'remove' && confirm('Xóa đơn này khỏi lịch sử trên thiết bị? (Đơn vẫn được lưu ở nhà)')) { setLocal(getLocal().filter((x) => x.code !== o.code)); renderHistory(); }
}
$('order-history').addEventListener('click', onOrderAction);
$('track-result').addEventListener('click', onOrderAction);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshHistory(); });

/* ===== PHIẾU XÁC NHẬN (khách xem, in, lưu PDF) ===== */
function openPhieu(o) {
  let m = document.getElementById('phieu-modal');
  if (!m) { m = document.createElement('div'); m.id = 'phieu-modal'; m.className = 'modal-overlay'; document.body.appendChild(m); m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-p="close"]')) m.classList.remove('active'); if (e.target.closest('[data-p="print"]')) window.NCA_printLand('print-phieu'); if (e.target.closest('[data-p="png"]') && m.onpng) m.onpng();
  }); }
  m.innerHTML = `<div class="modal-box" style="max-width:1100px;padding:14px;background:#fff"><span class="modal-close" data-p="close">&times;</span><div style="overflow:auto">${window.NCA_slip(slipArgs(o))}</div><div style="text-align:center;margin-top:12px"><button type="button" class="oc-btn primary" data-p="print">In / Lưu PDF</button> <button type="button" class="oc-btn" data-p="png">🖼️ Tải ảnh phiếu</button> <button type="button" class="oc-btn" data-p="close">Đóng</button></div></div>`;
  m.onpng = () => saveSlipImage(o);
  m.classList.add('active');
}

/* ===== VIẾT ĐÁNH GIÁ (sau khi đặt phòng thành công; hiện lên web khi nhà duyệt) ===== */
let reviewFor = null, reviewRating = 5;
function setStars(n) { reviewRating = n; document.querySelectorAll('#rv-stars button').forEach((b) => b.classList.toggle('on', Number(b.dataset.n) <= n)); }
function openReview(o) { reviewFor = o; setStars(5); $('rv-text').value = ''; $('rv-for').textContent = `Đơn ${o.code} - ${o.room}`; $('review-modal').classList.add('active'); }
function closeReview() { $('review-modal').classList.remove('active'); }
$('rv-stars').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setStars(Number(b.dataset.n)); });
async function submitReview() {
  const text = $('rv-text').value.trim();
  if (text.length < 5) { toast('Bạn hãy viết thêm vài chữ nhé'); return; }
  if (!db || !reviewFor) return;
  const btn = $('rv-send'); btn.disabled = true;
  let res; try { res = await db.rpc('submit_review', { p_code: reviewFor.code, p_phone: reviewFor.phone || '', p_rating: reviewRating, p_content: text }); } catch (e) { res = { error: e }; }
  btn.disabled = false;
  const msg = { ok: 'Cảm ơn bạn! Đánh giá sẽ hiển thị sau khi nhà duyệt.', exists: 'Bạn đã gửi đánh giá cho đơn này rồi.', not_allowed: 'Chỉ viết được đánh giá sau khi đặt phòng thành công.', not_found: 'Không tìm thấy đơn.', invalid: 'Nội dung đánh giá chưa hợp lệ.' };
  if (res.error) { toast('Chưa gửi được đánh giá, bạn thử lại sau nhé'); return; }
  toast(msg[res.data] || 'Đã gửi');
  if (res.data === 'ok' || res.data === 'exists') { updateLocal(reviewFor.code, { review: 'pending' }); closeReview(); renderHistory(); }
}

/* ===== KHỞI TẠO ===== */
(async function init() {
  await loadSiteSettings();
  renderContacts();
  if (chref('facebook')) { $('hero-fb').href = chref('facebook'); $('sb-fb').href = chref('facebook'); } else { $('hero-fb').hidden = true; $('sb-fb').hidden = true; }
  $('map-frame').src = 'https://www.google.com/maps?q=' + encodeURIComponent(S.mapQuery) + '&output=embed';
  $('map-link').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.mapQuery);
  buildNav();
  setupIntroVideo(); setupStoryAndHero(); loadServices(); loadExplore(); loadCoffee(); renderNews(); $('ask-cloud').addEventListener('click', askCloud);
  await Promise.all([loadRooms(), loadTours(), loadGallery(), loadReviews(), loadFAQ(), loadNinepay()]);
  renderOffers();
  syncLodgingPrice(); populateRoomSelect(); buildNav(); renderHistory(); refreshHistory(); goHash();
  setTimeout(() => { if (!userMoved) goHash(); }, 700);
  const ma = (new URLSearchParams(location.search).get('ma') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (ma) { $('track-code').value = ma; await trackOrder(); $('tra-cuu-don').scrollIntoView(); }
})();
