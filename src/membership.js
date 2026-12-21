/* Membership Form — Chabad of Coronado (form 6926340) */
/* Loaded by the loader in /membership.js, from this folder at the newest commit. */


/* ---- 1. ChabadOne form redesign loader ---- */
/* ChabadOne form redesign loader — membership form 6926340 only.
   Sets the form's design variables, then loads the official
   Chabad.org form stylesheet and script. */
(function () {
  var targetForm = "form[name='form_6926340']";

  function loadFormRedesign() {
    if (!document.querySelector(targetForm)) return;
    if (window.form6926340RedesignLoaded) return;
    window.form6926340RedesignLoaded = true;

    /* Styling variables for this form only */
    var styles = document.createElement('style');
    styles.textContent =
      "form[name='form_6926340'] {" +
      '  --font-form-main: "Muli", sans-serif;' +
      '  --primary-form-color: #1b2a5c;' +
      '  --contrast-form-color: #1b2a5c;' +
      '  --accent-form-color: #616FA8;' +
      '  --accent-form-light: #fbfbfb;' +
      '  --accent-form-medium: #e4e2db;' +
      '  --border-form-color: #e4e2db;' +
      '  --text-form-dark: #16161a;' +
      '  --text-form-muted: #6b6b70;' +
      '  --form-scale: 0.9;' +
      '  --form-line-space: 10px;' +   /* vertical space per field row (was 20px) */
      '  --form-label-gap: 5px;' +     /* gap between a label and its input */
      '}';
    document.head.appendChild(styles);

    /* Official Chabad.org form CSS */
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://w2.Chabad.org/images/Shluchim/minisites/themes/form-redesign/form-style.css';
    document.head.appendChild(css);

    /* Official Chabad.org form JavaScript */
    var script = document.createElement('script');
    script.src = 'https://w2.Chabad.org/images/Shluchim/minisites/themes/form-redesign/form-script.js';
    document.body.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadFormRedesign);
  } else {
    loadFormRedesign();
  }
})();

/* ---- 2. Membership layout and behaviour ---- */
/* Membership 2026 — form 6926340 (restructured, level rows)
   Tier chooser  = field 95 (Chai / Gold / Platinum / Founder Member)
   Tier blurbs   = static HTML in 99 / 116 / 117 / 119
   Amounts       = 102 / 103 / 104 / 118, shown by the form when their tier is picked
   Member info   = header 114 through field 40 (gated by checkbox 112)
   Members list  = title 111 + names 107 (marquee) */
