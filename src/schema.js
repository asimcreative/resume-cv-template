// Validation for resume.json. Pure ES module, no DOM, no dependencies.
// The schema is a small, practical subset of the JSON Resume format
// (https://jsonresume.org/schema) plus a "meta" block for layout options.
// Full reference: docs/schema.md

export const SECTION_KEYS = [
  'summary',
  'work',
  'projects',
  'education',
  'skills',
  'certificates',
  'awards',
  'volunteer',
  'languages',
  'interests',
];

export const PAPER_SIZES = ['A4', 'Letter'];

// Field types: 'string', 'date', 'url', 'strings' (array of strings).
// Fields listed in "required" must be present and non-empty.
export const SECTION_FIELDS = {
  work: {
    required: ['name', 'position'],
    fields: {
      name: 'string', position: 'string', location: 'string', url: 'url',
      startDate: 'date', endDate: 'date', summary: 'string', highlights: 'strings',
    },
  },
  projects: {
    required: ['name'],
    fields: {
      name: 'string', description: 'string', url: 'url', startDate: 'date',
      endDate: 'date', highlights: 'strings', keywords: 'strings',
    },
  },
  education: {
    required: ['institution'],
    fields: {
      institution: 'string', area: 'string', studyType: 'string', location: 'string',
      url: 'url', startDate: 'date', endDate: 'date', score: 'string', courses: 'strings',
    },
  },
  skills: {
    required: ['name'],
    fields: { name: 'string', level: 'string', keywords: 'strings' },
  },
  certificates: {
    required: ['name'],
    fields: { name: 'string', issuer: 'string', date: 'date', url: 'url' },
  },
  awards: {
    required: ['title'],
    fields: { title: 'string', awarder: 'string', date: 'date', summary: 'string' },
  },
  volunteer: {
    required: ['organization'],
    fields: {
      organization: 'string', position: 'string', url: 'url', startDate: 'date',
      endDate: 'date', summary: 'string', highlights: 'strings',
    },
  },
  languages: {
    required: ['language'],
    fields: { language: 'string', fluency: 'string' },
  },
  interests: {
    required: ['name'],
    fields: { name: 'string', keywords: 'strings' },
  },
};

const BASICS_FIELDS = {
  name: 'string', label: 'string', email: 'string', phone: 'string',
  url: 'url', summary: 'string',
};
const LOCATION_FIELDS = {
  address: 'string', postalCode: 'string', city: 'string', region: 'string', countryCode: 'string',
};
const PROFILE_FIELDS = { network: 'string', username: 'string', url: 'url' };

const DATE_RE = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** True for "YYYY", "YYYY-MM" or "YYYY-MM-DD" (a real calendar date). */
export function isIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = DATE_RE.exec(value);
  if (!match) return false;
  if (!match[3]) return true;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** True for absolute http(s) URLs. */
export function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Comparable key for partial dates: "2022" starts on 2022-01-01 and ends on 2022-12-31.
function dateKey(value, edge) {
  if (value.length === 10) return value;
  if (value.length === 7) return `${value}-${edge === 'start' ? '01' : '31'}`;
  return `${value}-${edge === 'start' ? '01-01' : '12-31'}`;
}

function checkField(errors, path, type, value) {
  // Many JSON Resume exports write "" for a field that was left empty.
  if (value === undefined || value === null || value === '') return;
  switch (type) {
    case 'string':
      if (typeof value !== 'string') errors.push(`${path}: expected a string`);
      break;
    case 'date':
      if (!isIsoDate(value)) errors.push(`${path}: expected a date like "2024", "2024-03" or "2024-03-15"`);
      break;
    case 'url':
      if (!isHttpUrl(value)) errors.push(`${path}: expected an absolute http(s) URL`);
      break;
    case 'strings':
      if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
        errors.push(`${path}: expected an array of strings`);
      }
      break;
    default:
      throw new Error(`Unknown field type "${type}"`);
  }
}

