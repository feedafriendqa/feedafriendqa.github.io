/* Share & Care: on-demand translation of member-written text.
   - Free first: a text that has been translated before is shown straight away (no AI call).
   - AI only when the member taps "Translate".
   Usage: ScTranslate.enhanceAll({ sb, to: 'ar'|'en', lang: 'ar'|'en', items: [{ el, text, type: 'listing'|'message', id }] }) */
(function () {
  var ARABIC = /[\u0600-\u06FF]/g, LETTERS = /[A-Za-z\u0600-\u06FF]/g;

  function ratio(t) {
    var l = (t || '').match(LETTERS) || [];
    if (!l.length) return null;
    return ((t.match(ARABIC) || []).length) / l.length;
  }
  // 'ar', 'en', or null when mixed / no letters (those are never offered for translation)
  function langOf(t) {
    var r = ratio(t);
    if (r === null) return null;
    if (r >= 0.8) return 'ar';
    if (r <= 0.2) return 'en';
    return null;
  }

  function css() {
    if (document.getElementById('scTranslateCss')) return;
    var s = document.createElement('style');
    s.id = 'scTranslateCss';
    s.textContent =
      '.sct-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px;font-size:12px;line-height:1.4;}' +
      '.sct-btn{border:0;background:#EDEFFA;color:#5A2E8A;font-weight:800;font-size:12px;border-radius:999px;padding:5px 12px;cursor:pointer;font-family:inherit;}' +
      '.sct-btn[disabled]{opacity:.6;cursor:default;}' +
      '.sct-link{border:0;background:none;color:#5A2E8A;font-weight:800;font-size:12px;text-decoration:underline;cursor:pointer;padding:0;font-family:inherit;}' +
      '.sct-note{color:#6b736c;font-weight:600;}' +
      '.sct-err{color:#B3382A;font-weight:700;}';
    document.head.appendChild(s);
  }

  var T = {
    translate: ['Translate', 'ترجمة'],
    working: ['Translating…', 'جارٍ الترجمة…'],
    auto: ['Translated automatically', 'تُرجم تلقائياً'],
    checked: ['Checked by our team', 'راجعه فريقنا'],
    showOrig: ['Show original', 'عرض النص الأصلي'],
    showTr: ['Show translation', 'عرض الترجمة'],
    limit: ['Daily translation limit reached. Use the Help button to get a person to help.', 'تم بلوغ حد الترجمة اليومي. استخدم زر المساعدة ليساعدك شخص.'],
    off: ['Translation is not available right now.', 'الترجمة غير متاحة الآن.'],
    fail: ['Could not translate. Please try again.', 'تعذّرت الترجمة. حاول مرة أخرى.']
  };
  function tx(k, lang) { return T[k][lang === 'ar' ? 1 : 0]; }

  function lookup(sb, texts, to) {
    if (!texts.length) return Promise.resolve({});
    return sb.rpc('sc_lookup_translations', { p_texts: texts, p_to: to }).then(function (r) {
      var m = {};
      ((r && r.data) || []).forEach(function (x) { m[x.source_text] = { text: x.final_text, status: x.status }; });
      return m;
    }).catch(function () { return {}; });
  }

  function callAI(sb, text, to, type, id) {
    return sb.functions.invoke('sc-translate', { body: { text: text, to: to, origin_type: type, origin_id: id } }).then(function (res) {
      if (res.error) {
        var ctx = res.error.context;
        if (ctx && ctx.json) return ctx.json().catch(function () { return {}; }).then(function (j) { return { error: j.error || 'failed' }; });
        return { error: 'failed' };
      }
      return res.data || { error: 'failed' };
    }).catch(function () { return { error: 'failed' }; });
  }

  function setup(opts, item, hit) {
    var el = item.el, lang = opts.lang;
    if (el._sctBar && el._sctBar.parentNode) el._sctBar.parentNode.removeChild(el._sctBar);
    var origHtml = el.innerHTML;
    var bar = document.createElement('div');
    bar.className = 'sct-bar';
    el._sctBar = bar;
    el.insertAdjacentElement('afterend', bar);
    var trText = null, status = 'auto', showing = false;

    function note() {
      return status === 'reviewed' ? tx('checked', lang) : tx('auto', lang);
    }
    function render() {
      bar.innerHTML = '';
      if (trText === null) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'sct-btn'; b.textContent = tx('translate', lang);
        b.addEventListener('click', run);
        bar.appendChild(b);
        return;
      }
      var n = document.createElement('span'); n.className = 'sct-note';
      n.textContent = showing ? note() + ' · ' : '';
      var l = document.createElement('button'); l.type = 'button'; l.className = 'sct-link';
      l.textContent = showing ? tx('showOrig', lang) : tx('showTr', lang);
      l.addEventListener('click', function () { showing = !showing; apply(); });
      if (showing) bar.appendChild(n);
      bar.appendChild(l);
    }
    function apply() {
      if (showing) { el.textContent = trText; el.dir = opts.to === 'ar' ? 'rtl' : 'ltr'; }
      else { el.innerHTML = origHtml; el.removeAttribute('dir'); }
      render();
    }
    function run() {
      var btn = bar.querySelector('.sct-btn');
      if (btn) { btn.disabled = true; btn.textContent = tx('working', lang); }
      callAI(opts.sb, item.text, opts.to, item.type, item.id).then(function (r) {
        if (r && r.text) { trText = r.text; status = r.status || 'auto'; showing = true; apply(); return; }
        var k = r && r.error === 'limit' ? 'limit' : (r && (r.error === 'paused' || r.error === 'not_configured')) ? 'off' : 'fail';
        bar.innerHTML = '';
        var e = document.createElement('span'); e.className = 'sct-err'; e.textContent = tx(k, lang);
        bar.appendChild(e);
        if (k === 'fail') setTimeout(render, 2500);
      });
    }
    if (hit) { trText = hit.text; status = hit.status; showing = true; apply(); } else { render(); }
  }

  function enhanceAll(opts) {
    css();
    var items = (opts.items || []).filter(function (it) {
      if (!it.el || !it.text || !it.id) return false;
      var l = langOf(it.text);
      return l && l !== opts.to;
    });
    if (!items.length) return;
    var texts = [];
    items.forEach(function (it) { if (texts.indexOf(it.text) < 0) texts.push(it.text); });
    lookup(opts.sb, texts, opts.to).then(function (map) {
      items.forEach(function (it) { setup(opts, it, map[it.text] || null); });
    });
  }

  window.ScTranslate = { enhanceAll: enhanceAll, langOf: langOf };
})();
