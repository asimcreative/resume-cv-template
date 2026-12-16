// Static checks for the demo site: links, external requests, page structure
// and repository hygiene. Reads files only, never touches the network.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');

const htmlFiles = ['index.html', ...readdirSync(join(root, 'designs'))
  .filter((name) => name.endsWith('.html'))
  .map((name) => `designs/${name}`)];
const designs = htmlFiles.filter((file) => file.startsWith('designs/'));

const attrValues = (html, attr) => [...html.matchAll(new RegExp(`\\s${attr}="([^"]*)"`, 'g'))].map((m) => m[1]);
const isExternal = (url) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

test('there is a gallery and three design pages', () => {
  assert.deepEqual(designs.sort(), ['designs/classic.html', 'designs/minimal.html', 'designs/modern.html']);
});

test('every internal href and src points at a file that exists', () => {
  const missing = [];
  for (const file of htmlFiles) {
    const html = read(file);
    const ids = new Set(attrValues(html, 'id'));
    for (const url of [...attrValues(html, 'href'), ...attrValues(html, 'src')]) {
      if (isExternal(url)) continue;
      if (url.startsWith('#')) {
        if (url.length > 1 && !ids.has(url.slice(1))) missing.push(`${file}: ${url} (no such id)`);
        continue;
      }
      const path = url.split(/[?#]/)[0];
      let target = resolve(root, dirname(file), path);
      if (path === '' || path.endsWith('/')) target = join(target, 'index.html');
      if (!target.startsWith(root.replace(/[\\/]$/, '') + sep) || !existsSync(target) || !statSync(target).isFile()) {
        missing.push(`${file}: ${url}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('the data-resume attribute on design pages points at resume.json', () => {
  for (const file of designs) {
    const [url] = attrValues(read(file), 'data-resume');
    assert.ok(url, `${file} has data-resume`);
    assert.ok(existsSync(resolve(root, dirname(file), url)), `${file}: ${url} exists`);
  }
});

test('pages load no external resources', () => {
  const problems = [];
  for (const file of htmlFiles) {
    const html = read(file);
    for (const url of attrValues(html, 'src')) {
      if (isExternal(url)) problems.push(`${file}: src="${url}"`);
    }
    for (const tag of html.match(/<link\b[^>]*>/g) || []) {
      const rel = /\srel="([^"]*)"/.exec(tag)?.[1] || '';
      const href = /\shref="([^"]*)"/.exec(tag)?.[1] || '';
      if (rel !== 'canonical' && isExternal(href)) problems.push(`${file}: <link rel="${rel}" href="${href}">`);
    }
    if (/<iframe\b|<embed\b|<object\b/i.test(html)) problems.push(`${file}: embedded frame or object`);
  }
  for (const file of readdirSync(join(root, 'src')).map((name) => `src/${name}`).concat(designs.map((f) => f.replace('.html', '.css')))) {
    const text = read(file);
    if (extname(file) === '.css' && (/url\(\s*['"]?(?:https?:)?\/\//i.test(text) || /@import/i.test(text))) {
      problems.push(`${file}: remote url() or @import`);
    }
    if (extname(file) === '.js' && (/(?:fetch|import)\s*\(\s*['"`](?:https?:)?\/\//.test(text) || /\bfrom\s+['"](?:https?:)?\/\//.test(text))) {
      problems.push(`${file}: remote fetch or import`);
    }
  }
  assert.deepEqual(problems, []);
});

test('only the credit, source and canonical/social URLs are absolute', () => {
  const allowed = [
    'https://www.asimsaleem.dev',
    'https://github.com/asimcreative/resume-cv-template',
    'https://asimcreative.github.io/resume-cv-template/',
  ];
  for (const file of htmlFiles) {
    for (const url of attrValues(read(file), 'href').filter((value) => /^https?:/.test(value))) {
      assert.ok(allowed.some((prefix) => url.startsWith(prefix)), `${file}: unexpected link ${url}`);
    }
  }
});

test('design pages share the same toolbar and help', () => {
  for (const file of designs) {
    const html = read(file);
    const name = file.slice('designs/'.length, -'.html'.length);
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1, `${file}: one current nav item`);
    assert.match(html, new RegExp(`<a href="${name}\\.html" aria-current="page">`));
    for (const hook of ['data-paper="A4"', 'data-paper="Letter"', 'data-density="compact"', 'data-theme-toggle', 'data-print', 'id="fit-status"', 'id="notice"', 'id="resume"']) {
      assert.ok(html.includes(hook), `${file} has ${hook}`);
    }
    assert.match(html, new RegExp(`class="sheet sheet--${name}"`));
    assert.ok(html.indexOf(`${name}.css`) < html.indexOf('print.css'), `${file}: print.css loads last`);
    assert.match(html, /How to save as PDF/);
    assert.match(html, /Built by <a href="https:\/\/www\.asimsaleem\.dev">Muhammad Asim Saleem<\/a>/);
  }
});

test('the gallery has SEO and social meta tags', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="canonical" href="https:\/\/asimcreative\.github\.io\/resume-cv-template\/">/);
  for (const property of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
    assert.match(html, new RegExp(`<meta property="${property}" content="[^"]+">`), property);
  }
  assert.match(html, /<meta name="description" content="[^"]{80,170}">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.ok(existsSync(join(root, 'assets/og-image.png')));
});

test('sample resume data is fictional and uses reserved example domains', () => {
  const data = JSON.parse(read('resume.json'));
  assert.match(data.basics.email, /@example\.com$/);
  assert.match(data.basics.phone, /^\+1 555 01\d\d$/, 'fictional 555-01xx number');
  const urls = JSON.stringify(data).match(/https?:\/\/[^"]+/g) || [];
  for (const url of urls) assert.match(new URL(url).hostname, /(^|\.)example\.com$/, url);
});

// Words that must never appear in this repository. Stored encoded so this file
// does not trip its own check.
const BANNED = ['Q2xhdWRl', 'QW50aHJvcGlj', 'Q2hhdEdQVA==', 'T3BlbkFJ', 'Q29kZXg=', 'Q29waWxvdA==', 'R2VtaW5p', 'Z2VuZXJhdGVk']
  .map((word) => Buffer.from(word, 'base64').toString('utf8'));
const TEXT_EXTENSIONS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.md', '.svg', '.txt', '']);

function repoFiles() {
  try {
    return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
      .split('\n').filter(Boolean);
  } catch {
    const out = [];
    const walk = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else out.push(relative(root, full).split(sep).join('/'));
      }
    };
    walk(root);
    return out;
  }
}

test('no tool or vendor names in the repository text', () => {
  const words = new RegExp(`\\b(?:${BANNED.join('|')})\\b`, 'i');
  const acronym = new RegExp(`\\b${Buffer.from('QUk=', 'base64').toString('utf8')}\\b`);
  const hits = [];
  for (const file of repoFiles()) {
    if (file.startsWith('node_modules/') || !TEXT_EXTENSIONS.has(extname(file))) continue;
    if (!existsSync(join(root, file))) continue;
    read(file).split('\n').forEach((line, index) => {
      if (words.test(line) || acronym.test(line)) hits.push(`${file}:${index + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});
