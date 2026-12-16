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
