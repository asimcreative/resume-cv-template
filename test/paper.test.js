import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitMessage, fitReport, MARGIN, mmToPx, normalisePaper, pageRule, PAPER, printableHeightPx } from '../src/paper.js';

test('normalisePaper accepts common spellings', () => {
  assert.equal(normalisePaper('a4'), 'A4');
  assert.equal(normalisePaper('Letter'), 'Letter');
  assert.equal(normalisePaper('US Letter'), 'Letter');
  assert.equal(normalisePaper('legal'), 'A4');
  assert.equal(normalisePaper(undefined, 'Letter'), 'Letter');
});

test('printable height subtracts the top and bottom margins', () => {
  assert.equal(Math.round(printableHeightPx('A4')), Math.round(mmToPx(297 - MARGIN.top - MARGIN.bottom)));
  assert.ok(printableHeightPx('Letter') < printableHeightPx('A4'), 'Letter is shorter than A4');
});

test('fitReport says when content fits on one page', () => {
  const report = fitReport(mmToPx(250), 'A4');
  assert.equal(report.fits, true);
  assert.equal(report.pages, 1);
  assert.equal(report.overflowMm, 0);
  assert.equal(report.spareMm, 23);
});

test('fitReport counts pages and the overflow in millimetres', () => {
  const report = fitReport(mmToPx(300), 'A4');
  assert.equal(report.fits, false);
  assert.equal(report.pages, 2);
  assert.equal(report.overflowMm, 27);
  assert.equal(fitReport(mmToPx(273 * 2 + 1), 'A4').pages, 3);
});

test('the same content can fit A4 but not Letter', () => {
  const height = mmToPx(260);
  assert.equal(fitReport(height, 'A4').fits, true);
  assert.equal(fitReport(height, 'Letter').fits, false);
});

test('an exact fit and empty content count as one page', () => {
  assert.equal(fitReport(printableHeightPx('A4'), 'A4').pages, 1);
  assert.equal(fitReport(0, 'A4').pages, 1);
  assert.equal(fitReport(Number.NaN, 'Letter').pages, 1);
});

test('pageRule and fitMessage', () => {
  assert.equal(pageRule('Letter'), '@page { size: letter; margin: 12mm 14mm 12mm 14mm; }');
  assert.equal(pageRule('A4'), '@page { size: A4; margin: 12mm 14mm 12mm 14mm; }');
  assert.equal(fitMessage(fitReport(mmToPx(250), 'A4')), 'Fits on one A4 page with about 23 mm to spare.');
  assert.equal(fitMessage(fitReport(printableHeightPx('A4'), 'A4')), 'Fits on one A4 page, with less than 1 mm to spare.');
  assert.equal(fitMessage(fitReport(printableHeightPx('A4') - mmToPx(0.6), 'A4')), 'Fits on one A4 page, with less than 1 mm to spare.');
  assert.match(fitMessage(fitReport(mmToPx(300), 'Letter')), /^Runs to 2 US Letter pages: about \d+ mm over one page/);
  assert.equal(PAPER.Letter.width, 215.9);
});
