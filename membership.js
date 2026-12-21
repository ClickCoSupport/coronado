/* Membership Form — Chabad of Coronado (form 6926340) */
/* Loaded from GitHub via jsDelivr. One line on the ChabadOne page:
   <script src="https://cdn.jsdelivr.net/gh/ClickCoSupport/coronado@main/membership.js"></script> */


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
  var RANGES = {
    'chaimember':     { lo: 180,  hi: 539,   step: 10,  amounts: 'cid_102' },
    'goldmember':     { lo: 540,  hi: 999,   step: 10,  amounts: 'cid_103' },
    'platinummember': { lo: 1000, hi: 4999,  step: 10,  amounts: 'cid_104' },
    'foundermember':  { lo: 5000, hi: 25000, step: 100, amounts: 'cid_118' }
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
    }
    for (var tp = 0; tp < TIER_PARTS.length; tp++) {
      (function (part) {
        var radio = form.querySelector('#' + part.radio);
        var item = radio ? radio.closest('.form-radio-item') : null;
        if (!item) return;
        var label = item.querySelector('label');
        var blurbLi = form.querySelector('#' + part.blurb);
        var amountLi = form.querySelector('#' + part.amount);

        /* body holds: head (name/price), button, amount, then perks last */
        var body = el('div', 'tier-body');
        var blurbInner = blurbLi ? blurbLi.querySelector('.form-html') : null;
        var headPart = blurbInner ? blurbInner.querySelector('.tier-head') : null;
        var perksPart = blurbInner ? blurbInner.querySelector('.tier-perks') : null;
        if (headPart) body.appendChild(headPart);
        /* "Choose Chai", "Choose Gold", ... from the option name */
        var cta = el('span', 'tier-cta');
        cta.appendChild(el('span', 'tier-cta-pick', 'Choose ' + String(radio.value).replace(/\s*member\s*$/i, '')));
        cta.appendChild(el('span', 'tier-cta-on', 'Selected'));
        body.appendChild(cta);
        item.appendChild(body);

        /* click anywhere in the card selects this tier */
        var selectTier = function () {
          if (!radio.checked) { radio.checked = true; fire(radio, 'change'); }
        };
        item.addEventListener('click', function (e) {
          if (e.target.closest('.tier-amount')) return;   /* amount clicks handled separately */
          selectTier();
        });
        item.addEventListener('keydown', function (e) {
          if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('.tier-amount')) {
            e.preventDefault(); selectTier();
          }
        });

        /* amount field sits after the body but still inside the card; its own
           clicks handle the chips and must not bubble up to selectTier */
        if (amountLi) {
          amountLi.className = (amountLi.className || '').replace(/form-field-hidden/g, '');
          amountLi.style.display = '';
          amountLi.classList.add('tier-amount');
          body.appendChild(amountLi);
          amountLi.addEventListener('click', function (e) { e.stopPropagation(); });
        }
        /* perks last, so button + amount sit above them */
        if (perksPart) body.appendChild(perksPart);
        if (blurbLi) blurbLi.parentNode.removeChild(blurbLi);
      })(TIER_PARTS[tp]);
    }

    /* 4. Amount fields: Other box + slider + heading + note + Continue */
    var amountCids = ['cid_102', 'cid_103', 'cid_104', 'cid_118'];
    for (var o = 0; o < amountCids.length; o++) {
      (function (cid) {
        var id = cid.replace('cid_', '');
        var otherRadio = form.querySelector('#other_' + id);
        var otherInput = form.querySelector('#input_' + id);
        if (otherRadio && otherInput) {
          otherInput.placeholder = 'Other';
          otherInput.setAttribute('inputmode', 'decimal');
          var item = otherRadio.closest('.form-radio-item');
          if (item) item.addEventListener('click', function () {
            if (!otherRadio.checked) otherRadio.click();
            otherInput.disabled = false; otherInput.focus();
          });
          var presets = form.querySelectorAll('#' + cid + ' input[type="radio"]:not(.form-radio-other)');
          for (var t = 0; t < presets.length; t++) {
            presets[t].addEventListener('change', function () {
              if (this.checked && otherInput.value !== '') { otherInput.value = ''; fire(otherInput, 'input'); fire(otherInput, 'change'); }
            });
          }
          /* only check the minimum once they leave the field (not mid-typing) */
          otherInput.addEventListener('blur', function () {
            otherInput.setAttribute('data-touched', '1');
            if (window.__memberUpdate) window.__memberUpdate();
          });
          otherInput.addEventListener('focus', function () {
            otherInput.removeAttribute('data-touched');
            if (window.__memberUpdate) window.__memberUpdate();
          });
        }
      })(amountCids[o]);
    }

    for (var sKey in RANGES) {
      if (!RANGES.hasOwnProperty(sKey)) continue;
      (function (cfg) {
        var wrap = form.querySelector('#' + cfg.amounts);
        if (!wrap || wrap.querySelector('.amount-slider')) return;
        var id = cfg.amounts.replace('cid_', '');
        var otherInput = form.querySelector('#input_' + id);
        var otherRadio = form.querySelector('#other_' + id);

        if (!wrap.querySelector('.amount-head'))
          wrap.insertBefore(el('div', 'amount-head', 'Choose your monthly amount'), wrap.firstChild);

        var slider = document.createElement('input');
        slider.type = 'range'; slider.min = cfg.lo; slider.max = cfg.hi; slider.step = cfg.step; slider.value = cfg.lo;
        slider.className = 'amount-range';
        slider.setAttribute('aria-label', 'Choose your monthly amount');
        var row = el('div', 'amount-slider'); row.appendChild(slider); wrap.appendChild(row);

        wrap.appendChild(el('div', 'amount-note'));

        var go = el('span', 'amount-go is-off');
        go.setAttribute('role', 'button'); go.setAttribute('tabindex', '0'); go.textContent = 'Continue';
        wrap.appendChild(go);

        var paint = function (v) {
          var pct = ((v - cfg.lo) / (cfg.hi - cfg.lo)) * 100;
          slider.style.background = 'linear-gradient(to right, var(--navy) 0%, var(--navy) ' + pct + '%, #e1e4ee ' + pct + '%, #e1e4ee 100%)';
        };
        slider.addEventListener('input', function () {
          var v = num(this.value); paint(v);
          if (otherRadio && !otherRadio.checked) otherRadio.click();
          if (otherInput) { otherInput.disabled = false; otherInput.value = v; fire(otherInput, 'input'); fire(otherInput, 'change'); }
        });
        slider.addEventListener('reset-paint', function () { paint(cfg.lo); });

        var sync = function () {
          var picked = form.querySelector('#' + cfg.amounts + ' input[type="radio"]:checked');
          var v = 0;
          if (picked && picked.className.indexOf('form-radio-other') !== -1) v = otherInput ? num(otherInput.value) : 0;
          else if (picked) v = num(picked.value);
          if (!v) return;
          slider.value = Math.min(Math.max(v, cfg.lo), cfg.hi);
          paint(num(slider.value));
        };
        var ins = form.querySelectorAll('#' + cfg.amounts + ' input');
        for (var q = 0; q < ins.length; q++) { ins[q].addEventListener('change', sync); ins[q].addEventListener('input', sync); }
        paint(cfg.lo);
      })(RANGES[sKey]);
    }

    /* 5. Current selection */
    function current() {
      var tr = form.querySelectorAll('#cid_95 input[type="radio"]:checked');
      var tier = null;
      for (var i = 0; i < tr.length; i++) if (/^q95(_|$)/.test(tr[i].name || '')) { tier = tr[i]; break; }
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

    /* 6. Recap card */
    var recap = el('div', 'tier-recap');
    recap.innerHTML =
      '<div class="tier-recap-cap">Your membership</div>' +
      '<div class="tier-recap-tier"></div>' +
      '<div class="tier-recap-amount"></div>' +
      '<div class="tier-recap-note">Charged today, then the 1st of every month. Cancel anytime.</div>' +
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
          else if (inp.className.indexOf('form-radio-other-input') !== -1) { inp.value = ''; inp.disabled = true; }
        }
        var sl = box.querySelector('.amount-range'); if (sl) { sl.value = sl.min; fire(sl, 'reset-paint'); }
      }
    }
    function update() {
      var c = current(); var cfg = c ? c.cfg : null;
      for (var i = 0; i < amountCids.length; i++) {
        var box = form.querySelector('#' + amountCids[i]); if (!box) continue;
        var isCur = cfg && cfg.amounts === amountCids[i];
        var note = box.querySelector('.amount-note'); var go = box.querySelector('.amount-go');
        /* below the tier minimum? only flag it once the Other field is blurred,
           so typing "2" on the way to "200" doesn't warn mid-entry. */
        var otherBox = form.querySelector('#input_' + amountCids[i].replace('cid_', ''));
        var touched = otherBox && otherBox.getAttribute('data-touched');
        var below = isCur && c.amount && c.amount < cfg.lo;   /* actually below the floor */
        var showWarn = below && touched;                      /* but only warn after blur */
        if (note) {
          if (showWarn) note.innerHTML = '<span class="amount-error">The minimum for this membership is ' + money(cfg.lo) + '/mo.</span>';
          else note.innerHTML = (isCur && c.amount) ? '<b>' + money(c.amount) + '</b> a month. <br>Charged today, then the 1st of every month.' : 'Pick an amount or drag the meter.';
        }
        if (go) { var ready = isCur && c.amount && !below; go.className = 'amount-go' + (ready ? '' : ' is-off'); go.textContent = ready ? 'Continue \u00b7 ' + money(c.amount) + '/mo' : 'Continue'; }
      }
      if (c && c.amount) {
        var rt = recap.querySelector('.tier-recap-tier'); var ra = recap.querySelector('.tier-recap-amount');
        if (rt) rt.textContent = c.name;
        if (ra) ra.innerHTML = '<b>' + money(c.amount) + '</b><small>/mo</small>';
      }
    }
    window.__memberUpdate = update;
    function reveal() {
      var c = current(); if (!c || !c.amount) return;
      if (c.amount < c.cfg.lo) return;   /* below the tier minimum */
      if (form.className.indexOf('tiers-picked') === -1) form.className += ' tiers-picked';
      form.className = form.className.replace(/\s*tiers-collapsed/g, '') + ' tiers-collapsed';
      var target = form.querySelector('.member-split') || form.querySelector('.custom-form-wrap');
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    var tierRadios = Array.prototype.filter.call(form.querySelectorAll('#cid_95 input[type="radio"]'), function (r) { return /^q95(_|$)/.test(r.name || ''); });
    for (var r = 0; r < tierRadios.length; r++) {
      tierRadios[r].addEventListener('change', function () {
        var cid = (RANGES[key(this.value)] || {}).amounts;
        clearAmounts(cid);
        /* start on the level's lowest amount, unless one is already picked */
        if (cid && !form.querySelector('#' + cid + ' input[type="radio"]:checked')) {
          var lowest = form.querySelector('#' + cid + ' input[type="radio"]:not(.form-radio-other)');
          if (lowest) lowest.click();
        }
        update();
      });
    }
    (function () {
      var watch = [];
      ['#cid_102 input', '#cid_103 input', '#cid_104 input', '#cid_118 input'].forEach(function (sel) {
        var ns = form.querySelectorAll(sel); for (var i = 0; i < ns.length; i++) watch.push(ns[i]);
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
