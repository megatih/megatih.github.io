// One pageview per top-level document. No visitor ID, cookies or URL parameters.
(() => {
  if (location.origin !== 'https://megatih.github.io' || window.top !== window || window.__siteAtlasStarted) return;
  window.__siteAtlasStarted = true;
  function start() {
    let test = '';
    try {
      test = sessionStorage.getItem('atlas.test') || '';
      if (test) sessionStorage.removeItem('atlas.test');
      if (!test && localStorage.getItem('atlas.ignore') === '1') return;
    } catch {}
    if (!test && (navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === '1')) return;
    const path = location.pathname.replace(/\/index\.html?$/i, '/');
    let ref = '';
    try {
      const from = new URL(document.referrer);
      if (/^https?:$/.test(from.protocol) && !/^rehome\./i.test(from.hostname)
          && !/^\/(?:rehome|myluno)(\/|$)/i.test(from.pathname)) ref = from.hostname;
    } catch {}
    const event = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const options = {
      method: 'POST', credentials: 'omit', mode: 'cors', referrerPolicy: 'no-referrer',
      keepalive: true, redirect: 'error', body: JSON.stringify({ path, ref, event, test })
    };
    // A new publication may briefly be ahead of the NAS catalogue.
    const send = () => fetch('https://megatih.synology.me/_stats/blog.php', options);
    send().then(r => {
      if (r.status === 409 || r.status === 503) setTimeout(() => send().catch(() => {}), 12000);
    }).catch(() => {});
  }
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
  else start();
})();
