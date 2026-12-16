// Browser entry for the design pages: loads resume.json, renders it into the
// sheet and wires up the toolbar (paper size, density, theme, print).
//
// Page setup (see designs/*.html):
//   <body data-resume="../resume.json" data-sidebar="skills,languages">
//   <article id="resume" class="sheet">...</article>

import { renderResume } from './render.js';
import { validateResume } from './schema.js';
import { fitMessage, fitReport, mmToPx, normalisePaper, pageRule } from './paper.js';
import { initThemeToggle } from './theme.js';

const root = document.documentElement;
const body = document.body;
const sheet = document.getElementById('resume');
const notice = document.getElementById('notice');
const statusLine = document.getElementById('fit-status');
const params = new URLSearchParams(location.search);

let paper = 'A4';

function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked */ }
}

function showNotice(html, kind = 'error') {
  notice.className = `notice notice--${kind}`;
  notice.innerHTML = html;
  notice.hidden = false;
}

function pressed(groupName, value) {
  for (const button of document.querySelectorAll(`[data-${groupName}]`)) {
    button.setAttribute('aria-pressed', String(button.dataset[groupName] === value));
  }
}

// ---------------------------------------------------------------- paper size

function setPaper(value, { save = true } = {}) {
  paper = normalisePaper(value);
  root.dataset.paper = paper.toLowerCase();
  let style = document.getElementById('page-rule');
  if (!style) {
    style = document.createElement('style');
    style.id = 'page-rule';
    document.head.append(style);
  }
  style.textContent = pageRule(paper);
  pressed('paper', paper);
  if (save) store('resume-paper', paper);
  measure();
}

// ------------------------------------------------------------------- density

function setDensity(value, { save = true } = {}) {
  const density = value === 'compact' ? 'compact' : 'normal';
  root.dataset.density = density;
  pressed('density', density);
  if (save) store('resume-density', density);
  measure();
}

// ----------------------------------------------------------- one-page check

function clearMarkers() {
  for (const marker of sheet.querySelectorAll('.page-break')) marker.remove();
}

// Measure on a hidden copy that always has the real paper width, so the
// result is right even when the visible sheet reflows on a small screen.
let probe = null;
function measureHeight(content) {
  if (!probe) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.setAttribute('inert', '');
    document.body.append(probe);
  }
  probe.className = `${sheet.className} sheet--measure`;
  probe.innerHTML = content.outerHTML;
  for (const element of probe.querySelectorAll('[id]')) element.removeAttribute('id');
  for (const element of probe.querySelectorAll('[aria-labelledby]')) element.removeAttribute('aria-labelledby');
  return probe.firstElementChild.getBoundingClientRect().height;
}

function measure() {
  if (!sheet.dataset.ready) return;
  clearMarkers();
  const content = sheet.querySelector('.resume');
  if (!content) return;
  const report = fitReport(measureHeight(content), paper);
  const top = parseFloat(getComputedStyle(sheet).paddingTop) || mmToPx(12);

  for (let page = 1; page < report.pages; page += 1) {
    const marker = document.createElement('div');
    marker.className = 'page-break';
    marker.setAttribute('aria-hidden', 'true');
    marker.style.top = `${top + report.pageHeightPx * page}px`;
    marker.dataset.label = `Page ${page} ends`;
    sheet.append(marker);
  }

  sheet.classList.toggle('sheet--overflow', !report.fits);
  if (statusLine) {
    statusLine.textContent = fitMessage(report);
    statusLine.classList.toggle('fit-status--over', !report.fits);
  }
}

// -------------------------------------------------------------------- render

// ?data= accepts only a relative path to a .json file on the same site.
async function load() {
  const url = params.get('data') && /^(?!\/)[\w.-]+(?:\/[\w.-]+)*\.json$/.test(params.get('data'))
    ? params.get('data')
    : body.dataset.resume || '../resume.json';

  let data;
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
  } catch (error) {
    sheet.innerHTML = '';
    if (location.protocol === 'file:') {
      showNotice('<strong>Open this page through a local server.</strong> Browsers block reading <code>resume.json</code> from <code>file://</code> pages. Run <code>npm start</code> in the project folder and open <code>http://127.0.0.1:8080/</code>, or use any static server.');
    } else {
      showNotice(`<strong>Could not load the resume data.</strong> Check that <code>${url.replace(/[<>&"]/g, '')}</code> exists and is valid JSON. (${String(error.message).replace(/[<>&"]/g, '')})`);
    }
    return;
  }

  const { valid, errors } = validateResume(data);
  if (!valid) {
    const items = errors.map((message) => `<li><code>${message.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c])}</code></li>`).join('');
    showNotice(`<strong>resume.json has ${errors.length} problem${errors.length === 1 ? '' : 's'}.</strong> The preview may be incomplete.<ul>${items}</ul>`, 'warning');
    if (!data || typeof data !== 'object' || !data.basics || !data.basics.name) {
      sheet.innerHTML = '';
      return;
    }
  }

  const sidebar = (body.dataset.sidebar || '').split(',').map((key) => key.trim()).filter(Boolean);
  sheet.innerHTML = `<div class="resume">${renderResume(data, { sidebar })}</div>`;
  sheet.removeAttribute('aria-busy');
  sheet.dataset.ready = 'true';

  const meta = data.meta || {};
  if (meta.lang) {
    root.lang = meta.lang;
  }
  const label = data.basics.label ? ` – ${data.basics.label}` : '';
  document.title = `${data.basics.name}${label} | ${body.dataset.designName || 'Resume'}`;

  const paperChoice = params.get('paper') || stored('resume-paper') || meta.paper || 'A4';
  setPaper(paperChoice, { save: Boolean(params.get('paper')) });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
}

// --------------------------------------------------------------------- setup

function init() {
  initThemeToggle();

  for (const button of document.querySelectorAll('[data-paper]')) {
    button.addEventListener('click', () => setPaper(button.dataset.paper));
  }
  for (const button of document.querySelectorAll('[data-density]')) {
    button.addEventListener('click', () => setDensity(button.dataset.density));
  }
  for (const button of document.querySelectorAll('[data-print]')) {
    button.addEventListener('click', () => window.print());
  }

  setDensity(params.get('density') || stored('resume-density') || 'normal', { save: false });
  pressed('paper', paper);

  let frame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  });
  window.addEventListener('beforeprint', clearMarkers);
  window.addEventListener('afterprint', measure);

  load();
}

init();
