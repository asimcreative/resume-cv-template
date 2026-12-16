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
