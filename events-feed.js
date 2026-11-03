/* Chabad of Coronado: custom events feed (v15)
   Rebuilds the Chabad.org calendar Events view as a card grid with category filters.
   Exits immediately on every other page. */
(function () {
  var CONFIG = {
    hideUncategorized: true,  // hides yahrzeits and other entries with no category
    showShabbatTimes: true,   // candle lighting / Shabbat ends strip above the events
    fullWidth: true,          // widen the events column and move the sidebar below it on desktop
    lookaheadPages: 3         // extra calendar pages read to see where a series ends
  };

  // One color per category, assigned in the order the categories appear in Chabad.org.
  // c = button fill, dot = filter-pill dot (the original swatch), on = button text, ink = title color.
  // Coral and teal use a deeper shade for buttons and titles so white text stays readable.
  var PALETTE = [
    { c: '#C9461F', dot: '#F16C49', on: '#FFFFFF', ink: '#C9461F', soft: '#FDEDE8' },
    { c: '#6352A0', dot: '#6352A0', on: '#FFFFFF', ink: '#6352A0', soft: '#EFEDF7' },
    { c: '#1F7E7E', dot: '#6DCACA', on: '#FFFFFF', ink: '#1F7E7E', soft: '#E6F6F6' },
    { c: '#0C2356', dot: '#0C2356', on: '#FFFFFF', ink: '#0C2356', soft: '#E7EAF1' },
    { c: '#C23A60', dot: '#DA4D72', on: '#FFFFFF', ink: '#C23A60', soft: '#FBEAF0' }
  ];
  var NOCAT = { c: '#317cb8', dot: '#317cb8', on: '#FFFFFF', ink: '#317cb8', soft: '#EAF2F9' };
  var catVars = function (p) { return '--cat:' + p.c + ';--cat-on:' + p.on + ';--cat-ink:' + p.ink + ';--cat-soft:' + p.soft; };

  var DAY = 86400000;
  var svg = function (w, body, sw) { return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; };
  var ICON = {
    pin: svg(16, '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    repeat: svg(13, '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>', 2.4),
    book: svg(13, '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>', 2.4),
    candle: svg(18, '<path d="M12 3c1.5 1.8 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2.2 2-4z"/><rect x="9" y="11" width="6" height="10" rx="1"/>'),
    cal: svg(20, '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 13.5v4M10 15.5h4"/>'),
    clock: svg(14, '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    plus: svg(18, '<path d="M12 5v14M5 12h14"/>', 2.2),
    arrowShort: svg(16, '<path d="M5 12h14M13 6l6 6-6 6"/>', 2.4),
    arrow: '<svg width="38" height="12" viewBox="0 0 38 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6h35M31 1l5 5-5 5"/></svg>',
  };

  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clean = function (s) { return String(s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); };
  var fmt = function (d, o) { return d.toLocaleDateString('en-US', o); };
  var dowName = function (d, short) { var n = fmt(d, { weekday: short ? 'short' : 'long' }); return n.indexOf('Sat') === 0 ? 'Shabbat' : n; };

  function rowDate(row) {
    var dEl = row.querySelector('.date_stamp .date');
    if (!dEl) return null;
    var date = new Date(clean(dEl.textContent).replace(/^[^,]+,\s*/, ''));
    if (isNaN(date)) return null;
    date.setHours(12, 0, 0, 0);
    return date;
  }

  function parseZmanim(doc) {
    var out = { candles: null, ends: null };
    doc.querySelectorAll('#calendar .category_collection').forEach(function (row) {
      var date = rowDate(row);
      if (!date) return;
      var c = row.querySelector('.zmanim_template .candlelighting');
      var h = row.querySelector('.zmanim_template .havdalah');
      var t;
      if (c && !out.candles && (t = clean(c.textContent).match(/\d{1,2}:\d{2}\s*[AP]M/i))) out.candles = { date: date, time: t[0] };
      if (h && !out.ends && (t = clean(h.textContent).match(/\d{1,2}:\d{2}\s*[AP]M/i))) out.ends = { date: date, time: t[0] };
    });
    return out;
  }

  function parsePage(doc) {
    var out = [];
    doc.querySelectorAll('#calendar .category_collection').forEach(function (row) {
      var date = rowDate(row);
      if (!date) return;
      var info = row.querySelectorAll('.date_stamp .list_info > div');
      var heb = info[1] ? clean(info[1].textContent).replace(/,\s*\d{4}$/, '') : '';

      row.querySelectorAll('.category_item').forEach(function (it) {
        var rem = it.querySelector('a[href*="EID="]');
        var m = rem && rem.getAttribute('href').match(/EID=(\d+)/i);
        var nameEl = it.querySelector('.event_wrapper > .event_name');
        var descEl = it.querySelector('.event_wrapper > .event_info');
        var timeEls = it.querySelectorAll('.event_options > div');
        var whereA = it.querySelector('.event_wrapper a[href*="maps.google"]');
        var moreA = it.querySelector('.more_info a');
        var expA = it.querySelector('a[name="export"], a[href*="eventexport"]');
        var title = nameEl ? clean(nameEl.textContent) : '';
        var time = timeEls.length ? clean(timeEls[timeEls.length - 1].textContent).replace(/\s-\s/, ' to ') : '';
        var where = [];
        if (whereA) {
          where = whereA.innerHTML.split(/<br\s*\/?>/i).map(function (h) {
            var t = document.createElement('div'); t.innerHTML = h; return clean(t.textContent);
          }).filter(Boolean);
        }
        out.push({
          series: m ? m[1] : title + '|' + time,
          cat: it.getAttribute('category_id') || '',
          title: title,
          desc: descEl ? clean(descEl.textContent) : '',
          time: time,
          date: date,
          heb: heb,
          where: where,
          map: whereA ? whereA.getAttribute('href') : '',
          more: moreA ? moreA.getAttribute('href') : '',
          ics: expA ? expA.getAttribute('href') : ''
        });
      });
    });
    return out;
  }

  function lookahead(fromDate) {
    var nextLink = document.getElementById('NextRange');
    var base = new URL(nextLink ? nextLink.getAttribute('href') : location.href, location.href);
    var all = [], d = new Date(fromDate), i = 0;
    function step() {
      if (i++ >= CONFIG.lookaheadPages) return Promise.resolve({ events: all, horizon: d });
      d = new Date(d.getTime() + DAY);
      base.searchParams.set('tdate', (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear());
      return fetch(base.toString(), { credentials: 'same-origin' })
        .then(function (r) { return r.text(); })
        .then(function (html) {
          var ev = parsePage(new DOMParser().parseFromString(html, 'text/html'));
          if (!ev.length) return { events: all, horizon: d };
          all = all.concat(ev);
          d = ev[ev.length - 1].date;
          return step();
        });
    }
    return step();
  }

  function buildGroups(windowEvents, extra, horizon) {
    var map = {}, order = [];
    windowEvents.forEach(function (e) {
      if (CONFIG.hideUncategorized && !e.cat) return;
      if (!map[e.series]) { map[e.series] = { first: e, dates: {} }; order.push(e.series); }
      map[e.series].dates[e.date.getTime()] = 1;
    });
    (extra || []).forEach(function (e) { if (map[e.series]) map[e.series].dates[e.date.getTime()] = 1; });

    return order.map(function (id) {
      var g = map[id], e = g.first;
      var dates = Object.keys(g.dates).map(Number).sort(function (a, b) { return a - b; });
      var n = dates.length, label = '', until = '', kind = '', gap = 0;
      if (n > 1) {
        var gaps = [];
        for (var i = 1; i < n; i++) gaps.push(Math.round((dates[i] - dates[i - 1]) / DAY));
        gaps.sort(function (a, b) { return a - b; });
        gap = gaps[Math.floor(gaps.length / 2)];
        var last = dates[n - 1];
        var ended = horizon ? last + gap * DAY <= horizon.getTime() : /course|class/i.test(e.title);
        if (ended) {
          kind = 'course';
          label = n + ' classes';
          until = fmt(new Date(dates[0]), { month: 'short', day: 'numeric' }) + ' to ' + fmt(new Date(last), { month: 'short', day: 'numeric' });
        } else {
          kind = 'repeat';
          label = gap === 7 ? 'Weekly' : gap === 14 ? 'Every other week' : gap >= 28 ? 'Monthly' : 'Recurring';
        }
      }
      return { e: e, label: label, until: until, kind: kind, gap: gap, dates: dates, recurring: n > 1 };
    }).sort(function (a, b) { return a.e.date - b.e.date; });
  }

  // AP-style month abbreviations: Nov. 3, Dec. 1, May 5, June 2
  var MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
  var md = function (t) { var x = new Date(t); return MON[x.getMonth()] + ' ' + x.getDate(); };

  function cardHTML(g, color) {
    var e = g.e, d = e.date, day = dowName(d);
    var plural = day === 'Shabbat' ? 'Shabbat' : day + 's';
    var range;
    if (!g.recurring) range = day + ', ' + md(d);
    else if (g.kind === 'course') range = plural + ', ' + md(g.dates[0]) + ' \u2013 ' + md(g.dates[g.dates.length - 1]);
    else range = plural + ', from ' + md(g.dates[0]);
    var start = (e.time || '').split(' to ')[0];
    return '<article class="cce-card cce-job" data-cat="' + esc(e.cat) + '" style="' + catVars(color) + '">' +
      '<div class="cce-jtop">' +
      '<div class="cce-jmeta"><span>' + esc(range) + '</span>' +
      (start ? '<span>' + ICON.clock + esc(start) + '</span>' : '') + '</div>' +
      (e.catName ? '<span class="cce-tag-cat">' + esc(e.catName) + '</span>' : '') +
      '<h3 class="cce-title">' + esc(e.title) + '</h3>' +
      (g.label ? '<span class="cce-rec">' + esc(g.label) + '</span>' : '') +
      (e.desc ? '<p class="cce-desc">' + esc(e.desc) + '</p>' : '') +
      '</div>' +
      '<div class="cce-jbot">' +
      (e.ics ? '<a class="cce-cal" href="' + esc(e.ics) + '" rel="nofollow">Add to calendar<span class="cce-sr">: ' + esc(e.title) + '</span></a>' : '<span></span>') +
      (e.more ? '<a class="cce-go" href="' + esc(e.more) + '" target="_blank" rel="noopener">More Info / RSVP' + ICON.arrowShort + '<span class="cce-sr"> about ' + esc(e.title) + '</span></a>' : '') +
      '</div></article>';
  }

  function shabbatHTML(z) {
    if (!CONFIG.showShabbatTimes || (!z.candles && !z.ends)) return '';
    var s = '<div class="cce-shabbat"><span class="cce-shabbat-h">' + ICON.candle + 'Shabbat times</span>';
    if (z.candles) s += '<span>Candle lighting <b>' + esc(dowName(z.candles.date, true) + ', ' + fmt(z.candles.date, { month: 'short', day: 'numeric' })) + ' at ' + esc(z.candles.time) + '</b></span>';
    if (z.ends) s += '<span>Shabbat ends <b>' + esc(dowName(z.ends.date, true) + ', ' + fmt(z.ends.date, { month: 'short', day: 'numeric' })) + ' at ' + esc(z.ends.time) + '</b></span>';
    return s + '</div>';
  }

  function run() {
    // Only run on the calendar's Events view (e.g. /templates/events.asp)
    var eventsToggle = document.getElementById('ToggleView_Events');
    if (!eventsToggle || !eventsToggle.checked) return;
    var cal = document.getElementById('calendar');
    if (!cal || !cal.classList.contains('list') || !cal.querySelector('.category_collection')) return;
    if (document.getElementById('cce')) return;
    var cats = {}, catOrder = [];
    document.querySelectorAll('#CategoryFilterOptionsListWrapper .filter_button[category_id]').forEach(function (b) {
      var id = b.getAttribute('category_id');
      if (id && id !== '0' && !cats[id]) { cats[id] = clean(b.textContent); catOrder.push(id); }
    });
    var colorFor = function (id) { var i = catOrder.indexOf(id); return i < 0 ? NOCAT : PALETTE[i % PALETTE.length]; };

    var events = parsePage(document);
    var zmanim = parseZmanim(document);
    events.forEach(function (e) { e.catName = cats[e.cat] || ''; });

    var wrap = document.createElement('section');
    wrap.id = 'cce';
    wrap.setAttribute('aria-label', 'Upcoming events');
    cal.parentNode.insertBefore(wrap, cal);
    cal.classList.add('cce-hide');
    if (CONFIG.fullWidth) document.body.classList.add('cce-wide');
    var nativeFilter = document.querySelector('.filter-container');
    if (nativeFilter) nativeFilter.classList.add('cce-hide');

    var active = '0';

    function render(groups) {
      var counts = { '0': groups.length };
      groups.forEach(function (g) { if (g.e.cat) counts[g.e.cat] = (counts[g.e.cat] || 0) + 1; });
      if (active !== '0' && !counts[active]) active = '0';
      var pill = function (id, name) {
        var p = id === '0' ? null : colorFor(id);
        return '<button type="button" class="cce-pill" data-cat="' + esc(id) + '" aria-pressed="' + (active === id) + '"' + (p ? ' style="--pill:' + p.c + ';--pill-on:' + p.on + ';--dot:' + p.dot + ';--pill-soft:' + p.soft + '"' : '') + '>' + (p ? '<span class="cce-dot" aria-hidden="true"></span>' : '') + esc(name) + '<span class="cce-count">' + counts[id] + '<span class="cce-cw">' + (counts[id] === 1 ? ' event' : ' events') + '</span></span></button>';
      };
      var pills = pill('0', 'All events');
      catOrder.forEach(function (id) { if (counts[id]) pills += pill(id, cats[id]); });
      wrap.innerHTML = shabbatHTML(zmanim) +
        '<div class="cce-bar"><div class="cce-pills" role="group" aria-label="Filter events">' + pills + '</div></div>' +
        '<div class="cce-list">' + (groups.length ? groups.map(function (g) { return cardHTML(g, colorFor(g.e.cat)); }).join('') : '<p class="cce-empty">No upcoming events right now.</p>') + '</div>';
      apply();
    }

    function apply() {
      wrap.querySelectorAll('.cce-pill').forEach(function (p) { p.setAttribute('aria-pressed', String(p.getAttribute('data-cat') === active)); });
      wrap.querySelectorAll('.cce-card').forEach(function (c) { c.hidden = active !== '0' && c.getAttribute('data-cat') !== active; });
    }

    wrap.addEventListener('click', function (ev) {
      var p = ev.target.closest('.cce-pill');
      if (p) { active = p.getAttribute('data-cat'); apply(); }
    });

    render(buildGroups(events, null, null));

    if (events.length) {
      lookahead(events[events.length - 1].date)
        .then(function (r) { render(buildGroups(events, r.events, r.horizon)); })
        .catch(function () { /* keep the first render */ });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
