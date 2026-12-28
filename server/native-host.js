const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const http = require('node:http');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const name = 'com.x_analysis_panel.start_server';
const port = 8765;
const root = path.resolve(__dirname, '..');
const extensionPath = path.join(root, 'extension').replace(/^[a-z]:/, value => value.toUpperCase());
// Chromium의 Windows 압축해제 확장 경로 ID와 같은 형식이다.
const id = createHash('sha256').update(extensionPath, 'utf16le').digest('hex').slice(0, 32)
  .replace(/[0-9a-f]/g, digit => String.fromCharCode(97 + parseInt(digit, 16)));
const origin = `chrome-extension://${id}/`;

function health() {
  return new Promise(resolve => {
    const req = http.get({ hostname: '127.0.0.1', port, path: '/health', agent: false }, res => {
      let data = '';
      res.setEncoding('utf8');
      res.on('error', () => resolve('unavailable'));
      res.on('data', chunk => { data += chunk; if (data.length > 512) req.destroy(); });
      res.on('end', () => {
        let value;
        try { value = JSON.parse(data); } catch {}
        resolve(res.statusCode === 200 && value?.ok === true && typeof value.claude === 'boolean' ? 'ready' : 'unavailable');
      });
    });
    req.setTimeout(450, () => req.destroy());
    req.on('error', error => resolve(error.code === 'ECONNREFUSED' ? 'stopped' : 'unavailable'));
  });
}

async function startServer() {
  const status = await health();
  if (status !== 'stopped') return status === 'ready';
  const child = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    cwd: root, detached: true, windowsHide: true, stdio: 'ignore',
  });
  const started = await new Promise(resolve => {
    child.once('spawn', () => resolve(true));
    child.once('error', () => resolve(false));
  });
  if (!started) return false;
  child.unref();
  for (let i = 0; i < 10; i++) {
    await delay(200);
    const state = await health();
    if (state !== 'stopped') return state === 'ready';
  }
  return false;
}

function reply(ok) {
  const result = Buffer.from(JSON.stringify({ ok }));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(result.length);
  process.stdout.end(Buffer.concat([size, result]));
}

if (process.argv[2] === '--manifest') {
  process.stdout.write(JSON.stringify({ name, description: 'X Analysis Panel local server launcher',
    path: path.join(__dirname, 'native-host.cmd'), type: 'stdio', allowed_origins: [origin] }));
} else if (process.argv[2] === origin || process.argv[2] === origin.slice(0, -1)) {
  let input = Buffer.alloc(0);
  const timer = setTimeout(() => { process.stdin.destroy(); reply(false); }, 2000);
  process.stdin.on('data', chunk => {
    input = Buffer.concat([input, chunk]);
    if (input.length < 4) return;
    const length = input.readUInt32LE();
    if (length <= 128 && input.length < length + 4) return;
    clearTimeout(timer);
    process.stdin.pause();
    let request;
    if (length <= 128 && input.length === length + 4) {
      try { request = JSON.parse(input.subarray(4).toString('utf8')); } catch {}
    }
    if (request?.action !== 'start_server' || Object.keys(request).length !== 1) reply(false);
    else startServer().then(reply, () => reply(false));
  });
} else {
  reply(false);
}