(function () {
  /* in order, lowest level first: used to find which level an amount belongs to */
  var RANGES = {
    'chaimember':     { lo: 180,  hi: 539,      amounts: 'cid_102' },
    'goldmember':     { lo: 540,  hi: 999,      amounts: 'cid_103' },
    'platinummember': { lo: 1000, hi: 4999,     amounts: 'cid_104' },
    'foundermember':  { lo: 5000, hi: Infinity, amounts: 'cid_118' }
  };

  function fire(elm, type) { var e = document.createEvent('HTMLEvents'); e.initEvent(type, true, true); elm.dispatchEvent(e); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function key(s) { return String(s).replace(/\s|\u00a0/g, '').toLowerCase(); }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function num(s) { return parseFloat(String(s).replace(/[^0-9.]/g, '')) || 0; }

  function init() {
    var form = document.querySelector('form[name="form_6926340"]');
    if (!form) return false;
    if (form.getAttribute('data-membership-init')) return true;
    form.setAttribute('data-membership-init', '1');
    if (window.console) console.log('[membership 6926340] running');

    /* 1. Wrap payment block (header 97 -> submit) */
    var startLi = form.querySelector('#header_97') ? form.querySelector('#header_97').closest('li') : null;
    var submitLi = form.querySelector('.form-submit-button') ? form.querySelector('.form-submit-button').closest('li') : null;
    if (startLi && submitLi && !form.querySelector('.custom-form-wrap')) {
      var wrap = el('div', 'custom-form-wrap');
      startLi.parentNode.insertBefore(wrap, startLi);
      var cur = startLi;
      while (cur) { var nxt = cur.nextElementSibling; wrap.appendChild(cur); if (cur === submitLi) break; cur = nxt; }
    }

    /* 2. Perk ticks — fill an existing empty tick, or add one if missing */
    var TICK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>';
    var perks = form.querySelectorAll('.tier-perk');
    for (var pi = 0; pi < perks.length; pi++) {
      var existing = perks[pi].querySelector('.tier-perk-tick');
      if (existing) { if (!existing.querySelector('svg')) existing.innerHTML = TICK_SVG; continue; }
      var tick = el('span', 'tier-perk-tick');
      tick.innerHTML = TICK_SVG;
      perks[pi].insertBefore(tick, perks[pi].firstChild);
    }

    /* 3. Fold each tier's blurb (99/116/117/119) and amount (102/103/104/118) into its radio row */
    var TIER_PARTS = [
      { radio: 'input_95_0', blurb: 'id_99',  amount: 'id_102' },
      { radio: 'input_95_1', blurb: 'id_116', amount: 'id_103' },
      { radio: 'input_95_2', blurb: 'id_117', amount: 'id_104' },
      { radio: 'input_95_3', blurb: 'id_119', amount: 'id_118' }
    ];

    /* column labels above the rows (hidden on phones) */
    var tierList = form.querySelector('#cid_95 .form-single-column');
    if (tierList && !form.querySelector('.tier-cols')) {
      var cols = el('div', 'tier-cols');
      cols.setAttribute('aria-hidden', 'true');
      ['Level', 'Monthly gift', 'What\u2019s included'].forEach(function (t) { cols.appendChild(el('span', null, t)); });
      tierList.parentNode.insertBefore(cols, tierList);
      tierList.parentNode.insertBefore(el('div', 'tier-kicker', 'Choose your level'), cols);
    }

    for (var tp = 0; tp < TIER_PARTS.length; tp++) {
      (function (part) {
        var radio = form.querySelector('#' + part.radio);
        var item = radio ? radio.closest('.form-radio-item') : null;
        if (!item) return;
        var blurbLi = form.querySelector('#' + part.blurb);
        var amountLi = form.querySelector('#' + part.amount);

        /* row holds: radio circle, name + price, perks, then the amount picker underneath */
        var body = el('div', 'tier-body');
        body.appendChild(el('span', 'tier-dot'));
        var blurbInner = blurbLi ? blurbLi.querySelector('.form-html') : null;
        var headPart = blurbInner ? blurbInner.querySelector('.tier-head') : null;
        var perksPart = blurbInner ? blurbInner.querySelector('.tier-perks') : null;
        if (headPart) body.appendChild(headPart);
        if (perksPart) body.appendChild(perksPart);
        item.appendChild(body);

        /* click anywhere in the row selects this tier; clicking the selected row again closes it */
        var selectTier = function () {
          if (!radio.checked) { radio.checked = true; fire(radio, 'change'); }
        };
        var deselectTier = function () {
          var picked = form.querySelectorAll('li.tier-amount input:checked');
          radio.checked = false;
          clearAmounts(null);
          fire(radio, 'change');
          for (var pk = 0; pk < picked.length; pk++) fire(picked[pk], 'change');
          update();
        };
        /* The ChabadOne form script also checks the radio when the row is clicked, and it can run
           before us. So decide open/close here, in the capture phase, before any handler runs;
           a close stops the click so nothing re-checks the radio. */
        item.addEventListener('click', function (e) {
          if (e.target.closest('.tier-amount') || !radio.checked) return;
          e.stopPropagation(); e.preventDefault();
          deselectTier();
        }, true);
        item.addEventListener('click', function (e) {
          if (e.target.closest('.tier-amount')) return;   /* amount clicks handled separately */
          selectTier();
        });
        item.addEventListener('keydown', function (e) {
          if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('.tier-amount')) {
            e.preventDefault();
            if (radio.checked) deselectTier(); else selectTier();
          }
        });

        /* amount field sits inside the row; its own clicks must not bubble up to selectTier */
        if (amountLi) {
          amountLi.className = (amountLi.className || '').replace(/form-field-hidden/g, '');
          amountLi.style.display = '';
          amountLi.classList.add('tier-amount');
          body.appendChild(amountLi);
          amountLi.addEventListener('click', function (e) { e.stopPropagation(); });
        }
        if (blurbLi) blurbLi.parentNode.removeChild(blurbLi);
      })(TIER_PARTS[tp]);
    }

    /* 4. Amount fields: preset bar + "Custom amount" segment + summary box / range note */
    var amountCids = ['cid_102', 'cid_103', 'cid_104', 'cid_118'];
    for (var o = 0; o < amountCids.length; o++) {
      (function (cid) {
        var wrap = form.querySelector('#' + cid);
        if (!wrap || wrap.querySelector('.gift-box')) return;
        var id = cid.replace('cid_', '');
        var otherRadio = form.querySelector('#other_' + id);
        var otherInput = form.querySelector('#input_' + id);

        wrap.insertBefore(el('div', 'amount-head', 'Choose your monthly gift'), wrap.firstChild);

        /* "$1000" -> "$1,000" on the preset labels */
        var presetLabels = wrap.querySelectorAll('.form-radio-item label span');
        for (var pl = 0; pl < presetLabels.length; pl++) {
          var n = num(presetLabels[pl].textContent);
          if (n && /^\s*\$?\s*[\d,]+(\.\d+)?\s*$/.test(presetLabels[pl].textContent)) presetLabels[pl].innerHTML = '<span class="amt-cur">$</span>' + money(n).slice(1);
        }

        if (otherRadio && otherInput) {
          otherInput.placeholder = 'Amount';
          otherInput.setAttribute('inputmode', 'decimal');
          otherInput.setAttribute('aria-label', 'Custom monthly amount');
          var item = otherRadio.closest('.form-radio-item');
          if (item) {
            item.classList.add('seg-other');
            var holder = otherInput.parentNode;
            item.insertBefore(el('span', 'seg-other-label', 'Custom amount'), holder);
            holder.insertBefore(el('span', 'seg-cur', '$'), otherInput);
            item.addEventListener('click', function () {
              if (!otherRadio.checked) otherRadio.click();
              otherInput.disabled = false; otherInput.focus();
              if (window.__memberUpdate) window.__memberUpdate();
            });
          }
          var presets = form.querySelectorAll('#' + cid + ' input[type="radio"]:not(.form-radio-other)');
          for (var t = 0; t < presets.length; t++) {
            presets[t].addEventListener('change', function () {
              if (this.checked && otherInput.value !== '') { otherInput.value = ''; fire(otherInput, 'input'); fire(otherInput, 'change'); }
            });
          }
          /* only flag a too-low amount once they leave the field (not mid-typing) */
          otherInput.addEventListener('blur', function () {
            otherInput.setAttribute('data-touched', '1');
            if (window.__memberUpdate) window.__memberUpdate();
          });
          otherInput.addEventListener('focus', function () {
            otherInput.removeAttribute('data-touched');
            if (window.__memberUpdate) window.__memberUpdate();
          });
        }

        var box = el('div', 'gift-box');
        box.innerHTML =
          '<div class="gift-text">' +
          '<div class="gift-line"></div></div>' +
          '<span class="amount-go" role="button" tabindex="0">Continue</span>';
        wrap.appendChild(box);
        var warn = el('div', 'gift-warn');
        warn.setAttribute('role', 'status');
        wrap.appendChild(warn);
        /* "Switch to Gold Member" — the warn sits inside the amount field, whose clicks stop there */
        var doSwitch = function (e) {
          var b = e.target.closest('.gift-switch');
          if (!b) return;
          e.preventDefault();
          switchTier(b.getAttribute('data-tier'), num(b.getAttribute('data-amount')));
        };
        warn.addEventListener('click', doSwitch);
        warn.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') doSwitch(e); });
      })(amountCids[o]);
    }

    /* 5. Current selection */
    var tierRadios = Array.prototype.filter.call(form.querySelectorAll('#cid_95 input[type="radio"]'), function (r) { return /^q95(_|$)/.test(r.name || ''); });
    function current() {
      var tier = null;
      for (var i = 0; i < tierRadios.length; i++) if (tierRadios[i].checked) { tier = tierRadios[i]; break; }
      var cfg = tier ? RANGES[key(tier.value)] : null;
      if (!tier || !cfg) return null;
      var picked = form.querySelector('#' + cfg.amounts + ' input[type="radio"]:checked');
      var amount = 0;
      if (picked && picked.className.indexOf('form-radio-other') !== -1) {
        var box = form.querySelector('#input_' + cfg.amounts.replace('cid_', ''));
        amount = box ? num(box.value) : 0;
      } else if (picked) amount = num(picked.value);
      return { name: tier.value, cfg: cfg, amount: amount };
    }
    /* the level an amount belongs to, or null if it's below every level */
    function tierFor(amount) {
      for (var k in RANGES) if (RANGES.hasOwnProperty(k) && amount >= RANGES[k].lo && amount <= RANGES[k].hi) {
        for (var i = 0; i < tierRadios.length; i++) if (key(tierRadios[i].value) === k) return tierRadios[i];
      }
      return null;
    }
    function inRange(c) { return c && c.amount && c.amount >= c.cfg.lo && c.amount <= c.cfg.hi; }

    /* 6. Recap card */
    var recap = el('div', 'tier-recap');
    recap.innerHTML =
      '<div class="tier-recap-cap">Your membership</div>' +
      '<div class="tier-recap-tier"></div>' +
      '<div class="tier-recap-amount"></div>' +
      '<div class="tier-recap-note">First gift today, then monthly. Cancel anytime by emailing us.</div>' +
      '<span class="tier-recap-edit" role="button" tabindex="0">\u2190 Change membership</span>';
    var wrapEl = form.querySelector('.custom-form-wrap');
    if (wrapEl) {
      var split = el('div', 'member-split');
      wrapEl.parentNode.insertBefore(split, wrapEl);
      split.appendChild(wrapEl);
      var side = el('aside', 'member-aside'); side.appendChild(recap); split.appendChild(side);
    }
    var reopen = function () {
      form.className = form.className.replace(/\s*tiers-collapsed/g, '').replace(/\s*tiers-picked/g, '');
      var panel = form.querySelector('#id_95');
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    var editBtn = recap.querySelector('.tier-recap-edit');
    editBtn.addEventListener('click', reopen);
    editBtn.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reopen(); } });

    /* 7. State */
    function clearAmounts(exceptCid) {
      for (var c = 0; c < amountCids.length; c++) {
        if (amountCids[c] === exceptCid) continue;
        var box = form.querySelector('#' + amountCids[c]); if (!box) continue;
        var inputs = box.querySelectorAll('input');
        for (var i = 0; i < inputs.length; i++) {
          var inp = inputs[i];
          if (inp.type === 'radio') inp.checked = false;
          else if (inp.className.indexOf('form-radio-other-input') !== -1) { inp.value = ''; inp.disabled = true; inp.removeAttribute('data-touched'); }
        }
      }
    }
    function update() {
      var c = current(); var cfg = c ? c.cfg : null;
      for (var i = 0; i < amountCids.length; i++) {
        var cid = amountCids[i];
        var wrap = form.querySelector('#' + cid); if (!wrap) continue;
        var otherRadio = form.querySelector('#other_' + cid.replace('cid_', ''));
        var otherItem = otherRadio ? otherRadio.closest('.form-radio-item') : null;
        if (otherItem) otherItem.classList.toggle('is-custom', !!otherRadio.checked);
        var box = wrap.querySelector('.gift-box'); var warn = wrap.querySelector('.gift-warn');
        if (!box || !warn) continue;
        var isCur = cfg && cfg.amounts === cid;
        var ok = isCur && inRange(c);
        box.style.display = ok ? '' : 'none';
        var msg = '';
        if (ok) {
          box.querySelector('.gift-line').textContent = money(c.amount) + ' billed today, then monthly. Cancel anytime by emailing us.';
          box.querySelector('.amount-go').textContent = 'Continue';
        } else if (isCur && c.amount) {
          /* a too-low custom amount only shows once they leave the field */
          var otherBox = form.querySelector('#input_' + cid.replace('cid_', ''));
          var touched = otherBox && otherBox.getAttribute('data-touched');
          var fit = tierFor(c.amount);
          if (fit && c.amount > cfg.hi || fit && touched) {
            var short = String(fit.value).replace(/\s*member\s*$/i, '');
            msg = money(c.amount) + ' is in the ' + short + ' range. ' +
              '<span class="gift-switch" role="button" tabindex="0" data-tier="' + fit.id + '" data-amount="' + c.amount + '">Switch to ' + fit.value + '</span>';
          } else if (!fit && touched) {
            msg = 'The minimum for ' + c.name + ' is ' + money(cfg.lo) + '/mo.';
          }
        }
        /* only touch the DOM when the text changes, so a click on the link isn't lost to a re-render on blur */
        if (warn.innerHTML !== msg) warn.innerHTML = msg;
        warn.style.display = msg ? '' : 'none';
      }
      if (inRange(c)) {
        var rt = recap.querySelector('.tier-recap-tier'); var ra = recap.querySelector('.tier-recap-amount');
        if (rt) rt.textContent = c.name;
        if (ra) ra.innerHTML = '<b>' + money(c.amount) + '</b><small>/ mo</small>';
      }
    }
    window.__memberUpdate = update;

    /* move to another level, keeping the amount as that level's custom amount */
    function switchTier(radioId, amount) {
      var radio = form.querySelector('#' + radioId);
      if (!radio || !amount) return;
      if (!radio.checked) { radio.checked = true; fire(radio, 'change'); }
      var cfg = RANGES[key(radio.value)]; if (!cfg) return;
      var id = cfg.amounts.replace('cid_', '');
      var otherRadio = form.querySelector('#other_' + id);
      var otherInput = form.querySelector('#input_' + id);
      if (!otherRadio || !otherInput) return;
      if (!otherRadio.checked) otherRadio.click();
      otherInput.disabled = false; otherInput.value = amount;
      otherInput.setAttribute('data-touched', '1');
      fire(otherInput, 'input'); fire(otherInput, 'change');
      update();
      var row = radio.closest('.form-radio-item');
      if (row && row.scrollIntoView) row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function reveal() {
      var c = current(); if (!inRange(c)) return;
      if (form.className.indexOf('tiers-picked') === -1) form.className += ' tiers-picked';
      form.className = form.className.replace(/\s*tiers-collapsed/g, '') + ' tiers-collapsed';
      var target = form.querySelector('.member-split') || form.querySelector('.custom-form-wrap');
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    for (var r = 0; r < tierRadios.length; r++) {
      tierRadios[r].addEventListener('change', function () {
        var cid = (RANGES[key(this.value)] || {}).amounts;
        clearAmounts(cid);
        /* no amount is preselected: the summary box appears once they pick one */
        update();
      });
    }
    (function () {
      var watch = [];
      amountCids.forEach(function (cid) {
        var ns = form.querySelectorAll('#' + cid + ' input'); for (var i = 0; i < ns.length; i++) watch.push(ns[i]);
      });
      for (var i = 0; i < watch.length; i++) { watch[i].addEventListener('change', update); watch[i].addEventListener('input', update); }
    })();
    var gos = form.querySelectorAll('.amount-go');
    for (var g = 0; g < gos.length; g++) {
      gos[g].addEventListener('click', reveal);
      gos[g].addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } });
    }
    update();

    /* 8. Recurring */
    var recurring = form.querySelector('#input_90');
    if (recurring && !recurring.checked) recurring.click();

    /* 9. Numbered headers */
    var headers = form.querySelectorAll('h1.form-header, h2.form-header');
    for (var h = 0; h < headers.length; h++) {
      var head = headers[h];
      if (head.getAttribute('data-numbered')) continue;
      var m = head.textContent.replace(/^\s+|\s+$/g, '').match(/^(\d+)\s*[.)]\s*(.+)$/);
      if (!m) continue;
      head.setAttribute('data-numbered', '1'); head.textContent = '';
      head.appendChild(el('span', 'head-num', m[1])); head.appendChild(document.createTextNode(m[2]));
    }

    /* 10. Member-info box gated by checkbox 112 */
    var cb112 = form.querySelector('#input_112, #input_112_0');
    function buildMemberInfoBox() {
      var payHeader = form.querySelector('#header_114');
      var payStart = payHeader ? payHeader.closest('li') : null;
      if (!payStart || form.querySelector('.member-info-wrap')) return;
      var box = el('div', 'member-info-wrap');
      payStart.parentNode.insertBefore(box, payStart);
      /* MOVE ONLY. Never strip form-field-hidden or clear display — the builder's
         own conditionals control which fields show. Touching them here would
         force every conditional field in the range visible at once. */
      var payEnd = form.querySelector('#id_74'); var node = payStart;
      while (node) {
        var next = node.nextElementSibling;
        box.appendChild(node);
        if (payEnd && node === payEnd) break;
        node = next;
      }
      var memberWrap = form.querySelector('.custom-form-wrap');
      if (memberWrap) {
        var subBtn = memberWrap.querySelector('.form-submit-button');
        var subLi = subBtn ? subBtn.closest('li') : null;
        if (subLi && subLi.parentNode === memberWrap) memberWrap.insertBefore(box, subLi);
        else memberWrap.appendChild(box);
      }
    }
    if (cb112) {
      if (cb112.checked) buildMemberInfoBox();
      cb112.addEventListener('change', function () { if (this.checked) buildMemberInfoBox(); });
      var lbl = form.querySelector('label[for="' + cb112.id + '"]');
      var inner = lbl ? (lbl.querySelector('span') || lbl) : null;
      if (inner && !inner.querySelector('em')) {
        var full = inner.textContent.replace(/\u00a0/g, ' ').replace(/^\s+|\s+$/g, '');
        var close = full.indexOf(')');
        if (close > -1 && close < full.length - 1) {
          var tail = full.slice(close + 1).replace(/^[\s.\u2014-]+/, '');
          inner.textContent = full.slice(0, close + 1);
          if (tail) { var em = document.createElement('em'); em.textContent = tail; inner.appendChild(em); }
        }
      }
    }

    /* 10b. Move the Payment field's label (81) to sit under the "Credit Card"
           heading inside the payment table. */
    (function () {
      var lbl = form.querySelector('#label_81');
      var payTable = form.querySelector('#cid_81');
      if (!lbl || !payTable) return;
      if (payTable.querySelector('.pay-label-moved')) return;
      /* find the "Credit Card" header row (th) */
      var ths = payTable.querySelectorAll('tr.credit_card th, tr.credit_card td');
      var ccHeader = null;
      for (var i = 0; i < ths.length; i++) {
        if (/credit card/i.test(ths[i].textContent || '')) { ccHeader = ths[i].closest('tr'); break; }
      }
      if (!ccHeader) return;
      /* build a new row holding the label's content, insert right after Credit Card */
      var tr = document.createElement('tr');
      tr.className = 'pay-label-moved';
      var td = document.createElement('td');
      td.setAttribute('colspan', '2');
      /* pull the inner text/html of the label (its <label> children) */
      var holder = document.createElement('div');
      holder.className = 'pay-label-text';
      while (lbl.firstChild) holder.appendChild(lbl.firstChild);
      td.appendChild(holder);
      tr.appendChild(td);
      ccHeader.parentNode.insertBefore(tr, ccHeader.nextSibling);
      lbl.style.display = 'none';
    })();

    /* 10c. "Payment method" label above the Credit Card / Cash options */
    (function () {
      var payBox = form.querySelector('#cid_81');
      if (!payBox || payBox.querySelector('.pay-method-label')) return;
      payBox.insertBefore(el('div', 'pay-method-label', 'Payment method'), payBox.firstChild);
    })();

    /* 11. Sub-labels -> placeholders */
    var subs = form.querySelectorAll('.custom-form-wrap label.form-sub-label');
    for (var s2 = 0; s2 < subs.length; s2++) {
      var sub = subs[s2];
      var target = sub.getAttribute('for');
      var field = target ? form.querySelector('#' + target) : null;
      if (!field && sub.parentNode) field = sub.parentNode.querySelector('input, textarea');
      if (!field || field.tagName === 'SELECT') continue;
      if (field.type === 'radio' || field.type === 'checkbox') continue;
      var text = sub.textContent.replace(/\u00a0/g, ' ').replace(/^\s+|\s+$/g, '');
      if (!text) { sub.style.display = 'none'; continue; }
      if (!field.getAttribute('placeholder')) field.setAttribute('placeholder', text);
      if (!field.getAttribute('aria-label')) field.setAttribute('aria-label', text);
      sub.style.display = 'none';
    }

    /* 13. Members marquee */
    var nameBlock = form.querySelector('#text_107');
    if (nameBlock && !form.querySelector('.member-marquee')) {
      var rawhtml = nameBlock.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<\/div>/gi, '\n').replace(/<[^>]*>/g, '');
      var holder = document.createElement('div'); holder.innerHTML = rawhtml;
      var names = [];
      holder.textContent.split('\n').forEach(function (nm) { nm = nm.replace(/\u00a0/g, ' ').replace(/^\s+|\s+$/g, ''); if (nm) names.push(nm); });
      if (names.length) {
        var titleLi = form.querySelector('#id_111');
        var namesLi = nameBlock.closest('li');
        var host = titleLi || namesLi;
        var section = el('div', 'members-section');
        host.parentNode.insertBefore(section, host);
        if (titleLi) section.appendChild(titleLi);
        var marquee = el('div', 'member-marquee');
        var halfAt = Math.ceil(names.length / 2);
        var rows = [names.slice(0, halfAt), names.slice(halfAt)];
        for (var ri = 0; ri < rows.length; ri++) {
          if (!rows[ri].length) continue;
          var lane = el('div', 'member-lane' + (ri ? ' member-lane-alt' : ''));
          var track = el('div', 'member-track');
          for (var pass = 0; pass < 2; pass++) for (var ni = 0; ni < rows[ri].length; ni++) track.appendChild(el('span', 'member-name', rows[ri][ni]));
          lane.appendChild(track); marquee.appendChild(lane);
        }
        section.appendChild(marquee);
      }
      if (nameBlock.closest('li')) nameBlock.closest('li').style.display = 'none';
    }

    return true;
  }

  function start() {
    if (init()) return;
    var tries = 0;
    var timer = setInterval(function () { if (init() || ++tries > 40) clearInterval(timer); }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
