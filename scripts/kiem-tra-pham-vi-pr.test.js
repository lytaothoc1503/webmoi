const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const script = path.join(__dirname, 'kiem-tra-pham-vi-pr.js');
const soDoPath = 'docs/agents/phan-cong.json';

function chayKiemTra(t, thayDoi, body = 'Lane: noi-dung') {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'webmoi-pham-vi-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const viet = (file, content) => fs.writeFileSync(path.join(cwd, file), content);
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = () => {
    git('add', '--all');
    git('-c', 'user.name=Kiem tra', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'Du lieu kiem tra');
    return git('rev-parse', 'HEAD');
  };

  git('init', '-q');
  fs.mkdirSync(path.join(cwd, 'docs/agents'), { recursive: true });
  viet(soDoPath, fs.readFileSync(path.join(__dirname, '..', soDoPath)));
  viet('config.js', 'const version = 1;\n');
  viet('data.js', 'const dataVersion = 1;\n');
  viet('index.html', '<h1>Nhà của An</h1>\n<script defer src="config.js?v=1"></script>\n<script defer src="data.js?v=1"></script>\n');
  const base = commit();
  for (const [file, content] of Object.entries(thayDoi)) viet(file, content);
  const head = commit();

  const event = path.join(cwd, '.git', 'pull-request-event.json');
  fs.writeFileSync(event, JSON.stringify({ pull_request: { base: { sha: base }, head: { sha: head }, body } }));
  const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8', env: { ...process.env, GITHUB_EVENT_PATH: event } });
  if (result.error) throw result.error;
  return result;
}

test('Cho qua khi chỉ sửa file đúng lane', (t) => {
  const result = chayKiemTra(t, { 'config.js': 'const version = 2;\n' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /noi-dung hợp lệ \(1 file\)/);
});

test('Chặn khi có file ngoài lane', (t) => {
  const result = chayKiemTra(t, { 'config.js': 'const version = 2;\n', 'index.html': '<h1>Tiêu đề khác</h1>\n' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /"index.html" \(giao-dien\)/);
});

test('Cho qua khi HTML ngoài lane chỉ đổi ?v= của JS đã sửa', (t) => {
  const result = chayKiemTra(t, {
    'config.js': 'const version = 2;\n',
    'index.html': '<h1>Nhà của An</h1>\n<script defer src="config.js?v=2"></script>\n<script defer src="data.js?v=1"></script>\n',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /noi-dung hợp lệ \(2 file\)/);
});

test('Chặn cập nhật ?v= của JS chưa sửa hoặc vắng khai báo lane', (t) => {
  const result = chayKiemTra(t, {
    'config.js': 'const version = 2;\n',
    'index.html': '<h1>Nhà của An</h1>\n<script defer src="config.js?v=2"></script>\n<script defer src="data.js?v=2"></script>\n',
  });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /"index.html" \(giao-dien\)/);

  const noLane = chayKiemTra(t, { 'config.js': 'const version = 2;\n' }, '');
  assert.equal(noLane.status, 1, noLane.stdout);
  assert.match(noLane.stderr, /Lane: <id>/);
});
