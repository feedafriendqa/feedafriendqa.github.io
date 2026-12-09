/* Share & Care trust badges: FAF Verified (approved by Feed a Friend) and ID Verified (QID checked). Community members show no badge. */
window.ScTrust = (function () {
  var ICON = {
    faf: '<svg viewBox="0 0 80 84" aria-hidden="true"><path d="M40 4 L70 15 V40 C70 59 56 72 40 79 C24 72 10 59 10 40 V15 Z" fill="#08752F"/><path d="M40 57 C27 48 23 41 23 35 C23 29.5 27.5 26 32 26 C35.5 26 38.5 28 40 31 C41.5 28 44.5 26 48 26 C52.5 26 57 29.5 57 35 C57 41 53 48 40 57 Z" fill="#FFFFFF"/></svg>',
    id: '<svg viewBox="0 0 80 84" aria-hidden="true"><rect x="6" y="16" width="68" height="48" rx="9" fill="#1D6FB8"/><circle cx="26" cy="35" r="6" fill="#FFFFFF"/><path d="M15 55 C15 47.5 20 44.5 26 44.5 C32 44.5 37 47.5 37 55 Z" fill="#FFFFFF"/><rect x="44" y="30" width="22" height="4" rx="2" fill="#FFFFFF"/><rect x="44" y="39" width="16" height="4" rx="2" fill="#FFFFFF"/><circle cx="62" cy="58" r="14" fill="#FFFFFF"/><circle cx="62" cy="58" r="11" fill="#1D6FB8"/><path d="M56.5 58.5 L60.5 62.5 L68 54.5" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var TXT = {
    faf: { en: 'FAF Verified', ar: '\u0645\u0648\u062b\u0651\u0642 \u0645\u0646 \u0641\u064a\u062f \u0623 \u0641\u0631\u064a\u0646\u062f',
           tipEn: 'Checked and approved by Feed a Friend', tipAr: '\u062a\u0645 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646\u0647 \u0648\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0639\u0644\u064a\u0647 \u0645\u0646 \u0641\u064a\u062f \u0623 \u0641\u0631\u064a\u0646\u062f',
           bg: '#E7F3EB', fg: '#065A24' },
    id:  { en: 'ID Verified', ar: '\u0647\u0648\u064a\u0629 \u0645\u0648\u062b\u0651\u0642\u0629',
           tipEn: 'ID checked by Feed a Friend', tipAr: '\u062a\u0645 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0647\u0648\u064a\u0629 \u0645\u0646 \u0642\u0628\u0644 \u0641\u064a\u062f \u0623 \u0641\u0631\u064a\u0646\u062f',
           bg: '#E6F0FA', fg: '#14507F' }
  };
  function html(level, lang, opts) {
    var t = TXT[level];
    if (!t) return '';
    var ar = lang === 'ar';
    var lg = opts && opts.size === 'lg';
    var h = lg ? 20 : 14;
    var style = 'display:inline-flex;align-items:center;gap:' + (lg ? 6 : 4) + 'px;background:' + t.bg + ';color:' + t.fg +
      ';font:800 ' + (lg ? 12 : 10.5) + 'px/1 Nunito,Arial,sans-serif;padding:' + (lg ? '5px 12px 5px 8px' : '2px 8px 2px 5px') + ';border-radius:999px;vertical-align:middle;white-space:nowrap;';
    return '<span class="sc-trust sc-trust-' + level + '" title="' + (ar ? t.tipAr : t.tipEn) + '" style="' + style + '">' +
      '<span style="display:inline-block;width:' + h + 'px;height:' + h + 'px;">' + ICON[level].replace('<svg ', '<svg width="' + h + '" height="' + h + '" ') + '</span>' +
      (ar ? t.ar : t.en) + '</span>';
  }
  return { html: html, icon: function (level) { return ICON[level] || ''; } };
})();
