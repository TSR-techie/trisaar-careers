# trisaar-careers

Careers site for TriSaar Consulting: open roles in business analytics, automation and AI.

Live: https://tsr-techie.github.io/trisaar-careers/

## Pages

| File | Purpose |
|---|---|
| `index.html` | Careers landing page. Pulls the three newest open roles. |
| `jobs.html` | All open roles with filters (department, location, work mode, employment type). |
| `job.html?id=job-0001` | Role detail page, rendered from JSON. |
| `privacy-policy.html` | Retained for candidate data handling. |

## How the data works

Everything is JSON. No build step, no database.

```
docs/assets/data/jobs/
  jobs-catalog.json   <- one object per role: what the cards and filters read
  jobs-index.json     <- array of role ids, used for prev/next navigation
  job-0001.json       <- full detail: meta + job + sections[]
  _template.json      <- blank role to copy
```

### Adding a role

1. Copy `_template.json` to `job-0005.json` and edit `meta`, `job` and `sections`.
2. Add the role's card fields to `jobs-catalog.json`.
3. Add `"job-0005"` to `jobs-index.json`.
4. Commit. Pages redeploys automatically.

### Fields that drive behaviour

| Field | Effect |
|---|---|
| `job.postedDate` | Sort order ("Newest first") |
| `job.closingDate` | Role disappears from listings after this date and the detail page shows a closed notice |
| `job.workMode` | `Remote` produces `jobLocationType: TELECOMMUTE` in the JobPosting schema |
| `job.salary` | Feeds `baseSalary` in the schema. Remove it if you do not publish pay |
| `job.applyEmail` / `applyUrl` | The Apply buttons |

## Apply flow

Applications go by email to `trisaarconsulting@outlook.com` with a prefilled subject of
`Application - <role> (<reqId>)`. To change the address, update `applyUrl` in each role JSON,
`docs/assets/js/config.js`, and the navbar/footer partials.

## SEO

`docs/assets/js/seo.js` injects `JobPosting` structured data per role, which is what puts postings
into Google's job listings. Closed roles are set to `noindex` automatically.

## Local preview

```bash
python -m http.server 8000
```

Then open http://localhost:8000/. The pages fetch JSON, so opening the files directly with
`file://` will not work.