function checkObject(errors, path, value, fields, required = []) {
  for (const key of required) {
    const item = value[key];
    if (typeof item !== 'string' || item.trim() === '') errors.push(`${path}.${key}: is required`);
  }
  for (const [key, type] of Object.entries(fields)) {
    if (required.includes(key) && typeof value[key] !== 'string') continue;
    checkField(errors, `${path}.${key}`, type, value[key]);
  }
}

function checkMeta(errors, meta) {
  if (meta === undefined) return;
  if (!isObject(meta)) {
    errors.push('meta: expected an object');
    return;
  }
  for (const key of ['lang', 'locale', 'presentLabel']) checkField(errors, `meta.${key}`, 'string', meta[key]);
  if (meta.paper !== undefined && !PAPER_SIZES.includes(meta.paper)) {
    errors.push(`meta.paper: expected one of ${PAPER_SIZES.join(', ')}`);
  }
  if (meta.labels !== undefined) {
    if (!isObject(meta.labels)) {
      errors.push('meta.labels: expected an object of section name to heading text');
    } else {
      for (const [name, label] of Object.entries(meta.labels)) {
        if (!SECTION_KEYS.includes(name)) errors.push(`meta.labels.${name}: unknown section "${name}"`);
        else checkField(errors, `meta.labels.${name}`, 'string', label);
      }
    }
  }
  if (meta.sections !== undefined) {
    if (!Array.isArray(meta.sections)) {
      errors.push('meta.sections: expected an array of section names');
      return;
    }
    const seen = new Set();
    meta.sections.forEach((name, index) => {
      if (!SECTION_KEYS.includes(name)) errors.push(`meta.sections[${index}]: unknown section "${name}"`);
      if (seen.has(name)) errors.push(`meta.sections[${index}]: "${name}" is listed twice`);
      seen.add(name);
    });
  }
}

function checkBasics(errors, basics) {
  if (!isObject(basics)) {
    errors.push('basics: is required and must be an object');
    return;
  }
  checkObject(errors, 'basics', basics, BASICS_FIELDS, ['name']);
  if (typeof basics.email === 'string' && basics.email !== '' && !EMAIL_RE.test(basics.email)) {
    errors.push('basics.email: expected an email address');
  }
  if (basics.location !== undefined) {
    if (isObject(basics.location)) checkObject(errors, 'basics.location', basics.location, LOCATION_FIELDS);
    else errors.push('basics.location: expected an object');
  }
  if (basics.profiles !== undefined) {
    if (!Array.isArray(basics.profiles)) {
      errors.push('basics.profiles: expected an array');
    } else {
      basics.profiles.forEach((profile, index) => {
        const path = `basics.profiles[${index}]`;
        if (isObject(profile)) checkObject(errors, path, profile, PROFILE_FIELDS, ['network']);
        else errors.push(`${path}: expected an object`);
      });
    }
  }
}

function checkSection(errors, key, list) {
  if (list === undefined) return;
  if (!Array.isArray(list)) {
    errors.push(`${key}: expected an array`);
    return;
  }
  const { fields, required } = SECTION_FIELDS[key];
  list.forEach((entry, index) => {
    const path = `${key}[${index}]`;
    if (!isObject(entry)) {
      errors.push(`${path}: expected an object`);
      return;
    }
    checkObject(errors, path, entry, fields, required);
    if (isIsoDate(entry.startDate) && isIsoDate(entry.endDate)
      && dateKey(entry.endDate, 'end') < dateKey(entry.startDate, 'start')) {
      errors.push(`${path}.endDate: is before startDate`);
    }
  });
}

/**
 * Validate a parsed resume object.
 * @returns {{ valid: boolean, errors: string[] }} errors use JSON-ish paths, e.g. "work[0].startDate: ..."
 */
export function validateResume(data) {
  const errors = [];
  if (!isObject(data)) return { valid: false, errors: ['resume: expected a JSON object'] };
  checkMeta(errors, data.meta);
  checkBasics(errors, data.basics);
  for (const key of Object.keys(SECTION_FIELDS)) checkSection(errors, key, data[key]);
  return { valid: errors.length === 0, errors };
}
