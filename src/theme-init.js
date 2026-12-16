// Runs in <head> before the page paints, so the saved theme never flashes.
// Classic script on purpose (not a module) because modules are deferred.
(function () {
  var theme = null;
  try { theme = localStorage.getItem('resume-theme'); } catch (error) { /* storage blocked */ }
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
