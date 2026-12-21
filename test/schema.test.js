import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isHttpUrl, isIsoDate, validateResume } from '../src/schema.js';

const sample = JSON.parse(await readFile(new URL('../resume.json', import.meta.url), 'utf8'));
const clone = () => structuredClone(sample);

test('the bundled resume.json matches the documented schema', () => {
  const result = validateResume(sample);
  assert.deepEqual(result.errors, []);
  assert.equal(result.valid, true);
});

test('isIsoDate accepts year, year-month and full dates only', () => {
  for (const ok of ['2024', '2024-03', '2024-02-29', '1999-12-31']) assert.equal(isIsoDate(ok), true, ok);
  for (const bad of ['24', '2024-13', '2023-02-29', '2024/03', 'March 2024', '', 2024, null]) {
    assert.equal(isIsoDate(bad), false, String(bad));
  }
});

test('isHttpUrl only accepts absolute http and https URLs', () => {
  assert.equal(isHttpUrl('https://www.example.com'), true);
  assert.equal(isHttpUrl('http://example.com/path?q=1'), true);
  assert.equal(isHttpUrl('javascript:alert(1)'), false);
  assert.equal(isHttpUrl('www.example.com'), false);
  assert.equal(isHttpUrl(undefined), false);
});

test('a minimal resume with only basics.name is valid', () => {
  assert.equal(validateResume({ basics: { name: 'Test Person' } }).valid, true);
});

test('empty strings in optional fields count as not filled in', () => {
  const data = {
    basics: { name: 'A', label: '', email: '', url: '', profiles: [{ network: 'GitHub', username: 'a', url: '' }] },
    work: [{ name: 'X', position: 'Y', url: '', startDate: '2022-03', endDate: '', summary: '' }],
    certificates: [{ name: 'C', date: '', url: '' }],
  };
  assert.deepEqual(validateResume(data).errors, []);
  // Required fields and wrong types are still reported.
  assert.deepEqual(validateResume({ basics: { name: '' } }).errors, ['basics.name: is required']);
  assert.equal(validateResume({ basics: { name: 'A' }, projects: [{ name: 'P', keywords: 'a, b' }] }).valid, false);
});

test('non-objects and a missing name are rejected', () => {
  assert.deepEqual(validateResume([]).errors, ['resume: expected a JSON object']);
  assert.deepEqual(validateResume({}).errors, ['basics: is required and must be an object']);
  assert.deepEqual(validateResume({ basics: { name: '  ' } }).errors, ['basics.name: is required']);
});

test('errors point at the exact field', () => {
  const data = clone();
  data.work[1].startDate = 'Jan 2019';
  data.basics.email = 'not-an-email';
  data.skills[0].keywords = 'JavaScript';
  data.basics.profiles[0].url = 'github.com/someone';
  assert.deepEqual(validateResume(data).errors, [
    'basics.email: expected an email address',
    'basics.profiles[0].url: expected an absolute http(s) URL',
    'work[1].startDate: expected a date like "2024", "2024-03" or "2024-03-15"',
    'skills[0].keywords: expected an array of strings',
  ]);
});

test('required section fields are enforced', () => {
  const data = clone();
  delete data.work[0].position;
  data.education.push({ area: 'Design' });
  data.languages.push('French');
  const { errors } = validateResume(data);
  assert.ok(errors.includes('work[0].position: is required'));
  assert.ok(errors.includes('education[1].institution: is required'));
  assert.ok(errors.includes('languages[3]: expected an object'));
});

test('endDate before startDate is rejected, partial dates compare sensibly', () => {
  const data = clone();
  data.work[1].endDate = '2018-12';
  assert.ok(validateResume(data).errors.includes('work[1].endDate: is before startDate'));

  const sameYear = { basics: { name: 'A' }, work: [{ name: 'X', position: 'Y', startDate: '2022-03', endDate: '2022' }] };
  assert.equal(validateResume(sameYear).valid, true);
});

test('meta options are checked', () => {
  const data = clone();
  data.meta.paper = 'A5';
  data.meta.sections = ['work', 'hobbies', 'work'];
  data.meta.labels = { work: 'Work history', hobbies: 'Hobbies', skills: 42 };
  assert.deepEqual(validateResume(data).errors, [
    'meta.paper: expected one of A4, Letter',
    'meta.labels.hobbies: unknown section "hobbies"',
    'meta.labels.skills: expected a string',
    'meta.sections[1]: unknown section "hobbies"',
    'meta.sections[2]: "work" is listed twice',
  ]);
});
