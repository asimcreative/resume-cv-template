// Light/dark switch shared by the gallery and the design pages.
// Only affects the screen: print.css always prints black on white.

const KEY = 'resume-theme';

function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked, keep the choice for this visit */ }
}

export function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  store(KEY, theme);
  for (const button of document.querySelectorAll('[data-theme-toggle]')) {
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

export function initThemeToggle() {
  setTheme(currentTheme());
  for (const button of document.querySelectorAll('[data-theme-toggle]')) {
    button.addEventListener('click', () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark'));
  }
}
