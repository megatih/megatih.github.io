(() => {
  const status = document.getElementById('atlas-status');
  const button = document.getElementById('atlas-choice');
  const params = new URLSearchParams(location.hash.slice(1));
  const path = params.get('path'), test = params.get('test');
  history.replaceState(null, '', location.pathname);
  function show() {
    const excluded = localStorage.getItem('atlas.ignore') === '1';
    status.textContent = excluded ? 'This browser is excluded.' : 'Browser privacy signals apply.';
    button.textContent = excluded ? 'Remove exclusion' : 'Exclude this browser';
    button.hidden = false;
    button.onclick = () => {
      if (excluded) localStorage.removeItem('atlas.ignore');
      else localStorage.setItem('atlas.ignore', '1');
      show();
    };
  }
  try {
    if (location.origin === 'https://megatih.github.io' && /^\/[a-zA-Z0-9_./-]*$/.test(path)
        && !path.includes('//') && !path.includes('..') && /^[0-9a-f]{48}$/.test(test)) {
      sessionStorage.setItem('atlas.test', test);
      location.replace(path);
    } else show();
  } catch { status.textContent = 'Allow local storage on this site to save an exclusion.'; }
})();
