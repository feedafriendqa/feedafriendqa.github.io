/* Share & Care: "Report this listing" dialog (shared by item and request pages).
   Usage: ScReport.open({ sb, type: 'item' | 'request' | 'member', id, lang }) */
(function () {
  var REASONS = [
    ['Not a real need, or looks like a scam', 'ليس حاجة حقيقية، أو يبدو احتيالاً'],
    ['Asking for money or payment', 'يطلب مالاً أو دفعاً'],
    ['Inappropriate or offensive', 'غير لائق أو مسيء'],
    ['Wrong category or misleading', 'فئة خاطئة أو مضلل'],
    ['Something else', 'شيء آخر']
  ];
  function css() {
    if (document.getElementById('scReportCss')) return;
    var s = document.createElement('style');
    s.id = 'scReportCss';
    s.textContent =
      '.scr-back{position:fixed;inset:0;background:rgba(19,41,26,.55);display:flex;align-items:center;justify-content:center;padding:20px;z-index:10001;}' +
      '.scr-box{background:#fff;border-radius:22px;max-width:420px;width:100%;padding:24px 22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.25);max-height:90vh;overflow:auto;font-family:"Nunito Sans",sans-serif;color:#2B2F2C;}' +
      '.scr-box h3{font-family:"Plus Jakarta Sans","League Spartan",sans-serif;font-size:20px;color:#0B5A24;margin:0 0 6px;}' +
      '.scr-box p{font-size:13.5px;line-height:1.5;margin:0 0 12px;color:#5d655e;}' +
      '.scr-opt{display:flex;gap:10px;align-items:center;padding:11px 12px;border:1.5px solid #EBEAE3;border-radius:12px;margin-bottom:8px;font-size:14px;font-weight:600;cursor:pointer;}' +
      '.scr-opt.on{border-color:#C45CF0;background:#F7ECFD;}' +
      '.scr-opt input{accent-color:#C45CF0;}' +
      '.scr-box textarea{width:100%;border:1.5px solid #EBEAE3;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;min-height:70px;margin:4px 0 12px;box-sizing:border-box;}' +
      '.scr-err{color:#B3382A;font-size:13px;font-weight:700;margin:0 0 10px;display:none;}' +
      '.scr-row{display:flex;gap:10px;}' +
      '.scr-row button{flex:1;border:0;border-radius:999px;padding:12px;font-weight:800;font-size:14px;cursor:pointer;font-family:inherit;}' +
      '.scr-cancel{background:#F3F5F0;color:#2B2F2C;}' +
      '.scr-send{background:#C45CF0;color:#fff;}' +
      '.scr-send[disabled]{opacity:.6;}';
    document.head.appendChild(s);
  }
  function open(o) {
    css();
    var ar = o.lang === 'ar';
    var t = function (en, arTxt) { return ar ? arTxt : en; };
    var back = document.createElement('div');
    back.className = 'scr-back';
    back.setAttribute('dir', ar ? 'rtl' : 'ltr');
    var what = o.type === 'item' ? t('listing', 'الإعلان') : o.type === 'request' ? t('request', 'الطلب') : t('member', 'العضو');
    back.innerHTML =
      '<div class="scr-box" role="dialog" aria-modal="true">' +
      '<h3>' + t('Report this ' + what, 'الإبلاغ عن ' + what) + '</h3>' +
      '<p>' + t('Tell us what is wrong. Our team will look at it. The person will not be told who reported.', 'أخبرنا ما المشكلة. سيراجعها فريقنا. لن يعرف الشخص من أبلغ.') + '</p>' +
      REASONS.map(function (r, i) { return '<label class="scr-opt"><input type="radio" name="scrReason" value="' + i + '"><span>' + (ar ? r[1] : r[0]) + '</span></label>'; }).join('') +
      '<textarea maxlength="500" id="scrDetails" placeholder="' + t('Anything else we should know? (optional)', 'أي شيء آخر نحتاج معرفته؟ (اختياري)') + '"></textarea>' +
      '<div class="scr-err" id="scrErr"></div>' +
      '<div class="scr-row"><button type="button" class="scr-cancel">' + t('Cancel', 'إلغاء') + '</button><button type="button" class="scr-send">' + t('Send report', 'إرسال البلاغ') + '</button></div>' +
      '</div>';
    document.body.appendChild(back);
    var close = function () { back.remove(); };
    var err = back.querySelector('#scrErr');
    back.querySelectorAll('.scr-opt').forEach(function (l) {
      l.addEventListener('click', function () {
        back.querySelectorAll('.scr-opt').forEach(function (x) { x.classList.remove('on'); });
        l.classList.add('on');
      });
    });
    back.querySelector('.scr-cancel').addEventListener('click', close);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('.scr-send').addEventListener('click', async function () {
      var btn = this;
      var sel = back.querySelector('input[name=scrReason]:checked');
      err.style.display = 'none';
      if (!sel) { err.textContent = t('Please choose a reason.', 'يرجى اختيار سبب.'); err.style.display = 'block'; return; }
      var session = (await o.sb.auth.getSession()).data.session;
      if (!session) { location.href = 'share-care-login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return; }
      btn.disabled = true;
      var res = await o.sb.rpc('sc_submit_report', {
        p_type: o.type, p_target: o.id, p_reason: REASONS[+sel.value][0], p_details: back.querySelector('#scrDetails').value.trim() || null
      });
      btn.disabled = false;
      if (res.error) { err.textContent = res.error.message; err.style.display = 'block'; return; }
      back.querySelector('.scr-box').innerHTML =
        '<h3>' + t('Thank you', 'شكراً لك') + '</h3><p>' + t('We have received your report and our team will look at it.', 'تلقينا بلاغك وسيراجعه فريقنا.') + '</p>' +
        '<div class="scr-row"><button type="button" class="scr-send" id="scrOk">OK</button></div>';
      back.querySelector('#scrOk').addEventListener('click', close);
    });
  }
  window.ScReport = { open: open };
})();
