// Runs in <head> before the page paints, so the saved theme never flashes.
// Classic script on purpose (not a module) because modules are deferred.
// ?theme=light or ?theme=dark in the URL wins over the saved choice.
(function () {
  var theme = null;
  var match = /[?&]theme=(light|dark)\b/.exec(location.search);
  if (match) theme = match[1];
  if (!theme) {
    try { theme = localStorage.getItem('resume-theme'); } catch (error) { /* storage blocked */ }
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();

// Browsers refuse to run module scripts and fetch() on file:// pages, so app.js
// never starts there. This classic script still runs and explains what to do.
if (location.protocol === 'file:') {
  document.addEventListener('DOMContentLoaded', function () {
    var notice = document.getElementById('notice');
    var sheet = document.getElementById('resume');
    if (!notice) return;
    notice.innerHTML = '<strong>Open this page through a local server.</strong> Browsers block scripts and ' +
      '<code>resume.json</code> on <code>file://</code> pages. Run <code>npm start</code> in the project folder ' +
      'and open <code>http://127.0.0.1:8080/</code>, or use any static server.';
    notice.hidden = false;
    if (sheet) {
      sheet.removeAttribute('aria-busy');
      sheet.hidden = true;
    }
  });
}
