/* Share & Care: shows an unread-messages badge on the menu button and the My Chats link, on every member page. */
(function () {
  var URL_ = 'https://xbxagukdvgyaoqvbqoic.supabase.co';
  var KEY_ = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhieGFndWtkdmd5YW9xdmJxb2ljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNDExNDAsImV4cCI6MjA5NTYxNzE0MH0.-NifUdfkr9cZIDDtKNl5aQe9WMZab7l4boAJDAgfb-4';
  var STORE = 'sb-xbxagukdvgyaoqvbqoic-auth-token';

  function token() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && (o.access_token || (o.currentSession && o.currentSession.access_token))) || null;
    } catch (e) { return null; }
  }

  function pill(n, extraStyle) {
    var s = document.createElement('span');
    s.className = 'sc-unread-badge';
    s.textContent = n > 9 ? '9+' : String(n);
    s.style.cssText = 'background:#B3382A;color:#fff;font:800 10.5px/1 Nunito,Arial,sans-serif;min-width:17px;height:17px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;padding:0 4px;' + (extraStyle || '');
    return s;
  }

  function paint(n) {
    document.querySelectorAll('.sc-unread-badge').forEach(function (b) { b.remove(); });
    if (!n) return;
    var menu = document.getElementById('menuToggleBtn');
    if (menu) {
      if (getComputedStyle(menu).position === 'static') menu.style.position = 'relative';
      menu.appendChild(pill(n, 'position:absolute;top:-4px;inset-inline-end:-4px;'));
    }
    document.querySelectorAll('a[href^="share-care-my-chats.html"]').forEach(function (a) {
      a.appendChild(pill(n, 'margin-inline-start:8px;'));
    });
  }

  function run() {
    var t = token();
    if (!t) return;
    fetch(URL_ + '/rest/v1/rpc/get_my_unread', {
      method: 'POST',
      headers: { apikey: KEY_, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) { return r.ok ? r.json() : []; }).then(function (rows) {
      var total = 0;
      (Array.isArray(rows) ? rows : []).forEach(function (r) { total += Number(r.n) || 0; });
      paint(total);
    }).catch(function () { /* badge is optional */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
