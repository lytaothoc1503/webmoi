const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { laneCuaFile } = require('./phan-cong');

const soDoPath = 'docs/agents/phan-cong.json';
const maCommit = /^[a-f0-9]{40}$/;

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
}

function fileThayDoi(moc, dau) {
  const entries = git('diff', '--raw', '-z', '--no-abbrev', '--no-renames', moc, dau, '--').split('\0');
  const files = [];
  for (let i = 0; i < entries.length - 1; i += 2) {
    const [oldMode, newMode, oldBlob, newBlob, status] = entries[i].slice(1).split(' ');
    files.push({ path: entries[i + 1], oldMode, newMode, oldBlob, newBlob, status });
  }
  return files;
}

function chiDoiPhienBanJs(file, jsDaSua) {
  if (file.status !== 'M' || file.oldMode !== file.newMode || !/^100(?:644|755)$/.test(file.oldMode)) return false;

  const truoc = git('cat-file', 'blob', file.oldBlob).split('\n');
  const sau = git('cat-file', 'blob', file.newBlob).split('\n');
  if (truoc.length !== sau.length) return false;

  // Chỉ nhận src của thẻ script dùng đường dẫn JS nội bộ và tham số v.
  const src = /^(\s*<script\b(?:\s+[\w:-]+(?:\s*=\s*(?:"[^"<>]*"|'[^'<>]*'|[^\s"'=<>]+))?)*?\s+src\s*=\s*(["'])(?:\.\/)?([\w./-]+\.js)\?v=)([^"'&?#\s<>]+)(\2[^<>]*>[^\n]*)$/i;
  return truoc.every((dong, i) => {
    if (dong === sau[i]) return true;
    const cu = dong.match(src);
    const moi = sau[i].match(src);
    return cu && moi && cu[1] === moi[1] && cu[5] === moi[5] && jsDaSua.has(cu[3]);
  });
}

function kiemTra(suKien) {
  const pr = suKien.pull_request;
  const base = pr?.base?.sha;
  const head = pr?.head?.sha;
  if (!maCommit.test(base || '') || !maCommit.test(head || '')) {
    throw new Error('Thiếu mã commit base/head hợp lệ trong sự kiện pull request.');
  }

  const soDo = JSON.parse(git('show', `${base}:${soDoPath}`));
  const dongLane = (pr.body || '').split(/\r?\n/).filter((dong) => /^Lane\s*:/i.test(dong.trim()));
  const lane = dongLane.length === 1 && /^Lane:\s*([a-z-]+)\s*$/.exec(dongLane[0].trim())?.[1];
  if (!soDo.lane.some((muc) => muc.id === lane)) {
    throw new Error(`Mô tả PR cần đúng một dòng Lane: <id>. Lane hợp lệ: ${soDo.lane.map((muc) => muc.id).join(', ')}.`);
  }

  const files = fileThayDoi(git('merge-base', base, head).trim(), head);
  const jsDaSua = new Set(files.filter((file) => (
    /^[AM]$/.test(file.status) && /^100(?:644|755)$/.test(file.newMode)
    && file.oldBlob !== file.newBlob && file.path.endsWith('.js') && laneCuaFile(file.path, soDo)?.id === lane
  )).map((file) => file.path));

  const loi = [];
  for (const file of files) {
    const chu = laneCuaFile(file.path, soDo)?.id;
    if (chu === lane) continue;
    if (chu && soDo.suaDongV.includes(file.path) && chiDoiPhienBanJs(file, jsDaSua)) continue;
    loi.push(`${JSON.stringify(file.path)} (${chu || 'chưa có lane'})`);
  }
  if (loi.length) throw new Error(`File ngoài phạm vi lane ${lane}:\n- ${loi.join('\n- ')}`);
  console.log(`Phạm vi lane ${lane} hợp lệ (${files.length} file).`);
}

try {
  kiemTra(JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')));
} catch (loi) {
  console.error(loi.message);
  process.exitCode = 1;
}
