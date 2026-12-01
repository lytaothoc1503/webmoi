// Chặn agent Cursor sửa file ngoài lane đang giữ. Cursor gọi qua .cursor/hooks.json.
const fs = require('fs');
const path = require('path');
const { duocSua } = require('./phan-cong');

const CONG_CU_GHI = /write|edit|delete|strreplace|search_replace|apply_patch|notebook/i;
const LANE = new Set(['may-chu', 'noi-dung', 'giao-dien', 'phieu', 'quan-tri', 'cong-vao', 'kiem-tra']);

function traLoi(obj) {
  process.stdout.write(JSON.stringify(obj));
}

function docHet(cb) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { raw += d; });
  process.stdin.on('end', () => cb(raw));
}

function duong(inp) {
  return inp.path || inp.file_path || inp.target_file || inp.file || inp.filePath || '';
}

docHet((raw) => {
  let input = {};
  try { input = raw.trim() ? JSON.parse(raw) : {}; } catch (e) { traLoi({ permission: 'allow' }); return; }
  const ten = String(input.tool_name || input.toolName || '');
  if (!CONG_CU_GHI.test(ten)) { traLoi({ permission: 'allow' }); return; }
  const inp = input.tool_input || input.input || {};
  const file = duong(inp);
  if (!file) { traLoi({ permission: 'allow' }); return; }
  let oldS = inp.old_string != null ? inp.old_string : inp.oldString;
  const newS = inp.new_string != null ? inp.new_string : (inp.newString != null ? inp.newString : (inp.contents != null ? inp.contents : inp.content));
  if (oldS == null && newS != null) {
    try { oldS = fs.readFileSync(path.resolve(file), 'utf8'); } catch (e) { oldS = null; }
  }
  const loai = String(input.subagent_type || input.subagentType || '').toLowerCase();
  if (loai === 'ra-soat') {
    traLoi({ permission: 'deny', agent_message: 'Agent rà soát chỉ được đọc, không sửa file.' });
    return;
  }
  const quyet = duocSua(file, 'cursor', { old: oldS, neu: newS, laneBuoc: LANE.has(loai) ? loai : '' });
  if (!quyet.ok) traLoi({ permission: 'deny', agent_message: quyet.message });
  else traLoi({ permission: 'allow' });
});
