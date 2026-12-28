(() => {
  const key = 'analysisRole';
  const form = document.querySelector('form');
  const input = document.querySelector('#role');
  const save = form.querySelector('[type=submit]');
  const clear = document.querySelector('#clear');
  const status = document.querySelector('[role=status]');
  if (window !== window.top) {
    document.body.classList.add('embedded');
    const main = document.querySelector('main');
    let lastHeight = 0;
    new ResizeObserver(() => {
      const height = Math.ceil(main.getBoundingClientRect().height) + 2;
      if (height === lastHeight) return;
      lastHeight = height;
      window.parent.postMessage({ type: 'xpanel-role-height', height }, 'https://x.com');
    }).observe(main);
  }
  let current = '';
  const enableForm = (enabled) => { input.disabled = save.disabled = clear.disabled = !enabled; };

  async function store(text) {
    enableForm(false);
    try {
      const stored = (await chrome.storage.local.get(key))[key];
      if (text !== (stored?.text || '')) {
        await chrome.storage.local.set({ [key]: { text, revision: crypto.randomUUID() } });
      }
      current = input.value = text;
      status.textContent = text ? '직무를 저장했습니다.' : '직무를 비웠습니다.';
    } catch {
      input.value = current;
      status.textContent = '저장하지 못했습니다. 다시 시도해 주세요.';
    } finally {
      enableForm(true);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    store(input.value.trim().slice(0, input.maxLength));
  });
  clear.addEventListener('click', () => store(''));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[key]) return;
    const updated = changes[key].newValue?.text || '';
    if (input.value === current) input.value = updated;
    current = updated;
  });
  chrome.storage.local.get(key).then((stored) => {
    current = input.value = stored[key]?.text || '';
    enableForm(true);
  }).catch(() => { status.textContent = '직무를 불러오지 못했습니다. 옵션 페이지를 새로고침해 주세요.'; });
})();
