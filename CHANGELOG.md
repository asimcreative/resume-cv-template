# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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
