import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  displayUrl, escapeHtml, formatDate, formatDateRange, hasContent, orderSections,
  renderHeader, renderResume, renderSection, safeHref, sectionLabel, telHref,
} from '../src/render.js';

const sample = JSON.parse(await readFile(new URL('../resume.json', import.meta.url), 'utf8'));
const clone = () => structuredClone(sample);

test('escapeHtml escapes markup characters and tolerates empty values', () => {
  assert.equal(escapeHtml('<b>"Tom" & \'Jerry\'</b>'), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;');
  assert.equal(escapeHtml(undefined), '');
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(42), '42');
});

test('safeHref allows only http, https, mailto and tel', () => {
  assert.equal(safeHref('https://example.com'), 'https://example.com/');
  assert.equal(safeHref('mailto:me@example.com'), 'mailto:me@example.com');
  assert.equal(safeHref('tel:+15550100'), 'tel:+15550100');
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('data:text/html,hi'), null);
  assert.equal(safeHref('example.com'), null);
  assert.equal(safeHref(''), null);
});

test('displayUrl and telHref produce paper-friendly values', () => {
  assert.equal(displayUrl('https://www.example.com/'), 'example.com');
  assert.equal(displayUrl('http://code.example.com/me/'), 'code.example.com/me');
  assert.equal(telHref('+1 (555) 010-0123'), 'tel:+15550100123');
  assert.equal(telHref('n/a'), null);
});

test('formatDate handles year, month and day precision', () => {
  assert.equal(formatDate('2017'), '2017');
  assert.equal(formatDate('2022-03'), 'Mar 2022');
  assert.equal(formatDate('2023-05-09'), '9 May 2023');
  assert.equal(formatDate('2022-03', 'en-US'), 'Mar 2022');
  assert.equal(formatDate('Summer 2020'), 'Summer 2020', 'free text passes through');
  assert.equal(formatDate(''), '');
  assert.equal(formatDate(undefined), '');
});

test('formatDateRange covers ongoing, single and closed ranges', () => {
  assert.equal(formatDateRange('2022-03'), 'Mar 2022 – Present');
  assert.equal(formatDateRange('2022-03', undefined, { presentLabel: 'Now' }), 'Mar 2022 – Now');
  assert.equal(formatDateRange('2019-01', '2022-02'), 'Jan 2019 – Feb 2022');
  assert.equal(formatDateRange('2013', '2017'), '2013 – 2017');
  assert.equal(formatDateRange(undefined, '2020'), '2020');
  assert.equal(formatDateRange('2020-06', '2020-06'), 'Jun 2020');
  assert.equal(formatDateRange(), '');
});

test('orderSections follows meta.sections and skips empty or unknown sections', () => {
  assert.deepEqual(orderSections(sample), ['summary', 'work', 'projects', 'education', 'skills', 'certificates', 'languages']);
  assert.deepEqual(orderSections(sample, ['skills', 'awards', 'bogus', 'work', 'skills']), ['skills', 'work']);

  const noMeta = clone();
  delete noMeta.meta;
  assert.deepEqual(orderSections(noMeta), ['summary', 'work', 'projects', 'education', 'skills', 'certificates', 'languages']);
});

test('hasContent and sectionLabel', () => {
  assert.equal(hasContent(sample, 'summary'), true);
  assert.equal(hasContent(sample, 'awards'), false);
  assert.equal(hasContent({ basics: { summary: '   ' } }, 'summary'), false);
  assert.equal(sectionLabel(sample, 'work'), 'Experience');
  assert.equal(sectionLabel({ meta: { labels: { work: 'Work history' } } }, 'work'), 'Work history');
});

test('renderResume keeps one h1, uses h2 per section and h3 per entry', () => {
  const html = renderResume(sample);
  assert.equal(html.match(/<h1\b/g).length, 1);
  assert.equal(html.match(/<h2\b/g).length, orderSections(sample).length);
  assert.equal(html.match(/<h3\b/g).length, sample.work.length + sample.projects.length + sample.education.length);
  assert.match(html, /<time datetime="2022-03">Mar 2022<\/time> – Present/);
  assert.ok(!html.includes('<aside'), 'single column without a sidebar option');
});

test('sidebar sections render after the main column in the DOM', () => {
  const html = renderResume(sample, { sidebar: ['skills', 'languages', 'certificates'] });
  const mainAt = html.indexOf('class="resume__main"');
  const asideAt = html.indexOf('<aside');
  assert.ok(mainAt > 0 && asideAt > mainAt);
  assert.ok(html.indexOf('id="section-work"') < asideAt);
  assert.ok(html.indexOf('id="section-skills"') > asideAt);
});

test('section order in the output follows meta.sections', () => {
  const data = clone();
  data.meta.sections = ['education', 'work'];
  const html = renderResume(data);
  assert.ok(html.indexOf('section-education') < html.indexOf('section-work'));
  assert.ok(!html.includes('section-projects'));
});

test('user content cannot inject markup or unsafe links', () => {
  const data = clone();
  data.basics.name = '<img src=x onerror=alert(1)>';
  data.work[0].url = 'javascript:alert(1)';
  data.work[0].highlights = ['Shipped <script>alert(1)</script>'];
  const html = renderResume(data);
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('javascript:'));
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('a value of the wrong type is left out instead of stopping the whole resume', () => {
  const data = clone();
  data.meta.sections = undefined;
  data.basics.profiles = 'https://github.example.com/me';
  data.work[0].highlights = 'One long string';
  data.work.push(null, 'Old job');
  data.skills = [{ name: 'Tools', keywords: 'HTML, CSS' }, { name: 'Backend', keywords: ['PHP'] }];
  data.education[0].courses = { first: 'Maths' };
  data.interests = [{ name: 'Chess', keywords: 'openings' }];
  data.projects = { name: 'Not a list' };
  const html = renderResume(data);
  assert.ok(html.includes(sample.work[0].name));
  assert.ok(html.includes(sample.work[1].highlights[0]));
  assert.match(html, /<dt>Tools<\/dt><\/div>/);
  assert.match(html, /<dt>Backend<\/dt><dd>PHP<\/dd>/);
  assert.ok(!html.includes('One long string'));
  assert.ok(!html.includes('section-projects'));
  assert.equal(data.work[0].highlights, 'One long string', 'the input is not changed');
});

test('renderHeader lists contact details as text and links', () => {
  const html = renderHeader(sample);
  assert.match(html, /<a href="mailto:sana\.rahman@example\.com">sana\.rahman@example\.com<\/a>/);
  assert.match(html, /<a href="tel:\+15550100">\+1 555 0100<\/a>/);
  assert.match(html, /Lahore, Punjab, PK/);
  assert.match(html, />example\.com<\/a>/);
});

test('renderSection prints skills as readable comma lists', () => {
  const html = renderSection(sample, 'skills');
  assert.match(html, /<dt>Languages<\/dt><dd>JavaScript, TypeScript, HTML, CSS, SQL<\/dd>/);
  assert.match(html, /aria-labelledby="section-skills"/);
});

test('compact term lists keep a plain row class', () => {
  const html = renderSection(sample, 'languages');
  assert.match(html, /<dl class="terms terms--compact"><div class="terms__row"><dt>English<\/dt><dd>Professional<\/dd><\/div>/);
});

test('education without degree falls back to the institution as the title', () => {
  const html = renderSection({ education: [{ institution: 'City College', startDate: '2010', endDate: '2012' }] }, 'education');
  assert.match(html, /<span class="entry__title">City College<\/span>/);
  assert.ok(!html.includes('entry__org'));
});
