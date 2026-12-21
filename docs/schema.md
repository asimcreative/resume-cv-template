# resume.json reference

`resume.json` follows a practical subset of the open [JSON Resume](https://jsonresume.org/schema) format, so you can reuse an existing JSON Resume file with few or no changes. Unknown keys are ignored, so extra JSON Resume fields (such as `basics.image` or `references`) do no harm. They are simply not printed.

The validator in `src/schema.js` checks the file every time a design page loads. Problems are listed above the preview with the exact path, for example `work[1].startDate: expected a date like "2024", "2024-03" or "2024-03-15"`. The same check runs in `npm test`.

## Conventions

| Type | Format | Example |
| --- | --- | --- |
| date | `YYYY`, `YYYY-MM` or `YYYY-MM-DD` | `"2022-03"` prints as `Mar 2022` |
| url | absolute `http://` or `https://` URL | `"https://www.example.com"` |
| strings | array of strings | `["React", "Vue"]` |

- A missing `endDate` means "ongoing" and prints as `Present` (or `meta.presentLabel`).
- `endDate` must not be before `startDate`. Partial dates compare sensibly: `"2022"` ends on 31 December 2022.
- Every text value is escaped before it is inserted into the page, and only `http`, `https`, `mailto` and `tel` links are rendered as links.
- Fields marked **required** must be non-empty strings. Everything else is optional, and an empty string counts as not filled in.

## `meta` (optional, not part of JSON Resume)

| Field | Type | Default | Notes |
| --- | --- | --- | --- |
| `lang` | string | `"en"` | Sets `<html lang>` for screen readers and hyphenation. |
| `locale` | string | `"en-GB"` | BCP 47 locale for dates, e.g. `"en-US"` prints `Mar 2022` the US way. |
| `paper` | `"A4"` or `"Letter"` | `"A4"` | Starting paper size. The toolbar choice overrides it and is remembered. |
| `presentLabel` | string | `"Present"` | Text for ongoing roles. |
| `sections` | array | all sections | Which sections to print, in order. Leave a section out to hide it. |
| `labels` | object | see below | Rename section headings, e.g. `{ "work": "Work history" }`. |

Section names and their default headings:

| Key | Heading | Key | Heading |
| --- | --- | --- | --- |
| `summary` | Profile | `certificates` | Certifications |
| `work` | Experience | `awards` | Awards |
| `projects` | Projects | `volunteer` | Volunteering |
| `education` | Education | `languages` | Languages |
| `skills` | Skills | `interests` | Interests |

`summary` is printed from `basics.summary`. Empty sections are skipped automatically.

## `basics` (required)

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string, **required** | Printed as the single `<h1>`. |
| `label` | string | Headline, e.g. job title. |
| `email` | string | Must look like an email address. Rendered as a `mailto:` link. |
| `phone` | string | Printed as written; linked with `tel:`. |
| `url` | url | Personal site. Printed without `https://www.`. |
| `summary` | string | The Profile section. Two or three lines work best. |
| `location` | object | `address`, `postalCode`, `city`, `region`, `countryCode`. City, region and country are printed. |
| `profiles` | array | Objects with `network` (**required**), `username`, `url`. The URL is printed so it survives on paper. |

## Sections

All sections are arrays of objects.

### `work`

| Field | Type |
| --- | --- |
| `name` (company), **required** | string |
| `position`, **required** | string |
| `location` | string |
| `url` | url |
| `startDate`, `endDate` | date |
| `summary` | string |
| `highlights` | strings |

### `projects`

`name` (**required**), `description`, `url`, `startDate`, `endDate`, `highlights` (strings), `keywords` (strings, printed as "Tech: ...").

### `education`

`institution` (**required**), `area`, `studyType`, `location`, `url`, `startDate`, `endDate`, `score` (printed as "Grade: ..."), `courses` (strings).

### `skills`

`name` (**required**), `level`, `keywords` (strings). Printed as `Name: keyword, keyword`.

### `certificates`

`name` (**required**), `issuer`, `date`, `url`.

### `awards`

`title` (**required**), `awarder`, `date`, `summary`.

### `volunteer`

`organization` (**required**), `position`, `url`, `startDate`, `endDate`, `summary`, `highlights` (strings).

### `languages`

`language` (**required**), `fluency`.

### `interests`

`name` (**required**), `keywords` (strings).

## Minimal valid file

```json
{
  "basics": { "name": "Your Name" }
}
```

## Differences from JSON Resume

- Added the optional `meta` block for layout options.
- `basics.image`, `publications` and `references` are accepted but not printed. Photos are left out on purpose: many applicant tracking systems and hiring guidelines discourage them.
- `education.studyType` and `education.area` are printed together as the entry title, for example `BSc Computer Science`.
