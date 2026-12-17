# Resume CV Template: free printable, ATS-friendly HTML resume templates

Resume CV Template is a free, open-source set of **printable, ATS-friendly resume and CV templates** in plain HTML and CSS for job seekers and developers, built by [Muhammad Asim Saleem](https://www.asimsaleem.dev), that fills three designs (classic, modern two-column and minimal) from one `resume.json` and saves a clean PDF with real, selectable text on A4 or US Letter.

**Live demo:** <https://asimcreative.github.io/resume-cv-template/>

[Classic](https://asimcreative.github.io/resume-cv-template/designs/classic.html) · [Modern two-column](https://asimcreative.github.io/resume-cv-template/designs/modern.html) · [Minimal](https://asimcreative.github.io/resume-cv-template/designs/minimal.html)

**Get it:** `git clone https://github.com/asimcreative/resume-cv-template.git` then `npm start`.

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg) ![No dependencies](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen.svg)
[![CI](https://github.com/asimcreative/resume-cv-template/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/resume-cv-template/actions/workflows/ci.yml)

The data follows the open JSON Resume format. Pick a layout, choose A4 or US Letter, and print or save as PDF.

![Modern two-column resume template in the browser with the paper size, compact size and print to PDF toolbar](docs/screenshot.png)

## Features

- **Three designs, one data file.** Classic (serif, single column), Modern (tinted skills sidebar) and Minimal (label column, monochrome).
- **ATS-friendly markup.** Real text, one `h1` with your name, an `h2` per section, an `h3` per job, and a single reading order. In the two-column design the main column comes first in the HTML and CSS grid moves the sidebar to the left, so parsers and screen readers still read profile and experience first.
- **A4 and US Letter.** Switch paper in the toolbar. The page preview changes size and the matching `@page` size and margins are applied when printing.
- **One-page fit check.** A status line says whether the resume fits on one page, and a dashed "Page 1 ends" line shows where the break falls. A **Compact** size option tightens type and spacing when you are a few millimetres over.
- **Prints light, always.** Dark mode is for the screen only. Paper gets dark text on white.
- **Safe rendering.** Every value from the JSON is escaped, and only `http`, `https`, `mailto` and `tel` links are rendered.
- **Validation with clear messages.** Mistakes in `resume.json` are listed above the preview with their exact path.
- **Accessible page chrome.** Skip link, labelled toolbar groups with `aria-pressed`, visible focus, reduced motion support, and a layout that works from 360 px wide up to full-width desktop screens.
- **No frameworks, no CDN, no trackers, no build step.** Fonts are system font stacks.

## Quick start

```bash
git clone https://github.com/asimcreative/resume-cv-template.git
cd resume-cv-template
npm start
```

Open <http://127.0.0.1:8080/>. `npm start` runs a tiny static server (`scripts/serve.mjs`, no dependencies). Any static server works too, for example `python -m http.server 8080` or the VS Code Live Server extension.

Opening the HTML files straight from disk (`file://`) will **not** work, because browsers block pages from reading `resume.json` that way. The page shows a short message if that happens.

## Make it yours

1. Edit `resume.json` with your details. The sample person, companies and contact details are fictional.
2. Hide sections you do not need by leaving them out of `meta.sections`, or reorder them there.
3. Open a design, choose A4 or Letter, and check the status line under the toolbar.
4. Press **Print / Save as PDF**.

The full field reference is in [docs/schema.md](docs/schema.md). A short example:

```json
{
  "meta": { "paper": "Letter", "locale": "en-US", "sections": ["summary", "work", "education", "skills"] },
  "basics": {
    "name": "Your Name",
    "label": "Product Designer",
    "email": "you@example.com",
    "url": "https://www.example.com",
    "summary": "Two or three lines about what you do and the results you get.",
    "location": { "city": "Lahore", "countryCode": "PK" },
    "profiles": [{ "network": "Portfolio", "url": "https://portfolio.example.com" }]
  },
  "work": [
    {
      "name": "Company",
      "position": "Role",
      "startDate": "2022-03",
      "highlights": ["One measurable result", "Another one"]
    }
  ],
  "education": [{ "institution": "University", "studyType": "BSc", "area": "Computer Science", "endDate": "2020" }],
  "skills": [{ "name": "Tools", "keywords": ["Figma", "HTML", "CSS"] }]
}
```

URL options for the design pages: `?paper=A4` or `?paper=Letter`, `?density=compact`, `?theme=light` or `?theme=dark`, and `?data=../my-resume.json` to load a different JSON file from the same site (relative to the design page).

## Save as PDF

1. Choose **A4** or **Letter** in the toolbar, then press **Print / Save as PDF** (or `Ctrl`+`P`, `Cmd`+`P` on Mac).
2. Set the destination to **Save as PDF** (Chrome, Edge), **PDF** (Safari) or **Save to PDF** (Firefox).
3. Keep **Margins** on **Default** and **Scale** at **100%**. Turn **Headers and footers** off.
4. Check that the paper size in the dialog matches your choice, then save.

Chrome and Edge pick up the paper size and margins from the page automatically. Firefox and Safari sometimes use the paper size from your printer settings instead, so set it there if the preview looks wrong.

### One-page fit guidance

- The status line measures your resume against the printable height of the chosen paper (page height minus 12 mm top and bottom margins).
- US Letter is about 18 mm shorter than A4. A resume that only just fits A4 may spill onto a second Letter page. The sample fits both in all three designs.
- If you are over, try **Compact** first, then trim older roles to one or two bullet points, and drop sections that do not help this application.
- Rows never split across pages: a job, a skill row or a certificate moves to the next page as a whole, and section headings stay with their content.

## Customise with CSS variables

Shared tokens live at the top of `src/base.css`:

| Variable | What it controls |
| --- | --- |
| `--resume-size`, `--resume-leading` | Body text size and line height on paper (`9.75pt` / `1.38`) |
| `--gap-section`, `--gap-entry` | Space between sections and between entries |
| `--page-margin-y`, `--page-margin-x` | Screen padding of the sheet. Keep in sync with `MARGIN` in `src/paper.js`, which sets the printed `@page` margins |
| `--paper-bg`, `--ink`, `--muted`, `--rule` | Paper colours (dark mode overrides them on screen only) |
| `--ui-*` | Colours of the toolbar and page chrome |

Each design sets its own tokens at the top of its stylesheet:

| Design | File | Variables |
| --- | --- | --- |
| Classic | `designs/classic.css` | `--accent`, `--font-body`, `--font-head` |
| Modern | `designs/modern.css` | `--accent`, `--side-bg`, `--side-width`, `--font-body` |
| Minimal | `designs/minimal.css` | `--accent`, `--label-width`, `--font-body` |

To choose which sections appear in the modern sidebar, edit `data-sidebar` on the `<body>` of `designs/modern.html`.

To add your own design, copy one of the design pages and its stylesheet, rename the `sheet--<name>` class, and add a link to the design nav in each page.

## Project structure

```
index.html              Gallery and landing page (demo home)
resume.json             Fictional sample data, edit this
designs/
  classic.html/.css     Classic single-column design
  modern.html/.css      Modern two-column design
  minimal.html/.css     Minimal design
src/
  render.js             resume.json -> semantic HTML (pure, unit tested)
  schema.js             resume.json validator (pure, unit tested)
  paper.js              Paper sizes and one-page fit maths (pure, unit tested)
  app.js                Browser glue: loads data, toolbar, fit indicator
  theme.js              Light/dark switch
  theme-init.js         Applies the saved theme before first paint
  base.css              Tokens, page chrome, paper sheet
  print.css             A4/Letter print rules
  site.css, site.js     Gallery page styles and script
assets/                 Favicon and social preview image
docs/schema.md          Field reference for resume.json
scripts/serve.mjs       Local preview server
test/                   node:test suites
```

## Tests

```bash
npm install
npm test
```

`npm test` runs [html-validate](https://html-validate.org/) on every page, then the Node test runner:

- `test/render.test.js`: escaping, safe links, date and date-range formatting, section order, heading structure, sidebar DOM order.
- `test/schema.test.js`: the bundled `resume.json` matches the documented schema, plus error messages for bad input.
- `test/paper.test.js`: printable heights, page counts and overflow in millimetres for A4 and Letter.
- `test/site.test.js`: every internal link and asset exists, no page loads external resources, meta tags are present, and the sample data only uses reserved `example.com` domains.

No test makes a network request.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (desktop and mobile). The layout uses CSS grid, container queries, `color-mix()` and custom properties. Printing to PDF is most predictable in Chrome and Edge.

## FAQ

### Are these resume templates ATS-friendly?

Yes. Each design uses real text, one `h1` with your name, an `h2` per section and a single reading order. In the two-column design the main column comes first in the HTML, so parsers and screen readers read profile and experience first.

### How do I save my resume as a PDF?

Choose A4 or Letter in the toolbar, press **Print / Save as PDF**, pick **Save as PDF** as the destination, keep margins on **Default** and scale at **100%**, and turn headers and footers off. See [Save as PDF](#save-as-pdf) for browser notes.

### Does it support A4 and US Letter paper?

Yes. Switch paper in the toolbar. The preview changes size, the matching `@page` size and margins are applied, and a status line tells you whether the resume still fits on one page.

### Why does it not work when I open the HTML file directly?

Browsers block pages opened from `file://` from reading `resume.json`. Run `npm start`, or any static server, and open the page from there.

### Can I add my own design?

Yes. Copy one of the design pages and its stylesheet, rename the `sheet--<name>` class and add a link to the design nav in each page. Colours, fonts and spacing are CSS custom properties.

### Is it free to use?

Yes. It is open source under the MIT licence. The footer credit is not printed on the resume, and you can remove it from your copy.

## Contributing

Issues and pull requests are welcome. Please keep the project dependency-free at runtime, keep the markup ATS-friendly (real text, logical heading order, single reading order), and run `npm test` before opening a pull request. New designs should fit the sample `resume.json` on one A4 and one Letter page.

## Credit

The page footers include "Built by Muhammad Asim Saleem" with a link. The credit is not printed on the resume itself. You are free to remove it from your copy.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem
