// 글마다 "해석" 버튼을 붙이고 오른쪽 패널에서 해석과 추가 질문을 처리한다
(() => {
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  *{box-sizing:border-box}
  .p{position:fixed;top:0;bottom:0;right:0;z-index:9999;display:none;flex-direction:column;background:#fafbfc;color:#0f1419;border-left:1px solid #dfe3e6;font:15px/1.6 system-ui,"Malgun Gothic",sans-serif}
  .p.open{display:flex}
  .p{max-width:100%}
  .grip{position:absolute;z-index:1;top:0;bottom:0;left:0;width:10px;cursor:ew-resize;touch-action:none;user-select:none}
  .grip::after{content:'';position:absolute;top:50%;left:2px;width:3px;height:32px;transform:translateY(-50%);border-radius:2px;background:#8899a6}
  .grip:hover::after,.p.dragging .grip::after{background:#1d9bf0}
  .p.dragging{cursor:ew-resize;user-select:none}
  .hd{display:flex;gap:6px;align-items:center;padding:10px 14px;border-bottom:1px solid #e6e9ec;anchor-name:--xpanel-header}
  .hd b{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .hd .help-button{display:grid;place-items:center;flex:0 0 24px;width:24px;height:24px;padding:0;color:#536471;font-size:13px;font-weight:700;line-height:1}
  .hd .help-button:hover{background:#eaf2f8;color:#136590}
  .help-popover{position:fixed;position-anchor:--xpanel-header;inset:var(--help-top,66px) 14px auto auto;top:anchor(bottom,var(--help-top,66px));width:min(360px,calc(100vw - 28px));max-height:calc(100vh - var(--help-top,66px) - 12px);margin:6px 0 0;padding:12px 14px;overflow:auto;overscroll-behavior:contain;color:#0f1419;background:#fff;border:1px solid #cfd9de;border-radius:12px;box-shadow:0 5px 18px #0f141926;font:13px/1.5 system-ui,"Malgun Gothic",sans-serif;overflow-wrap:anywhere}
  .help-popover h2{font-size:15px;margin:0 0 6px}
  .help-popover p{margin:0 0 7px}
  .help-popover ol{margin:0;padding-inline-start:19px}
  .help-popover li+li{margin-top:3px}
  .role-bar{flex:none;margin:8px 14px 3px;border:1px solid #dfe3e6;border-radius:10px;background:#fff;overflow:hidden;container-type:inline-size}
  .role-bar .role-toggle{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:6px 10px;border:0;border-radius:0;background:transparent;font-size:13px;text-align:left;font-weight:650;white-space:nowrap}
  .role-bar .role-toggle:focus-visible{outline-offset:-2px}
  .role-bar .role-toggle:hover,.role-bar .role-toggle[aria-expanded=true]{background:#f0f5f9}
  .role-bar .role-toggle[aria-expanded=true]{border-bottom:1px solid #dfe3e6}
  .role-summary{display:flex;align-items:center;gap:7px;color:#536471;font-weight:500}
  .role-state{padding:0 6px;border-radius:8px;background:#edf1f4;font-size:12px}
  .role-summary.active .role-state{color:#136590;background:#e3f2fb}
  @container(max-width:335px){.role-state{display:none}}
  .role-chevron{width:7px;height:7px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);margin:0 3px 3px 1px}
  .role-toggle[aria-expanded=true] .role-chevron{transform:rotate(225deg);margin:3px 3px 0 1px}
  .role-frame{display:block;width:100%;height:145px;max-height:48vh;border:0;color-scheme:light dark}
  .role-frame[hidden]{display:none}
  button{font:inherit;cursor:pointer;border:1px solid #cfd9de;background:#fff;color:#0f1419;border-radius:99px;padding:3px 12px}
  button:focus-visible,textarea:focus-visible{outline:2px solid #1680bb;outline-offset:2px}
  .bd{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
  .ai{background:#fff;border:1px solid #e6e9ec;border-radius:12px;padding:6px 14px;overflow-wrap:anywhere}
  .ai h3{font-size:15px;margin:10px 0 2px}.ai p{margin:6px 0}.ai ul{margin:6px 0;padding-left:20px}.ai code{background:#eef2f5;border-radius:4px;padding:0 4px}
  .tb{overflow-x:auto;margin:8px 0}.ai table{border-collapse:collapse;width:100%;font-size:14px}.ai th,.ai td{border:1px solid #dfe3e6;padding:5px 8px;text-align:left;vertical-align:top}.ai th{background:#f1f4f6}
  .cmp{display:none;gap:8px;align-items:center;padding:6px 14px;background:#e8f5fd;font-size:13px}.cmp span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.cmp button{padding:0 9px}
  .me{align-self:flex-end;background:#1d9bf0;color:#fff;border-radius:14px 14px 2px 14px;padding:6px 12px;max-width:85%;white-space:pre-wrap}
  .note{color:#536471;font-size:13px}
  .chips{display:flex;flex-wrap:wrap;gap:6px;padding:8px 14px 0}
  .in{display:flex;gap:6px;padding:10px 14px}
  textarea{flex:1;font:inherit;resize:none;height:44px;border:1px solid #cfd9de;border-radius:14px;padding:8px 12px;background:#fff;color:#0f1419}
  .go{background:#1d9bf0;color:#fff;border-color:#1d9bf0}
  @media(prefers-color-scheme:dark){
    .p{background:#161b20;color:#eff3f4;border-color:#38444d;color-scheme:dark}
    .hd,.ai,.ai td,.ai th{border-color:#38444d}
    .role-bar{background:#202830;border-color:#38444d}
    .role-bar .role-toggle:hover,.role-bar .role-toggle[aria-expanded=true]{background:#273540;border-color:#38444d}
    button,textarea,.ai{background:#202830;color:#eff3f4;border-color:#4b5964}
    .ai code,.ai th{background:#273540}
    .role-summary,.note{color:#abb8c2}.role-summary.active .role-state,.ai a{color:#79c8fc}
    .role-state{background:#29343c}.role-summary.active .role-state{background:#293d51}
    .cmp{background:#293d51}.go{background:#1680bb;border-color:#1680bb}
    button:focus-visible,textarea:focus-visible{outline-color:#79c8fc}
    .hd .help-button{color:#abb8c2}
    .hd .help-button:hover{color:#79c8fc;background:#273540}
    .help-popover{background:#202830;color:#eff3f4;border-color:#4b5964;color-scheme:dark;box-shadow:0 5px 18px #0008}
  }
  </style>
  <div class="p"><div class="grip" aria-hidden="true"></div><div class="hd"><b></b><button class="help-button" type="button" aria-label="도움말" popovertarget="xpanel-help">i</button>
  <section id="xpanel-help" class="help-popover" popover="auto" aria-labelledby="xpanel-help-title" tabindex="-1" autofocus>
    <h2 id="xpanel-help-title">사용 안내</h2>
    <p><strong>기본 모델은 Claude Sonnet</strong>이에요. Claude Code의 <code>sonnet</code> 별칭을 사용하며, <code>XPANEL_MODEL</code> 환경 변수로 바꿀 수 있어요.</p>
    <p>선택한 X 게시물에서 읽을 수 있는 내용을 PC의 로컬 해석 서버를 거쳐 로그인된 Claude Code로 보내요. 해당 계정의 사용량이 차감될 수 있어요. 입력한 직무도 해석과 추가 질문에 참고용으로 전달돼요.</p>
    <ol><li>글 아래 <strong>해석</strong>을 눌러요.</li><li>필요하면 <strong>어떤 일을 하세요?</strong>에서 직무를 설정해요.</li><li>패널 아래 입력창에서 추가 질문을 해요.</li></ol>
  </section><button data-a="wide">⤢</button><button data-a="close">✕</button></div>
  <div class="role-bar">
    <button class="role-toggle" type="button" data-a="role" aria-expanded="false" aria-controls="role-frame"><span>어떤 일을 하세요?</span><span class="role-summary"><span>내 직무 · 선택</span><span class="role-state">기본 해석</span><span class="role-chevron" aria-hidden="true"></span></span></button>
    <iframe id="role-frame" class="role-frame" title="해석 맞춤 설정" hidden></iframe>
  </div>
  <div class="cmp"><span></span><button data-a="uncompare">✕</button></div>
  <div class="bd"></div>
  <div class="chips"><button>더 쉽게 설명해 줘</button><button>어떻게 활용할 수 있어?</button><button>어떤 점을 더 확인하면 좋을까?</button><button data-a="redo">다시 해석</button></div>
  <div class="in"><textarea placeholder="추가 질문을 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)"></textarea><button class="go" data-a="send">보내기</button></div></div>`;
  document.documentElement.appendChild(host);
  // 패널에서 타이핑할 때 X 단축키가 반응하지 않게 막는다
  for (const t of ['keydown', 'keyup', 'keypress']) host.addEventListener(t, (e) => e.stopPropagation());

  const $ = (s) => root.querySelector(s);
  const panel = $('.p'), body = $('.bd'), title = $('.hd b'), input = $('textarea');
  const header = $('.hd'), help = $('#xpanel-help'), helpButton = $('.help-button');
  const placeHelp = () => help.style.setProperty('--help-top', Math.ceil(header.getBoundingClientRect().bottom) + 'px');
  help.addEventListener('beforetoggle', (event) => { if (event.newState === 'open') placeHelp(); });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !help.matches(':popover-open')) return;
    event.preventDefault();
    help.hidePopover();
    helpButton.focus();
  });
  let cur = null, last = null, wide = false; // last: 비교를 붙일 대상 (마지막으로 본 글)
  const grip = $('.grip');
  let manualWidth = null, panelDrag = null;
  const roleFrame = $('#role-frame');
  const roleSummary = $('.role-summary');
  const roleState = $('.role-state');
  let roleFrameOrigin;
  addEventListener('message', (event) => {
    if (!event.isTrusted || !roleFrameOrigin || event.origin !== roleFrameOrigin || event.source !== roleFrame.contentWindow) return;
    const { type, height } = event.data || {};
    if (type === 'xpanel-role-height' && Number.isInteger(height) && height >= 1 && height <= 800) {
      roleFrame.style.height = height + 'px';
    }
  });
  const cmpBar = $('.cmp');
  // "+ 비교" 버튼은 패널이 열려 있을 때만 보인다
  const showCompare = () => { for (const b of document.querySelectorAll('.xpanel-cmp')) b.style.display = panel.classList.contains('open') ? '' : 'none'; };
  const busy = new Map(); // 글과 해석 설정별로 받는 중인 답
  const records = new Map(); // 현재 탭의 대화만 보관한다
  const roleSetting = 'analysisRole';
  const readRole = (value) => ({
    text: typeof value?.text === 'string' ? value.text.trim().slice(0, 80) : '',
    revision: value?.revision || 'general-v1',
  });
  let role = readRole();
  function updateRoleState() {
    const active = Boolean(role.text);
    roleState.textContent = active ? '직무 반영' : '기본 해석';
    roleSummary.classList.toggle('active', active);
  }
  const busyKey = (rec) => JSON.stringify([rec.post.id, rec.roleRevision]);
  function forCurrentRole(rec) {
    if (!rec || rec.roleRevision === role.revision) return rec;
    return { post: rec.post, messages: [], roleRevision: role.revision };
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[roleSetting]) return;
    role = readRole(changes[roleSetting].newValue);
    updateRoleState();
    last = forCurrentRole(last);
    if (cur) {
      cur = forCurrentRole(cur);
      render();
      add('note', '해석 설정을 바꿨어요. “다시 해석”을 누르거나 질문해 주세요.');
    }
  });

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function md(src) {
    const inline = (s) => esc(s)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    let out = '', list = false;
    const lines = src.split('\n');
    const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
    const isRow = (l) => /^\s*\|.*\|\s*$/.test(l || '');
    const isRule = (l) => /^\s*\|?(\s*:?-{2,}:?\s*\|)+\s*(:?-{2,}:?)?\s*$/.test(l || '');
    const row = (tag, l) => '<tr>' + cells(l).map((c) => `<${tag}>${inline(c)}</${tag}>`).join('') + '</tr>';
    for (let n = 0; n < lines.length; n++) {
      const line = lines[n];
      // 표: 제목 줄 다음에 구분 줄이 오면 표로 그린다
      if (isRow(line) && isRule(lines[n + 1])) {
        if (list) { out += '</ul>'; list = false; }
        out += '<div class="tb"><table>' + row('th', line);
        for (n += 2; isRow(lines[n]); n++) out += row('td', lines[n]);
        out += '</table></div>';
        n--;
        continue;
      }
      const li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/), h = line.match(/^#{1,4}\s+(.*)/);
      if (li) { if (!list) { out += '<ul>'; list = true; } out += `<li>${inline(li[1])}</li>`; continue; }
      if (list) { out += '</ul>'; list = false; }
      if (h) out += `<h3>${inline(h[1])}</h3>`;
      else if (line.trim()) out += `<p>${inline(line)}</p>`;
    }
    return out + (list ? '</ul>' : '');
  }

  function add(cls, html) {
    const d = document.createElement('div');
    d.className = cls; d.innerHTML = html; body.appendChild(d);
    return d;
  }

  function render() {
    cmpBar.style.display = cur && cur.compare ? 'flex' : 'none';
    if (!cur) return;
    last = cur;
    if (cur.compare) cmpBar.firstElementChild.textContent = '비교 중: ' + cur.compare.author + ' — ' + cur.compare.text.slice(0, 60);
    title.textContent = '해석 · ' + cur.post.author;
    body.innerHTML = '';
    add('note', cur.post.full ? '원문 전체를 읽었어요.' : '화면에 보이는 글을 읽었어요. 번역되었거나 잘렸을 수 있어요.');
    for (const m of cur.messages) add(m.role === 'user' ? 'me' : 'ai', m.role === 'user' ? esc(m.text) : md(m.text));
    const b = busy.get(busyKey(cur));
    if (b) add(b.text ? 'ai' : 'note', b.text ? md(b.text) : esc(b.status));
    if (cur.error) add('note', esc(cur.error));
    if (cur.recovery) {
      const labels = {
        available: '로컬 해석 서버에 연결할 수 없어요.',
        starting: '로컬 해석 서버를 켜는 중이에요…',
        ready: '서버를 켰어요. 아래에서 다시 해석하거나 질문을 다시 보내 주세요.',
        failed: '서버를 켜지 못했어요. 설치 폴더에서 설치.cmd를 실행해 주세요.',
      };
      add('note', labels[cur.recovery]);
      body.lastElementChild.setAttribute('role', 'status');
      if (cur.recovery === 'available' || cur.recovery === 'starting') {
        add('note', `<button type="button" data-a="restart-server"${cur.recovery === 'starting' ? ' disabled' : ''}>서버 다시 켜기</button>`);
      }
    }
    if (cur.post.truncated) add('note', '글이 "더 보기"에서 잘려 있어요. 글을 열어 "해석"을 누른 뒤 "다시 해석"을 누르면 전체를 읽어요.');
  }

  function clampPanelWidth(width) {
    const viewport = document.documentElement.clientWidth;
    return Math.min(viewport, Math.max(320, width));
  }

  function place() {
    if (!wide && manualWidth !== null) {
      panel.style.width = clampPanelWidth(manualWidth) + 'px';
      return;
    }
    const col = document.querySelector('[data-testid="primaryColumn"]');
    const free = col ? innerWidth - col.getBoundingClientRect().right : 0;
    panel.style.width = wide ? '70vw' : free >= 380 ? Math.min(free, 820) + 'px' : Math.min(440, innerWidth) + 'px';
  }

  function endPanelResize() {
    if (!panelDrag) return;
    const { pointerId } = panelDrag;
    panelDrag = null;
    panel.classList.remove('dragging');
    if (grip.hasPointerCapture(pointerId)) grip.releasePointerCapture(pointerId);
  }

  grip.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || panelDrag) return;
    grip.setPointerCapture(e.pointerId);
    panelDrag = { pointerId: e.pointerId, startX: e.clientX, lastX: e.clientX, startWidth: panel.getBoundingClientRect().width };
    panel.classList.add('dragging');
    e.preventDefault();
  });
  grip.addEventListener('pointermove', (e) => {
    if (e.pointerId !== panelDrag?.pointerId || e.clientX === panelDrag.lastX) return;
    panelDrag.lastX = e.clientX;
    manualWidth = clampPanelWidth(panelDrag.startWidth + panelDrag.startX - e.clientX);
    wide = false;
    place();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    grip.addEventListener(type, (e) => {
      if (e.pointerId === panelDrag?.pointerId) endPanelResize();
    });
  }
  addEventListener('blur', endPanelResize);

  function run(rec) {
    const id = busyKey(rec);
    if (busy.has(id) || rec.recovery === 'starting') return;
    records.set(rec.post.id, rec);
    const b = { text: '', status: '읽는 중…' };
    busy.set(id, b);
    delete rec.error;
    delete rec.recovery;
    const port = chrome.runtime.connect();
    let timer = 0, finished = false;
    const redraw = () => { if (cur === rec) { const near = body.scrollHeight - body.scrollTop - body.clientHeight < 80; render(); if (near && rec.messages.length > 1) body.scrollTop = body.scrollHeight; } };
    const finish = (text, error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer); busy.delete(id);
      if (text) rec.messages.push({ role: 'ai', text });
      if (error) rec.error = error;
      redraw(); port.disconnect();
    };
    port.onMessage.addListener((m) => {
      if (m.type === 'delta') { b.text += m.text; if (!timer) timer = setTimeout(() => { timer = 0; redraw(); }, 120); }
      else if (m.type === 'search') { b.status = '웹에서 확인하는 중…'; if (b.text) b.text += '\n\n'; redraw(); }
      else if (m.type === 'done') finish(m.text || b.text);
      else if (m.type === 'server_unreachable') { rec.recovery = 'available'; finish(b.text); }
      else if (m.type === 'error') finish(b.text, m.message);
      else if (m.type === 'end') finish(b.text, '답이 중간에 끊겼어요. 다시 시도해 주세요.');
    });
    port.onDisconnect.addListener(() => finish(b.text, '연결이 끊겼어요. 페이지를 새로고침해 주세요.'));
    port.postMessage({ post: rec.post, compare: rec.compare, history: rec.messages,
      ...(role.text ? { readerRole: role.text } : {}),
    });
    redraw();
  }

  async function open(post) {
    const stored = await chrome.storage.local.get(roleSetting);
    role = readRole(stored[roleSetting]);
    updateRoleState();
    const old = records.get(post.id);
    cur = forCurrentRole(old || { post });
    // 더 정확하게 읽었으면 저장된 본문을 갱신 ("다시 해석"이 새 본문을 쓴다)
    if (old && (post.full || (!old.post.full && !post.truncated))) cur.post = post;
    panel.classList.add('open'); place(); render(); showCompare();
    body.scrollTop = 0;
    if (!cur.messages.length) run(cur);
  }

  function ask(q) {
    q = q.trim();
    if (!q || !cur || busy.has(busyKey(cur)) || cur.recovery === 'starting') return false;
    cur.messages.push({ role: 'user', text: q });
    run(cur); body.scrollTop = body.scrollHeight;
    return true;
  }

  // 보고 있는 글에 다른 글 하나를 붙여 비교한다 (이미 있으면 바꾼다)
  function compare(post) {
    const rec = last;
    if (!rec) return;
    cur = rec; render();
    if (post.id === rec.post.id) { add('note', '같은 글이에요. 다른 글의 "+ 비교"를 눌러 주세요.'); return; }
    if (busy.has(busyKey(rec))) { add('note', '답을 다 받은 뒤에 다시 눌러 주세요.'); return; }
    rec.compare = post;
    ask(post.author + ' 글과 비교해 줘');
  }

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const a = btn.dataset.a;
    if (a === 'close') { if (help.matches(':popover-open')) help.hidePopover(); endPanelResize(); panel.classList.remove('open'); showCompare(); }
    else if (a === 'role') {
      if (!roleFrameOrigin) {
        const url = new URL(chrome.runtime.getURL('options.html'));
        roleFrameOrigin = url.protocol + '//' + url.hostname;
        roleFrame.src = url.href;
      }
      roleFrame.hidden = !roleFrame.hidden;
      btn.setAttribute('aria-expanded', String(!roleFrame.hidden));
    }
    else if (a === 'uncompare' && cur && !busy.has(busyKey(cur))) { delete cur.compare; render(); }
    else if (a === 'wide') { wide = !wide; place(); }
    else if (a === 'restart-server' && e.isTrusted && cur?.recovery === 'available') {
      const rec = cur;
      rec.recovery = 'starting';
      render();
      const update = (ok) => { rec.recovery = ok ? 'ready' : 'failed'; if (cur === rec) render(); };
      chrome.runtime.sendMessage({ action: 'start_server' }).then(result => update(result?.ok), () => update(false));
    }
    else if (a === 'send') { if (ask(input.value)) input.value = ''; }
    else if (a === 'redo' && cur && !busy.has(busyKey(cur)) && cur.recovery !== 'starting') { cur.messages = []; delete cur.compare; render(); run(cur); }
    else if (btn.parentElement.classList.contains('chips') && !a) ask(btn.textContent);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (ask(input.value)) input.value = ''; }
  });
  addEventListener('resize', () => { endPanelResize(); place(); if (help.matches(':popover-open')) placeHelp(); });

  // X 화면에서 글 내용을 읽는다
  function read(article) {
    const time = article.querySelector('a[href*="/status/"] time');
    const link = time ? time.closest('a') : article.querySelector('a[href*="/status/"]');
    const m = link && link.getAttribute('href').match(/\/status\/(\d+)/);
    const nameEls = [...article.querySelectorAll('[data-testid="User-Name"]')];
    const textEls = [...article.querySelectorAll('[data-testid="tweetText"]')];
    const names = nameEls.map((n) => n.innerText.replace(/\s*\n\s*/g, ' '));
    const texts = textEls.map((n) => n.innerText);
    // 원글에 본문 없이 인용만 있으면 첫 본문은 인용 글의 것이다
    if (nameEls[1] && textEls[0] && nameEls[1].compareDocumentPosition(textEls[0]) & Node.DOCUMENT_POSITION_FOLLOWING) texts.unshift('');
    const images = [...article.querySelectorAll('[data-testid="tweetPhoto"] img')].map((i) => i.src);
    const videos = [...article.querySelectorAll('video')];
    for (const v of videos) if (v.poster) images.push(v.poster);
    const links = [...article.querySelectorAll('[data-testid="tweetText"] a[href^="http"], [data-testid="card.wrapper"] a[href^="http"]')].map((a) => a.href);
    const text = texts[0] || '';
    return {
      id: m ? m[1] : 'x' + [...(names[0] + text)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7),
      url: link ? link.href : location.href,
      author: names[0] || '알 수 없음',
      text,
      quote: names.length > 1 ? { author: names[1], text: texts[1] || '' } : null,
      images: [...new Set(images)],
      links: [...new Set(links)],
      hasVideo: videos.length > 0 || !!article.querySelector('[data-testid="videoPlayer"]'),
      truncated: !!article.querySelector('[data-testid="tweet-text-show-more-link"]'),
    };
  }

  // 받아 둔 원문 데이터가 있으면 화면 글(번역·잘림) 대신 그것을 쓴다
  function original(post) {
    let found = null;
    const on = (e) => { try { const d = JSON.parse(e.detail); if (d.id === post.id) found = d; } catch {} };
    document.addEventListener('xpanel-data', on);
    document.dispatchEvent(new CustomEvent('xpanel-get', { detail: post.id }));
    document.removeEventListener('xpanel-data', on);
    if (!found) return post;
    const q = found.quote;
    return {
      ...post,
      full: true,
      truncated: false,
      author: found.author || post.author,
      text: found.text,
      quote: q ? { author: q.author, text: q.text } : post.quote,
      images: [...new Set([...found.images, ...(q ? q.images : post.images)])],
      links: [...new Set([...found.links, ...(q ? q.links : []), ...post.links])],
      hasVideo: post.hasVideo || found.hasVideo || !!(q && q.hasVideo),
    };
  }

  function addButtons() {
    for (const article of document.querySelectorAll('article[data-testid="tweet"]')) {
      if (article.querySelector('.xpanel-btn')) continue;
      const bar = article.querySelector('[role="group"]');
      if (!bar) continue;
      const b = document.createElement('button');
      b.className = 'xpanel-btn'; b.type = 'button'; b.textContent = '해석';
      b.style.cssText = 'margin-left:8px;padding:2px 12px;border:1px solid #1d9bf0;border-radius:99px;background:transparent;color:#1d9bf0;font-weight:700;cursor:pointer;align-self:center';
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); open(original(read(article))); };
      bar.appendChild(b);
      const c = document.createElement('button');
      c.className = 'xpanel-cmp'; c.type = 'button'; c.textContent = '+ 비교';
      c.style.cssText = b.style.cssText;
      c.style.marginLeft = '4px';
      c.style.display = panel.classList.contains('open') ? '' : 'none';
      c.onclick = (e) => { e.preventDefault(); e.stopPropagation(); compare(original(read(article))); };
      bar.appendChild(c);
    }
    if (!host.isConnected) document.documentElement.appendChild(host);
  }
  let pending = 0;
  new MutationObserver(() => { if (!pending) pending = setTimeout(() => { pending = 0; addButtons(); }, 200); })
    .observe(document.body, { childList: true, subtree: true });
  addButtons();
})();
