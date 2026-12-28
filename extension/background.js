// x.com 화면에서는 로컬 서버를 직접 부를 수 없어서 여기서 대신 부른다
const server = 'http://127.0.0.1:8765';
let recovery;

async function serverState() {
  let response;
  try {
    response = await fetch(`${server}/health`, { cache: 'no-store', signal: AbortSignal.timeout(500) });
  } catch (error) {
    return error instanceof TypeError ? 'unreachable' : 'unavailable';
  }
  const health = await response.json().catch(() => null);
  return response.ok && health?.ok === true && typeof health.claude === 'boolean' ? 'ready' : 'unavailable';
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.action !== 'start_server' || Object.keys(message).length !== 1 ||
      sender.id !== chrome.runtime.id || !sender.url?.startsWith('https://x.com/')) return;
  recovery ??= (async () => {
    const state = await serverState();
    if (state !== 'unreachable') return { ok: state === 'ready' };
    const result = await chrome.runtime.sendNativeMessage('com.x_analysis_panel.start_server', { action: 'start_server' });
    return { ok: result?.ok === true };
  })().catch(() => ({ ok: false })).finally(() => { recovery = undefined; });
  recovery.then(respond);
  return true;
});

chrome.runtime.onConnect.addListener((port) => {
  const abort = new AbortController();
  port.onDisconnect.addListener(() => abort.abort());
  const send = (m) => { try { port.postMessage(m); } catch {} };
  port.onMessage.addListener(async (body) => {
    let connected = false;
    try {
      const r = await fetch(`${server}/ask`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: abort.signal,
      });
      connected = true;
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `서버 오류 ${r.status}`);
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split('\n'); buf = lines.pop();
        for (const l of lines) if (l) send(JSON.parse(l));
      }
    } catch (e) {
      if (!abort.signal.aborted && !connected && e instanceof TypeError && await serverState() === 'unreachable') {
        send({ type: 'server_unreachable' });
      } else if (!abort.signal.aborted) {
        send({ type: 'error', message: e instanceof TypeError ? '해석 서버와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.' : e.message });
      }
    }
    send({ type: 'end' });
  });
});
