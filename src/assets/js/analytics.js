// Google Analytics, on unless a visitor opts out. UK law allows this for simple website statistics, as long
// as people are told, can easily say no, and Google uses the data only for us. So keep data sharing,
// Google signals and advertising switched off in the Google Analytics account. The measurement ID comes from src/_data/site.json.
(function () {
  var script = document.currentScript, id = script && script.dataset.id;
  var box = document.getElementById('cookie-choice');
  if (!id || !box) return;
  var KEY = 'metro-analytics';
  var read = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  var save = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
  var opener = null, loaded = false;

  function start() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 395 * 24 * 60 * 60 });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  // Google puts its cookies on the widest domain it can, so clear every level.
  function clearCookies() {
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      document.cookie = name + '=; Max-Age=0; path=/';
      for (var i = 0; i < parts.length; i++) document.cookie = name + '=; Max-Age=0; path=/; domain=' + parts.slice(i).join('.');
    });
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-choice]');
    if (!b) return;
    var yes = b.dataset.choice === 'yes';
    save(yes ? 'yes' : 'no');
    box.hidden = true;
    if (opener) opener.focus();
    if (yes) { window['ga-disable-' + id] = false; start(); }
    else { window['ga-disable-' + id] = true; clearCookies(); }
  });

  document.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () { opener = b; box.hidden = false; box.querySelector('[data-choice]').focus(); });
  });

  var choice = read();
  if (choice !== 'yes' && choice !== 'no') box.hidden = false; // the notice stays until it's answered
  if (choice !== 'no') start();
})();
