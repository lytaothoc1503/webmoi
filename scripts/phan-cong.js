// Phân công AI agent theo lane. Chạy: node scripts/phan-cong.js
// Lệnh: xem | giao "<việc>" | nhan | tra | kiem-tra | loi-nho | chia-se | tu-kiem
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const root = path.join(__dirname, '..');
const soDoPath = path.join(root, 'docs', 'agents', 'phan-cong.json');
const khoaPath = path.join(root, 'docs', 'agents', 'khoa-viec.json');

function docJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function botDau(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

function khop(rule, file) {
  const f = String(file || '').replace(/\\/g, '/');
  return rule.endsWith('/') ? f.startsWith(rule) : f === rule;
}

function laneCuaFile(file, soDo) {
  const f = String(file || '').replace(/\\/g, '/');
  let best = null;
  let bestLen = -1;
  for (const lane of soDo.lane) {
    for (const rule of lane.file) {
      if (khop(rule, f) && rule.length > bestLen) {
        best = lane;
        bestLen = rule.length;
      }
    }
  }
  return best;
}

function boQua(file, soDo) {
  const f = String(file).replace(/\\/g, '/');
  return (soDo.boQua || []).some((rule) => khop(rule, f)) || f === 'docs/agents/khoa-viec.json';
}

function coTu(text, kw) {
  const t = botDau(text);
  const k = botDau(kw);
  if (!k) return false;
  if (k.length >= 5) return t.includes(k);
  const re = new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
  return re.test(t);
}

function chamDiem(text, soDo) {
  return soDo.lane.filter((lane) => (lane.tuKhoa || []).some((kw) => coTu(text, kw)));
}

function sapXep(lanes, soDo) {
  const thu = soDo.thuTuLuong || [];
  return [...lanes].sort((a, b) => thu.indexOf(a.id) - thu.indexOf(b.id));
}

function chiaDot(lanes, soDo) {
  const song = new Set(soDo.songSong || []);
  const dots = [];
  for (const lane of sapXep(lanes, soDo)) {
    const last = dots[dots.length - 1];
    if (last && last.every((x) => song.has(x.id)) && song.has(lane.id)) last.push(lane);
    else dots.push([lane]);
  }
  return dots;
}

function conHan(k, soDo, bayGio) {
  const luc = Date.parse(k.luc);
  if (!Number.isFinite(luc)) return false;
  return (bayGio || Date.now()) - luc < (soDo.hetHanGio || 6) * 3600 * 1000;
}

function docKhoa(soDo) {
  let raw = { khoa: [] };
  try { raw = docJson(khoaPath); } catch (e) { raw = { khoa: [] }; }
  const khoa = Array.isArray(raw.khoa) ? raw.khoa : [];
  const bayGio = Date.now();
  return {
    con: khoa.filter((k) => conHan(k, soDo, bayGio)),
    het: khoa.filter((k) => !conHan(k, soDo, bayGio)),
  };
}

function ghiKhoa(khoa) {
  fs.writeFileSync(khoaPath, JSON.stringify({ khoa }, null, 2) + '\n');
}

function inLane(lane) {
  console.log('- ' + lane.ten + ' (' + lane.id + ') — ' + lane.tang);
  console.log('  Việc: ' + lane.viec);
  console.log('  File: ' + lane.file.join(', '));
}

function lenhNhan(lane, agent) {
  return 'node scripts/phan-cong.js nhan --lane ' + lane.id + ' --agent ' + (agent || 'codex') + ' --viec "..."';
}

function xem() {
  const soDo = docJson(soDoPath);
  const { con, het } = docKhoa(soDo);
  console.log('Luồng một lượt khách mở web:');
  soDo.luong.forEach((b, i) => console.log((i + 1) + '. ' + b));
  console.log('\nMô hình: để Auto trong Cursor (Settings → Models). Repo không khóa một hãng.');
  console.log('Mỗi agent một lane. Lane đang khóa thì agent khác không sửa file của lane đó.');
  console.log('Giao diện, phiếu và quản trị không chung file nên được làm song song, sau máy chủ và nội dung.\n');
  for (const lane of sapXep(soDo.lane, soDo)) {
    inLane(lane);
    const giu = con.filter((k) => k.lane === lane.id);
    if (giu.length) console.log('  Đang khóa: ' + giu.map((k) => k.agent + ' — ' + k.viec).join('; '));
    else console.log('  Đang trống.');
  }
  if (het.length) console.log('\nKhóa hết hạn (không còn chặn): ' + het.map((k) => k.lane + '/' + k.agent).join(', '));
  console.log('\nGiao việc: node scripts/phan-cong.js giao "mô tả việc"');
}

function giao(text, agent) {
  const soDo = docJson(soDoPath);
  const moTa = String(text || '').trim();
  if (!moTa) {
    console.error('Thiếu mô tả. Ví dụ: node scripts/phan-cong.js giao "sửa giá phòng trên trang chủ"');
    return 2;
  }
  const lanes = chamDiem(moTa, soDo);
  if (!lanes.length) {
    console.error('Chưa đoán được lane cho: ' + moTa);
    console.error('Chạy node scripts/phan-cong.js xem rồi chọn một lane.');
    return 2;
  }
  const dots = chiaDot(lanes, soDo);
  const { con } = docKhoa(soDo);
  if (dots.length === 1 && dots[0].length === 1) {
    console.log('Một agent làm lane ' + dots[0][0].ten + '. Lane khác không đụng file này.');
  } else {
    console.log('Chia ' + lanes.length + ' lane. Làm từng đợt, không sửa cùng lúc trên cùng file.');
  }
  dots.forEach((dot, i) => {
    const song = dot.length > 1;
    console.log('\nĐợt ' + (i + 1) + (song ? ' (song song, không chung file)' : '') + ':');
    for (const lane of dot) {
      inLane(lane);
      const giu = con.find((k) => k.lane === lane.id);
      if (giu) console.log('  Đang khóa bởi ' + giu.agent + ': ' + giu.viec);
      console.log('  Nhận: ' + lenhNhan(lane, agent));
    }
  });
  console.log('\nChỉ nhận lane của đợt đang tới. Xong thì trả khóa rồi mới sang đợt sau.');
  return 0;
}

function lay(argv, ten) {
  const i = argv.indexOf('--' + ten);
  if (i === -1 || !argv[i + 1] || argv[i + 1].startsWith('--')) return '';
  return argv[i + 1];
}

function co(argv, ten) {
  return argv.includes('--' + ten);
}

function nhan(argv) {
  const soDo = docJson(soDoPath);
  const laneId = lay(argv, 'lane');
  const agent = lay(argv, 'agent');
  const viec = lay(argv, 'viec').trim();
  const lane = soDo.lane.find((x) => x.id === laneId);
  if (!lane) {
    console.error('Lane không có: ' + (laneId || '(trống)') + '. Chạy lệnh xem.');
    return 1;
  }
  if (!soDo.agent.includes(agent)) {
    console.error('Agent phải là một trong: ' + soDo.agent.join(', '));
    return 1;
  }
  if (!viec || viec.length > 160) {
    console.error('Cần --viec, ngắn hơn 160 ký tự.');
    return 1;
  }
  if (/\d{8,}/.test(viec)) {
    console.error('Không ghi số điện thoại, số tài khoản hay mã dài vào mô tả việc.');
    return 1;
  }
  const { con } = docKhoa(soDo);
  const giu = con.find((k) => k.lane === laneId && k.agent !== agent);
  if (giu) {
    console.error('Lane ' + laneId + ' đang do ' + giu.agent + ' giữ: ' + giu.viec);
    console.error('Chọn lane khác, hoặc đợi khóa hết hạn (' + soDo.hetHanGio + ' giờ).');
    return 1;
  }
  const dangGiu = con.find((k) => k.agent === agent && k.lane !== laneId);
  if (dangGiu) {
    console.error(agent + ' đang giữ lane ' + dangGiu.lane + '. Trả khóa đó trước khi nhận lane khác.');
    return 1;
  }
  const moi = { lane: laneId, agent, viec, luc: new Date().toISOString() };
  const conLai = con.filter((k) => !(k.lane === laneId && k.agent === agent));
  ghiKhoa(conLai.concat(moi));
  console.log('Đã khóa lane ' + lane.ten + ' cho ' + agent + '.');
  console.log('File được sửa: ' + lane.file.join(', '));
  console.log('Việc tiếp: commit riêng docs/agents/khoa-viec.json rồi git push, sau đó mới sửa file khác.');
  console.log('Xong: node scripts/phan-cong.js tra --lane ' + laneId + ' --agent ' + agent);
  return 0;
}

function tra(argv) {
  const soDo = docJson(soDoPath);
  const laneId = lay(argv, 'lane');
  const agent = lay(argv, 'agent');
  const { con } = docKhoa(soDo);
  const giu = con.find((k) => k.lane === laneId);
  if (!giu) {
    console.error('Lane ' + (laneId || '(trống)') + ' không có khóa còn hạn.');
    return 1;
  }
  if (giu.agent !== agent && !co(argv, 'bat-buoc')) {
    console.error('Khóa này của ' + giu.agent + '. Đúng agent mới trả được. Chủ nhà thêm --bat-buoc nếu cần gỡ.');
    return 1;
  }
  ghiKhoa(con.filter((k) => k.lane !== laneId));
  console.log('Đã trả lane ' + laneId + '. Agent khác nhận được.');
  return 0;
}

function fileDangSua() {
  let out = '';
  try {
    out = cp.execFileSync('git', ['status', '--porcelain', '-uall'], { cwd: root, encoding: 'utf8' });
  } catch (e) {
    return [];
  }
  const files = [];
  for (const line of out.split('\n')) {
    if (line.length < 4) continue;
    let p = line.slice(3).trim();
    if (p.includes(' -> ')) p = p.split(' -> ').pop().trim();
    if (p.startsWith('"') && p.endsWith('"')) p = p.slice(1, -1);
    files.push(p.replace(/\\/g, '/'));
  }
  return files;
}

function chiSuaDongV(file) {
  let diff = '';
  try {
    diff = cp.execFileSync('git', ['diff', '-U0', '--', file], { cwd: root, encoding: 'utf8' });
    diff += '\n' + cp.execFileSync('git', ['diff', '--cached', '-U0', '--', file], { cwd: root, encoding: 'utf8' });
  } catch (e) {
    return false;
  }
  const real = diff.split('\n').filter((l) => (l.startsWith('+') || l.startsWith('-')) && !l.startsWith('+++') && !l.startsWith('---'));
  return real.length > 0 && real.every((l) => /\?v=/.test(l));
}

function kiemTra(argv) {
  const soDo = docJson(soDoPath);
  const agent = lay(argv, 'agent');
  const files = fileDangSua().filter((f) => !boQua(f, soDo));
  if (!files.length) {
    console.log('Không có file sửa. Không có xung đột lane.');
    return 0;
  }
  const { con } = docKhoa(soDo);
  const loi = [];
  const theoLane = new Map();
  for (const file of files) {
    const lane = laneCuaFile(file, soDo);
    if (!lane) {
      loi.push(file + ': chưa thuộc lane nào. Thêm vào docs/agents/phan-cong.json trước khi sửa.');
      continue;
    }
    const chiV = (soDo.suaDongV || []).includes(file) && chiSuaDongV(file);
    if (chiV) {
      console.log(file + ': chỉ đổi ?v=, không tính là đụng lane ' + lane.ten + '.');
      continue;
    }
    if (!theoLane.has(lane.id)) theoLane.set(lane.id, []);
    theoLane.get(lane.id).push(file);
    const giu = con.find((k) => k.lane === lane.id);
    if (agent) {
      if (!giu) loi.push(file + ': lane ' + lane.id + ' chưa được ' + agent + ' nhận. Chạy lệnh nhan trước.');
      else if (giu.agent !== agent) loi.push(file + ': lane ' + lane.id + ' đang do ' + giu.agent + ' giữ (' + giu.viec + ').');
    } else if (giu) {
      console.log(file + ': thuộc lane ' + lane.ten + ', đang khóa bởi ' + giu.agent + '.');
    } else {
      console.log(file + ': thuộc lane ' + lane.ten + '.');
    }
  }
  if (loi.length) {
    console.error('PHÂN CÔNG KHÔNG ĐẠT:\n- ' + loi.join('\n- '));
    return 1;
  }
  if (theoLane.size > 1 && !agent) {
    console.error('File đang sửa trải ' + theoLane.size + ' lane. Tách việc rồi nhận từng lane.');
    console.error('Gợi ý: node scripts/phan-cong.js giao "mô tả việc"');
    return 2;
  }
  console.log('Phân công đạt: ' + (theoLane.size || 0) + ' lane, ' + files.length + ' file.');
  return 0;
}

function loiNho(text, agent) {
  const soDo = docJson(soDoPath);
  const moTa = String(text || '').trim();
  const lanes = chamDiem(moTa, soDo);
  if (!lanes.length) {
    console.error('Chưa đoán được lane. Sửa mô tả hoặc chạy lệnh xem.');
    return 2;
  }
  const dots = chiaDot(lanes, soDo);
  const dot = dots[0];
  const lane = dot[0];
  const camFile = soDo.lane.filter((x) => x.id !== lane.id).map((x) => x.file[0]);
  const dong = [];
  dong.push('Bạn là agent lane "' + lane.ten + '" (' + lane.id + ') của web Nhà của An.');
  dong.push('Việc: ' + (moTa || lane.viec));
  dong.push('Chỉ được sửa: ' + lane.file.join(', ') + '.');
  dong.push('Cấm sửa file lane khác, ví dụ: ' + camFile.join(', ') + '.');
  if (dot.length > 1) dong.push('Đợt này còn lane song song ' + dot.slice(1).map((x) => x.id).join(', ') + '. Không nhận giúp lane đó.');
  if (dots.length > 1) dong.push('Còn ' + (dots.length - 1) + ' đợt sau. Dừng khi xong lane này.');
  dong.push('Quy tắc:');
  soDo.cam.forEach((c) => dong.push('- ' + c));
  dong.push('Trước khi sửa: node scripts/phan-cong.js nhan --lane ' + lane.id + ' --agent ' + (agent || 'chatgpt') + ' --viec "' + moTa.slice(0, 80) + '"');
  dong.push('Xong: node scripts/kiem-tra.js rồi node scripts/phan-cong.js tra --lane ' + lane.id + ' --agent ' + (agent || 'chatgpt'));
  console.log(dong.join('\n'));
  return 0;
}

function ruleChong(a, b) {
  const da = a.endsWith('/');
  const db = b.endsWith('/');
  if (!da && !db) return a === b;
  if (da && !db) return b.startsWith(a);
  if (!da && db) return a.startsWith(b);
  return a.startsWith(b) || b.startsWith(a);
}

function tuKiem() {
  const loi = [];
  let soDo;
  try { soDo = docJson(soDoPath); } catch (e) { console.error('phan-cong.json không đọc được: ' + e.message); return false; }
  const ids = soDo.lane.map((l) => l.id);
  if (new Set(ids).size !== ids.length) loi.push('Có lane trùng id');
  const thu = soDo.thuTuLuong || [];
  if (thu.length !== ids.length || ids.some((id) => !thu.includes(id))) loi.push('thuTuLuong phải đúng các lane, mỗi lane một lần');
  for (let i = 0; i < soDo.lane.length; i++) {
    for (let j = i + 1; j < soDo.lane.length; j++) {
      for (const a of soDo.lane[i].file) for (const b of soDo.lane[j].file) {
        if (ruleChong(a, b)) loi.push(soDo.lane[i].id + ' và ' + soDo.lane[j].id + ' cùng giữ ' + a + ' / ' + b);
      }
    }
  }
  const mau = [
    ['sửa giá phòng', ['noi-dung']],
    ['sửa nút đặt phòng trên trang chủ', ['giao-dien']],
    ['phiếu in pdf cho đối tác', ['phieu']],
    ['đối soát hoàn trả trong admin', ['quan-tri']],
    ['thêm migration rls trên supabase', ['may-chu']],
    ['sửa dns cloudflare và hosting', ['cong-vao']],
    ['sửa script kiểm tra', ['kiem-tra']],
    ['sửa giá phòng và nút đặt phòng trên trang chủ', ['noi-dung', 'giao-dien']],
  ];
  for (const [cau, mong] of mau) {
    const ra = sapXep(chamDiem(cau, soDo), soDo).map((l) => l.id);
    if (ra.join(',') !== mong.join(',')) loi.push('Câu "' + cau + '" ra ' + (ra.join(', ') || '(trống)') + ', mong ' + mong.join(', '));
  }
  const phai = {
    'index.html': 'giao-dien', 'app.js': 'giao-dien', 'data.js': 'noi-dung', 'config.js': 'noi-dung',
    'admin.html': 'quan-tri', 'phieu.js': 'phieu', 'supabase/config.toml': 'may-chu',
    'cloudflare/thong-bao/index.js': 'cong-vao', 'scripts/kiem-tra.js': 'kiem-tra', 'CNAME': 'cong-vao',
    '.cursor/rules/phan-cong.mdc': 'kiem-tra',
  };
  for (const [file, id] of Object.entries(phai)) {
    const lane = laneCuaFile(file, soDo);
    if (!lane || lane.id !== id) loi.push(file + ' phải thuộc ' + id);
  }
  if (loi.length) {
    console.error('SƠ ĐỒ PHÂN CÔNG SAI:\n- ' + loi.join('\n- '));
    return false;
  }
  return true;
}

function chiaSe(text) {
  const tep = path.join(root, 'docs', 'agents', 'mau-chia-se-chatgpt.md');
  const mau = fs.readFileSync(tep, 'utf8');
  const khoi = mau.split('```');
  const than = (khoi[1] || mau).trim();
  const viec = String(text || '').trim() || '(để trống nếu chỉ muốn ChatGPT tự đề xuất)';
  console.log(than.replace('{{VIEC}}', viec));
  return 0;
}

function moTaConLai(argv) {
  const tuViec = lay(argv, 'viec');
  if (tuViec) return tuViec;
  return argv.slice(1).filter((a) => !a.startsWith('--')).join(' ').trim();
}

function main() {
  const argv = process.argv.slice(2);
  const lenh = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'xem';
  const agent = lay(argv, 'agent');
  let ma = 0;
  if (lenh === 'xem') xem();
  else if (lenh === 'giao') ma = giao(moTaConLai(argv), agent || 'codex');
  else if (lenh === 'nhan') ma = nhan(argv);
  else if (lenh === 'tra') ma = tra(argv);
  else if (lenh === 'kiem-tra') ma = kiemTra(argv);
  else if (lenh === 'loi-nho') ma = loiNho(moTaConLai(argv), agent || 'chatgpt');
  else if (lenh === 'chia-se') ma = chiaSe(moTaConLai(argv));
  else if (lenh === 'tu-kiem') ma = tuKiem() ? 0 : 1;
  else {
    console.error('Lệnh không có: ' + lenh);
    console.error('Dùng: xem | giao | nhan | tra | kiem-tra | loi-nho | chia-se | tu-kiem');
    ma = 1;
  }
  process.exit(ma);
}

function chiLaDongV(a, b) {
  const strip = (s) => String(s).replace(/\?v=[^"'\s]*/g, '?v=');
  return strip(a) === strip(b) && /\?v=/.test(String(a) + String(b));
}

function duocSua(file, agent, tuyChon) {
  const soDo = docJson(soDoPath);
  let f = String(file || '').replace(/\\/g, '/');
  const goc = root.replace(/\\/g, '/');
  if (f.startsWith(goc + '/')) f = f.slice(goc.length + 1);
  if (f.startsWith('./')) f = f.slice(2);
  if (!f || boQua(f, soDo)) return { ok: true, message: '' };
  const lane = laneCuaFile(f, soDo);
  if (!lane) return { ok: false, message: f + ': chưa thuộc lane nào.' };
  const { con } = docKhoa(soDo);
  const giu = con.find((k) => k.lane === lane.id);
  const cuaMinh = con.some((k) => k.agent === agent);
  const oldS = tuyChon && tuyChon.old;
  const newS = tuyChon && tuyChon.neu;
  const chiV = (soDo.suaDongV || []).includes(f) && oldS != null && newS != null && chiLaDongV(oldS, newS);
  if (chiV && cuaMinh) return { ok: true, message: '' };
  const laneBuoc = tuyChon && tuyChon.laneBuoc;
  if (laneBuoc && laneBuoc !== lane.id) return { ok: false, message: 'Agent ' + laneBuoc + ' không sửa file của lane ' + lane.id + '.' };
  if (!giu) return { ok: false, message: 'Lane ' + lane.id + ' chưa được nhận. Chạy: node scripts/phan-cong.js nhan --lane ' + lane.id + ' --agent ' + agent + ' --viec "..."' };
  if (giu.agent !== agent) return { ok: false, message: 'Lane ' + lane.id + ' đang do ' + giu.agent + ' giữ: ' + giu.viec };
  return { ok: true, message: '' };
}

if (require.main === module) main();
module.exports = { tuKiem, duocSua, laneCuaFile };
