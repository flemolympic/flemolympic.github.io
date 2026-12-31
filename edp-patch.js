/* Pont EDP -> proxy du panel (injecté avant l'application). */
(function () {
  var q = new URLSearchParams((location.hash || '').replace(/^#/, ''));
  if (!q.get('edp_token')) q = new URLSearchParams(location.search);
  var token = q.get('edp_token') || '';
  var proxy = q.get('edp_proxy') || '';
  if (!token || !proxy) return;
  if (location.pathname === '/') { try { history.replaceState(null, '', '/login'); } catch (e) {} }
  var nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var isReq = typeof Request !== 'undefined' && input instanceof Request;
    var target = isReq ? input.url : String(input || '');
    if (target.indexOf('https://api.ecoledirecte.com/') !== 0) {
      return nativeFetch(input, init);
    }
    var base = init || (isReq ? {
      method: input.method,
      headers: input.headers,
      body: (input.method === 'GET' || input.method === 'HEAD') ? undefined : input.body,
      signal: input.signal
    } : {});
    var h = new Headers(base.headers || (isReq ? input.headers : undefined));
    h.set('X-EDP-Token', token);
    var opts = Object.assign({}, base, { headers: h, mode: 'cors', credentials: 'omit' });
    delete opts.cors;
    var p = nativeFetch(proxy + (proxy.indexOf('?') >= 0 ? '&' : '?') + 'url=' + encodeURIComponent(target), opts);
    if (target.indexOf('/v3/login.awp') >= 0 && target.indexOf('gtk=1') >= 0) {
      p.then(function (r) {
        setTimeout(function () {
          if (r && r.ok) window.postMessage({ type: 'EDPU_MESSAGE', payload: { action: 'gtkRulesUpdated' } }, '*');
          else window.postMessage({ type: 'EDPU_MESSAGE', payload: { action: 'noGtkCookie' } }, '*');
        }, 30);
      }).catch(function () {
        setTimeout(function () { window.postMessage({ type: 'EDPU_MESSAGE', payload: { action: 'noGtkCookie' } }, '*'); }, 30);
      });
    }
    return p;
  };
  [500, 1500, 3500].forEach(function (ms) {
    setTimeout(function () {
      try { window.postMessage({ type: 'EDP_UNBLOCK', payload: { version: '0.2.11' } }, '*'); } catch (e) {}
    }, ms);
  });
})();
