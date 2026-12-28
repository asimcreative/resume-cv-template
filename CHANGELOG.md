# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Security

- The local preview server (`npm start`, `scripts/serve.mjs`) served hidden files such as `/.git/config` and `/.git/HEAD`, also when the dot was hidden behind an encoded backslash (`/%5C.git%5Cconfig`). Any path with a segment that starts with a dot now gets 404. The server already listened on 127.0.0.1 only, so this was reachable from the same machine, not the network.

## 1.0.1 - 2026-12-21

### Fixed

- Validation: an empty string in an optional field, such as `"url": ""` or `"endDate": ""`, no longer lists a problem above the preview. Many JSON Resume exports write empty strings for fields that were left blank.
- Preview: one value of the wrong type, such as `"keywords": "HTML, CSS"` instead of a list, left the preview at "Loading resume…" under the list of problems. The wrong value is now left out and the rest of the resume is shown.
- One-page check: a resume that fills the page almost exactly now says "Fits on one A4 page, with less than 1 mm to spare." instead of "with about 0 mm to spare".

## 1.0.0 - 2026-12-16

### Added

- Three resume designs: classic single column, modern two-column with a sidebar, and minimal with a label column.
- `resume.json` data file based on the JSON Resume format, with an optional `meta` block for paper size, locale, section order and headings.
- Schema validator with path-based error messages shown above the preview.
- Renderer that outputs semantic, ATS-friendly HTML with escaped content and safe links.
- A4 and US Letter print styles with matching `@page` size and margins.
- One-page fit indicator with a "Page 1 ends" marker and a Compact text size.
- Light and dark themes for the screen. Printing is always light.
- Gallery landing page with SEO and social meta tags.
- Schema reference in `docs/schema.md`.
- `npm test`: html-validate plus unit tests for rendering, validation, fit maths, links and external requests.
