/* Chabad of Coronado — membership form loader. DO NOT EDIT: edit src/membership.js and src/membership.css.
   The site loads this file from jsDelivr's @main, which can hand out stale copies of a branch.
   This loader never changes, so a stale copy of it is still correct: it looks up the newest
   commit on GitHub and loads src/ from that exact commit, which jsDelivr can't serve stale. */
(function () {
  var REPO = 'ClickCoSupport/coronado';
  var FORM = "form[name='form_6926340']";

  /* newest commit, shared by every loader on the page, remembered for 5 minutes */
  function latestCommit(cb) {
    var w = window;
    if (w.__coronadoSha) return cb(w.__coronadoSha);
    if (w.__coronadoShaWait) return w.__coronadoShaWait.push(cb);
    try {
      var kept = JSON.parse(localStorage.getItem('coronadoSha') || 'null');
      if (kept && Date.now() - kept.t < 300000) { w.__coronadoSha = kept.sha; return cb(kept.sha); }
    } catch (e) {}
    w.__coronadoShaWait = [cb];
    var done = function (sha) {
      w.__coronadoSha = sha;
      var wait = w.__coronadoShaWait; w.__coronadoShaWait = null;
      for (var i = 0; i < wait.length; i++) wait[i](sha);
    };
    var x = new XMLHttpRequest();
    x.open('GET', 'https://api.github.com/repos/' + REPO + '/commits/main');
    x.setRequestHeader('Accept', 'application/vnd.github.sha');
    x.timeout = 3000;
    x.onload = function () {
      var sha = String(x.responseText || '').trim();
      if (x.status !== 200 || !/^[0-9a-f]{40}$/.test(sha)) return done('main');
      try { localStorage.setItem('coronadoSha', JSON.stringify({ sha: sha, t: Date.now() })); } catch (e) {}
      done(sha);
    };
    x.onerror = x.ontimeout = function () { done('main'); };
    x.send();
  }

  /* keep the form hidden until its styles arrive (never longer than 4s) */
  var hide = document.createElement('style');
  hide.textContent = FORM + '{opacity:0}';
  document.head.appendChild(hide);
  var show = function () { if (hide.parentNode) hide.parentNode.removeChild(hide); };
  setTimeout(show, 4000);

  function load() {
    if (!document.querySelector(FORM)) return show();
    /* the page's own @main stylesheet may be a stale copy: src/ replaces it */
    var stale = document.querySelectorAll('link[href*="/coronado@main/membership.css"]');
    for (var i = 0; i < stale.length; i++) stale[i].disabled = true;
    latestCommit(function (sha) {
      var base = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + sha + '/src/';
      var css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = base + 'membership.css';
      css.onload = css.onerror = show;
      document.head.appendChild(css);
      var js = document.createElement('script');
      js.src = base + 'membership.js';
      document.body.appendChild(js);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
