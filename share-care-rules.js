/* Share & Care: simple text checks that back up the Community Guidelines.
   ScRules.check(text) -> { phone, medication, money, resale, contact }  (booleans)
   ScRules.blockers(text, lang) -> message string if the text must not be posted, else ''
   ScRules.labels(text) -> ['Phone number', 'Medication', ...] (for admin badges)
   Pure client-side. Flags are a nudge for members and a prompt for admins, never a verdict. */
(function (global) {
  var AR_DIGITS = /[٠-٩۰-۹]/g;
  function normDigits(s) {
    return String(s || '').replace(AR_DIGITS, function (c) {
      var code = c.charCodeAt(0);
      return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
    });
  }
  function phoneIn(text) {
    var t = normDigits(text);
    // dates such as 12-12-2026 or 1.2.26 are not phone numbers
    t = t.replace(/\b\d{1,2}[-.\/]\d{1,2}[-.\/]\d{2,4}\b/g, ' ');
    var runs = t.match(/\+?\d[\d\s\-().]{6,}\d/g) || [];
    for (var i = 0; i < runs.length; i++) {
      if (runs[i].replace(/\D/g, '').length >= 8) return true;
    }
    return false;
  }
  var MEDICATION = /\b(medicine|medicines|medication|medications|pills?|antibiotics?|painkillers?|paracetamol|panadol|ibuprofen|insulin|prescription|inhaler|capsules?)\b|دواء|أدوية|ادوية|حبوب|مضاد حيوي|بنادول|انسولين|إنسولين|وصفة طبية|بخاخ/i;
  var MONEY = /\b(send (me )?money|pay me|need money|financial (help|support|assistance)|bank transfer|iban|loan|cash)\b|تحويل مال|حوالة|مساعدة مالية|محتاج فلوس|احتاج مال|قرض/i;
  var RESALE = /\b(for sale|selling|i sell|sell it|price|how much|qar|riyals?)\b|للبيع|أبيع|ابيع|بكم|سعر|ريال/i;
  var CONTACT = /\b(whats ?app|call me|text me|dm me|message me privately|private message)\b|واتس|اتصل بي|راسلني خاص/i;

  function check(text) {
    var t = String(text || '');
    return {
      phone: phoneIn(t),
      medication: MEDICATION.test(t),
      money: MONEY.test(t),
      resale: RESALE.test(t),
      contact: CONTACT.test(t)
    };
  }
  var LABELS = {
    phone: ['Phone number in text', 'رقم هاتف في النص'],
    medication: ['Medication wording', 'كلمات عن الأدوية'],
    money: ['Money wording', 'كلمات عن المال'],
    resale: ['Sale / price wording', 'كلمات عن البيع أو السعر'],
    contact: ['Asks to contact privately', 'يطلب التواصل بشكل خاص']
  };
  function labels(text, lang) {
    var c = check(text), out = [], idx = lang === 'ar' ? 1 : 0;
    Object.keys(LABELS).forEach(function (k) { if (c[k]) out.push(LABELS[k][idx]); });
    return out;
  }
  // Things that cannot be posted at all (see Community Guidelines).
  function blockers(text, lang) {
    var c = check(text), ar = lang === 'ar';
    if (c.phone) {
      return ar
        ? 'يرجى عدم وضع أرقام هاتف في المنشور. استخدم المحادثة داخل شارك و اهتم بدلاً من ذلك.'
        : 'Please take phone numbers out of your post. Use the chat on Share & Care instead.';
    }
    if (c.medication) {
      return ar
        ? 'لا يمكن نشر الأدوية على شارك و اهتم. يرجى إزالة أي ذكر للأدوية.'
        : "Medication can't be posted on Share & Care. Please remove it from your post.";
    }
    return '';
  }
  global.ScRules = { check: check, labels: labels, blockers: blockers };
})(window);
