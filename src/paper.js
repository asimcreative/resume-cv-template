// Paper sizes and one-page fit maths. Pure ES module, unit tested in Node.

export const PAPER = {
  A4: { label: 'A4', width: 210, height: 297, css: 'A4' },
  Letter: { label: 'US Letter', width: 215.9, height: 279.4, css: 'letter' },
};

// Printable margins in millimetres. Kept in sync with --page-margin-* in base.css.
export const MARGIN = { top: 12, right: 14, bottom: 12, left: 14 };

export const PX_PER_MM = 96 / 25.4;

export const mmToPx = (mm) => mm * PX_PER_MM;
export const pxToMm = (px) => px / PX_PER_MM;

/** Normalise user input ("a4", "letter", "US Letter") to a PAPER key, or the fallback. */
export function normalisePaper(value, fallback = 'A4') {
  if (typeof value !== 'string') return fallback;
  const key = value.trim().toLowerCase().replace(/^us\s*/, '');
  if (key === 'a4') return 'A4';
  if (key === 'letter') return 'Letter';
  return fallback;
}

/** Height of the printable area of one page, in CSS pixels. */
export function printableHeightPx(paper) {
  const size = PAPER[normalisePaper(paper)];
  return mmToPx(size.height - MARGIN.top - MARGIN.bottom);
}

/**
 * Compare the rendered content height (CSS px, without page margins) with the page.
 * Returns how many pages it will print on and how much room is left or missing.
 */
export function fitReport(contentHeightPx, paper) {
  const key = normalisePaper(paper);
  const pageHeight = printableHeightPx(key);
  const height = Math.max(0, Number(contentHeightPx) || 0);
  const pages = Math.max(1, Math.ceil((height - 0.5) / pageHeight));
  const diffMm = pxToMm(height - pageHeight);
  return {
    paper: key,
    pages,
    fits: pages === 1,
    overflowMm: diffMm > 0 ? Math.ceil(diffMm - 1e-6) : 0,
    spareMm: diffMm < 0 ? Math.floor(-diffMm + 1e-6) : 0,
    pageHeightPx: pageHeight,
  };
}

/** The @page rule for the chosen paper. */
export function pageRule(paper) {
  const size = PAPER[normalisePaper(paper)];
  return `@page { size: ${size.css}; margin: ${MARGIN.top}mm ${MARGIN.right}mm ${MARGIN.bottom}mm ${MARGIN.left}mm; }`;
}

/** Short human message for the toolbar status line. */
export function fitMessage(report) {
  const name = PAPER[report.paper].label;
  if (report.fits && report.spareMm === 0) return `Fits on one ${name} page, with less than 1 mm to spare.`;
  if (report.fits) return `Fits on one ${name} page with about ${report.spareMm} mm to spare.`;
  return `Runs to ${report.pages} ${name} pages: about ${report.overflowMm} mm over one page. See the fit tips below.`;
}
