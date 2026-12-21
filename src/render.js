// Turns a resume.json object into semantic, ATS-friendly HTML.
// Pure ES module: no DOM access, so every function can be unit tested in Node.

export const DEFAULT_SECTIONS = [
  'summary', 'work', 'projects', 'education', 'skills',
  'certificates', 'awards', 'volunteer', 'languages', 'interests',
];

export const DEFAULT_LABELS = {
  summary: 'Profile',
  work: 'Experience',
  projects: 'Projects',
  education: 'Education',
  skills: 'Skills',
  certificates: 'Certifications',
  awards: 'Awards',
  volunteer: 'Volunteering',
  languages: 'Languages',
  interests: 'Interests',
};

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for use in HTML content and quoted attributes. */
export function escapeHtml(value) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Return the URL if it uses a safe scheme (http, https, mailto, tel), otherwise null. */
export function safeHref(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** "https://www.example.com/me/" -> "example.com/me" (readable on paper). */
export function displayUrl(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^[a-z]+:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
}

/** "+1 555 0100" -> "tel:+15550100" */
export function telHref(phone) {
  if (typeof phone !== 'string') return null;
  const digits = phone.replace(/[^\d+]/g, '');
  return digits.replace(/\+/g, '').length >= 3 ? `tel:${digits}` : null;
}

const formatterCache = new Map();
function formatter(locale, options) {
  const key = `${locale}|${JSON.stringify(options)}`;
  if (!formatterCache.has(key)) {
    let instance;
    try {
      instance = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    } catch {
      instance = new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
    }
    formatterCache.set(key, instance);
  }
  return formatterCache.get(key);
}

/**
 * Format an ISO-like date for display.
 * "2021" -> "2021", "2021-03" -> "Mar 2021", "2021-03-15" -> "15 Mar 2021" (en-GB).
 * Anything that is not an ISO date is returned unchanged, so free text still prints.
 */
export function formatDate(value, locale = 'en-GB') {
  if (typeof value !== 'string' || value === '') return '';
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (!match) return value;
  const [, year, month, day] = match;
  if (!month) return year;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, day ? Number(day) : 1));
  const options = day
    ? { day: 'numeric', month: 'short', year: 'numeric' }
    : { month: 'short', year: 'numeric' };
  return formatter(locale, options).format(date);
}

/**
 * Format a start/end pair. A missing end date means the role is ongoing.
 * ("2022-03", undefined) -> "Mar 2022 – Present"
 */
