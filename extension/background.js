// x.com 화면에서는 로컬 서버를 직접 부를 수 없어서 여기서 대신 부른다
chrome.runtime.onConnect.addListener((port) => {
  const abort = new AbortController();
  port.onDisconnect.addListener(() => abort.abort());
  const send = (m) => { try { port.postMessage(m); } catch {} };
  port.onMessage.addListener(async (body) => {
    try {
      const r = await fetch('http://127.0.0.1:8765/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: abort.signal,
      });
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
      send({ type: 'error', message: e instanceof TypeError ? '해석 서버가 꺼져 있어요. 설치 폴더의 "설치.cmd"를 다시 실행해 주세요.' : e.message });
    }
    send({ type: 'end' });
  });
});
