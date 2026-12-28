// X가 받아오는 데이터에서 글의 원문 전체를 모아 둔다 (페이지 쪽에서 실행, 따로 요청을 보내지 않는다)
(() => {
  const tweets = new Map(); // 글 id -> 원문 정보

  const unwrap = (r) => (r && r.tweet) || r;

  function take(t) {
    const l = t.legacy;
    const note = t.note_tweet && t.note_tweet.note_tweet_results && t.note_tweet.note_tweet_results.result;
    const u = t.core && t.core.user_results && t.core.user_results.result;
    const name = u && ((u.core && u.core.name) || (u.legacy && u.legacy.name));
    const screen = u && ((u.core && u.core.screen_name) || (u.legacy && u.legacy.screen_name));
    const media = (l.extended_entities && l.extended_entities.media) || (l.entities && l.entities.media) || [];
    const urls = [
      ...((l.entities && l.entities.urls) || []),
      ...((note && note.entity_set && note.entity_set.urls) || []),
    ];
    let text = (note && note.text) || l.full_text;
    // 짧은 t.co 주소는 실제 주소로 바꾸고, 사진 자리 주소는 지운다
    for (const x of urls) if (x.url && x.expanded_url) text = text.split(x.url).join(x.expanded_url);
    for (const m of media) if (m.url) text = text.split(m.url).join('');
    const q = unwrap(t.quoted_status_result && t.quoted_status_result.result);
    tweets.delete(t.rest_id);
    tweets.set(t.rest_id, {
      author: screen ? `${name || screen} @${screen}` : '',
      text: text.trim(),
      images: media.map((m) => m.media_url_https).filter(Boolean),
      links: [...new Set(urls.map((x) => x.expanded_url).filter(Boolean))],
      hasVideo: media.some((m) => m.type === 'video' || m.type === 'animated_gif'),
      quoteId: (q && q.rest_id) || l.quoted_status_id_str || null,
    });
    if (tweets.size > 3000) tweets.delete(tweets.keys().next().value);
  }

  function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (typeof o.rest_id === 'string' && o.legacy && typeof o.legacy.full_text === 'string') take(o);
    for (const v of Object.values(o)) walk(v);
  }

  // X의 동작에 영향을 주지 않도록 오류는 모두 삼킨다
  const read = (text) => { try { if (text.includes('"full_text"')) walk(JSON.parse(text)); } catch {} };
  const wanted = (url) => String(url).includes('/graphql/');

  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (wanted(url)) {
      this.addEventListener('load', () => {
        try {
          if (this.responseType === 'json') walk(this.response);
          else if (this.responseType === '' || this.responseType === 'text') read(this.responseText);
        } catch {}
      });
    }
    return open.call(this, method, url, ...rest);
  };

  const origFetch = window.fetch;
  window.fetch = function (...args) {
    const p = origFetch.apply(this, args);
    const url = (args[0] && args[0].url) || args[0];
    if (wanted(url)) p.then((r) => r.clone().text()).then(read).catch(() => {});
    return p;
  };

  // content.js가 글 id를 물어보면 바로 답한다
  document.addEventListener('xpanel-get', (e) => {
    const t = tweets.get(e.detail);
    if (!t) return;
    const q = t.quoteId && tweets.get(t.quoteId);
    document.dispatchEvent(new CustomEvent('xpanel-data', {
      detail: JSON.stringify({ ...t, id: e.detail, quote: q || null }),
    }));
  });
})();