export function formatDateRange(start, end, { locale = 'en-GB', presentLabel = 'Present' } = {}) {
  const from = formatDate(start, locale);
  const to = formatDate(end, locale);
  if (!from && !to) return '';
  if (!from) return to;
  if (!to) return `${from} – ${presentLabel}`;
  if (from === to) return from;
  return `${from} – ${to}`;
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const LIST_FIELDS = ['highlights', 'keywords', 'courses'];

/**
 * A copy of the data without entries and lists of the wrong type, such as
 * "keywords": "HTML, CSS". The validator reports them; leaving them out here
 * keeps one mistake from stopping the rest of the resume from rendering.
 */
export function dropMalformed(data) {
  const objects = (value) => (Array.isArray(value) ? value.filter(isObject) : []);
  const clean = { ...data, basics: isObject(data.basics) ? { ...data.basics } : {} };
  if ('profiles' in clean.basics) clean.basics.profiles = objects(clean.basics.profiles);
  for (const key of DEFAULT_SECTIONS) {
    if (key === 'summary' || !(key in clean)) continue;
    clean[key] = objects(clean[key]).map((item) => {
      const copy = { ...item };
      for (const field of LIST_FIELDS) if (field in copy && !Array.isArray(copy[field])) delete copy[field];
      return copy;
    });
  }
  return clean;
}

/** True when a section has something worth printing. */
export function hasContent(data, key) {
  if (!data || typeof data !== 'object') return false;
  if (key === 'summary') return typeof data.basics?.summary === 'string' && data.basics.summary.trim() !== '';
  return Array.isArray(data[key]) && data[key].length > 0;
}

/**
 * Decide which sections to print and in what order.
 * Uses meta.sections when given (sections left out are hidden), otherwise DEFAULT_SECTIONS.
 * Unknown names and empty sections are skipped; duplicates are printed once.
 */
export function orderSections(data, order = data?.meta?.sections) {
  const wanted = Array.isArray(order) ? order : DEFAULT_SECTIONS;
  const seen = new Set();
  return wanted.filter((key) => {
    if (!DEFAULT_SECTIONS.includes(key) || seen.has(key)) return false;
    seen.add(key);
    return hasContent(data, key);
  });
}

/** Section heading, honouring meta.labels overrides. */
export function sectionLabel(data, key) {
  const custom = data?.meta?.labels?.[key];
  return typeof custom === 'string' && custom.trim() !== '' ? custom : DEFAULT_LABELS[key];
}

// ---------------------------------------------------------------------------
// HTML builders. Every value from resume.json passes through escapeHtml or
// safeHref, so the JSON can never inject markup or javascript: links.
// ---------------------------------------------------------------------------

const e = escapeHtml;
const join = (parts, separator = '') => parts.filter(Boolean).join(separator);

function link(href, text, className = '') {
  const safe = safeHref(href);
  const cls = className ? ` class="${className}"` : '';
  return safe ? `<a${cls} href="${e(safe)}">${e(text)}</a>` : `<span${cls}>${e(text)}</span>`;
}

function time(value, locale) {
  const text = formatDate(value, locale);
  if (!text) return '';
  return /^\d{4}(-\d{2}){0,2}$/.test(value) ? `<time datetime="${e(value)}">${e(text)}</time>` : e(text);
}

function dateRangeHtml(start, end, options) {
  const { locale, presentLabel } = options;
  const from = time(start, locale);
  const to = time(end, locale);
  if (!from && !to) return '';
  if (!from) return to;
  if (!to) return `${from} – ${e(presentLabel)}`;
  if (formatDate(start, locale) === formatDate(end, locale)) return from;
  return `${from} – ${to}`;
}

function list(items, className = 'entry__list') {
  const clean = (items || []).filter((item) => typeof item === 'string' && item.trim() !== '');
  return clean.length ? `<ul class="${className}">${clean.map((item) => `<li>${e(item)}</li>`).join('')}</ul>` : '';
}

/** One dated entry (job, project, school, award, volunteer role). */
function entry({ title, org, orgUrl, dates, place, summary, highlights, extra = '' }) {
  const heading = join([
    `<span class="entry__title">${e(title)}</span>`,
    org ? `<span class="entry__sep">, </span>${link(orgUrl, org, 'entry__org')}` : '',
  ]);
  const meta = join([
    dates ? `<span class="entry__date">${dates}</span>` : '',
    place ? `<span class="entry__place">${e(place)}</span>` : '',
  ], '<span class="entry__dot"> · </span>');
  return `<article class="entry"><div class="entry__head"><h3 class="entry__heading">${heading}</h3>${
    meta ? `<p class="entry__meta">${meta}</p>` : ''}</div>${
    summary ? `<p class="entry__summary">${e(summary)}</p>` : ''}${list(highlights)}${extra}</article>`;
}

function keywordLine(label, keywords) {
  const clean = (keywords || []).filter(Boolean);
  return clean.length ? `<p class="entry__keywords"><span class="entry__label">${e(label)}:</span> ${e(clean.join(', '))}</p>` : '';
}

function termList(items, nameKey, valueFn, className) {
  const base = className.split(' ')[0];
  return `<dl class="${className}">${items.map((item) => {
    const value = valueFn(item);
    return `<div class="${base}__row"><dt>${e(item[nameKey])}</dt>${value ? `<dd>${e(value)}</dd>` : ''}</div>`;
  }).join('')}</dl>`;
}

export const SECTION_RENDERERS = {
  summary: (data) => `<p class="summary">${e(data.basics.summary)}</p>`,

  work: (data, options) => data.work.map((job) => entry({
    title: job.position,
    org: job.name,
    orgUrl: job.url,
    dates: dateRangeHtml(job.startDate, job.endDate, options),
    place: job.location,
    summary: job.summary,
    highlights: job.highlights,
  })).join(''),

  projects: (data, options) => data.projects.map((project) => entry({
    title: project.name,
    dates: dateRangeHtml(project.startDate, project.endDate, options),
    place: project.url ? displayUrl(project.url) : '',
    summary: project.description,
    highlights: project.highlights,
    extra: keywordLine('Tech', project.keywords),
  })).join(''),

  education: (data, options) => data.education.map((school) => entry({
    title: join([school.studyType, school.area], ' ') || school.institution,
    org: school.studyType || school.area ? school.institution : '',
    orgUrl: school.url,
    dates: dateRangeHtml(school.startDate, school.endDate, options),
    place: school.location,
    summary: school.score ? `Grade: ${school.score}` : '',
    extra: keywordLine('Courses', school.courses),
  })).join(''),

  skills: (data) => termList(data.skills, 'name',
    (skill) => join([skill.level, (skill.keywords || []).join(', ')], ': '), 'terms'),

  certificates: (data, options) => `<ul class="items">${data.certificates.map((cert) => `<li>${join([
    link(cert.url, cert.name, 'items__name'),
    cert.issuer ? e(cert.issuer) : '',
    time(cert.date, options.locale),
  ], ', ')}</li>`).join('')}</ul>`,

  awards: (data, options) => data.awards.map((award) => entry({
    title: award.title,
    org: award.awarder,
    dates: time(award.date, options.locale),
    summary: award.summary,
  })).join(''),

  volunteer: (data, options) => data.volunteer.map((role) => entry({
    title: role.position || role.organization,
    org: role.position ? role.organization : '',
    orgUrl: role.url,
    dates: dateRangeHtml(role.startDate, role.endDate, options),
    summary: role.summary,
    highlights: role.highlights,
  })).join(''),

  languages: (data) => termList(data.languages, 'language', (lang) => lang.fluency, 'terms terms--compact'),

  interests: (data) => termList(data.interests, 'name', (item) => (item.keywords || []).join(', '), 'terms'),
};

/** One <section> with a heading id that is unique within the page. */
export function renderSection(data, key, options = {}) {
  const opts = { locale: 'en-GB', presentLabel: 'Present', ...options };
  const id = `section-${key}`;
  return `<section class="section section--${key}" aria-labelledby="${id}"><h2 class="section__title" id="${id}">${
    e(sectionLabel(data, key))}</h2><div class="section__body">${SECTION_RENDERERS[key](data, opts)}</div></section>`;
}

/** Name, headline and contact details. */
export function renderHeader(data) {
  const basics = data.basics || {};
  const loc = basics.location || {};
  const place = join([loc.city, loc.region, loc.countryCode], ', ');
  const contacts = [
    basics.email ? link(`mailto:${basics.email}`, basics.email) : '',
    basics.phone ? link(telHref(basics.phone), basics.phone) : '',
    place ? e(place) : '',
    basics.url ? link(basics.url, displayUrl(basics.url)) : '',
    ...(basics.profiles || []).map((profile) => {
      const text = profile.url ? displayUrl(profile.url) : join([profile.network, profile.username], ': ');
      return profile.url ? link(profile.url, text) : e(text);
    }),
  ].filter(Boolean);
  return `<header class="resume__header"><h1 class="resume__name">${e(basics.name)}</h1>${
    basics.label ? `<p class="resume__label">${e(basics.label)}</p>` : ''}${
    contacts.length ? `<ul class="resume__contact" aria-label="Contact details">${contacts.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''
  }</header>`;
}

/**
 * Render the whole resume.
 * options.sidebar: section keys to place in a secondary <aside> column (modern design).
 * The main column always comes first in the DOM, so screen readers and ATS parsers
 * read the resume top to bottom even when CSS places the sidebar on the left.
 */
export function renderResume(source, options = {}) {
  const data = dropMalformed(source);
  const meta = data.meta || {};
  const opts = {
    locale: meta.locale || 'en-GB',
    presentLabel: meta.presentLabel || 'Present',
    sidebar: [],
    ...options,
  };
  const sections = orderSections(data);
  const side = sections.filter((key) => opts.sidebar.includes(key));
  const main = sections.filter((key) => !opts.sidebar.includes(key));
  const render = (keys) => keys.map((key) => renderSection(data, key, opts)).join('');

  if (!side.length) return `${renderHeader(data)}<div class="resume__body">${render(main)}</div>`;
  return `${renderHeader(data)}<div class="resume__body resume__body--split"><div class="resume__main">${
    render(main)}</div><aside class="resume__side" aria-label="Skills and details">${render(side)}</aside></div>`;
}
