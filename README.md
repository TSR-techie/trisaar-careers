# trisaar-careers

A curated job board. Listings are found and summarised by hand, and every one links out to the
original posting. The site does not collect CVs, does not take fees, and is not the employer.

Live: https://tsr-techie.github.io/trisaar-careers/

## Pages

| File | Purpose |
|---|---|
| `index.html` | Landing: what the board is, how it works, latest roles, Support the website (UPI). |
| `jobs.html` | All listings with eight filters and a search box. |
| `job.html?id=job-0001` | One listing: summary, details, skills, link to the source. |
| `apply.html?id=job-0001` | Interstitial. Explains that the employer handles the application, then continues to the source. |
| `privacy-policy.html` | Privacy policy. |

## Adding a listing

Everything is JSON, no build step.

1. Copy `docs/assets/data/jobs/_template.json` to `job-0009.json`, edit `meta`, `listing` and `sections`.
2. Add the card fields to `docs/assets/data/jobs/jobs-catalog.json`.
3. Add `"job-0009"` to `docs/assets/data/jobs/jobs-index.json`.
4. Add the URL to `sitemap.xml`.
5. Commit. Pages redeploys in about a minute.

### Fields that drive the site

| Field | Effect |
|---|---|
| `listing.sourceUrl` | Where the Apply button sends people. Opens in a new tab with `rel="noopener noreferrer nofollow"`. |
| `listing.sourceSite` | Shown as "via LinkedIn" and in the interstitial. |
| `listing.addedDate` | Drives "Recently added" sort and the freshness filter (24h / 7d / 30d). |
| `listing.status` | Anything other than `open` hides the listing and shows a closed notice on the detail page. |
| `salaryMinLpa` | Drives the salary filter buckets. Use `0` and set `salaryBand` to "Not disclosed" when pay is not published. |
| `listing.reportUrl` | The "Report this listing" mailto. |

## Support the website (UPI)

The QR image and UPI ID are placeholders. Replace both before publishing:

1. Put your QR PNG at `docs/assets/images/upi-qr.png`.
2. Set `upiId` and `upiName` in `docs/assets/js/config.js`.

## Local preview

```bash
python -m http.server 8000
```

Then open http://localhost:8000/. Pages fetch JSON, so `file://` will not work.

## Before going live

The eight listings shipped in `docs/assets/data/jobs/` are **sample data**: the companies are
fictional and every `sourceUrl` points at `example.com`. Replace them with real listings.
