/**
 * ==========================================================
 * TriSaar Careers - SEO and listing helpers
 * Aggregated listings, so no JobPosting schema: this site is
 * not the employer and does not accept applications.
 * ==========================================================
 */

function config() {
    return (window.TriSaar && window.TriSaar.Config) || {};
}

function upsertMeta(selector, attribute, key, content) {
    if (!content) return;
    let tag = document.head.querySelector(selector);
    if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attribute, key);
        document.head.appendChild(tag);
    }
    tag.setAttribute("content", content);
}

function setCanonical(url) {
    if (!url) return;
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
        link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        document.head.appendChild(link);
    }
    link.setAttribute("href", url);
}

function injectJsonLd(id, payload) {
    const existing = document.getElementById(id);
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id;
    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
}

function absolute(path) {
    const origin = config().siteOrigin || "";
    if (!path) return origin;
    if (/^https?:\/\//i.test(path)) return path;
    return `${origin}/${String(path).replace(/^\.?\//, "")}`;
}

function applyMeta(meta = {}) {
    if (meta.title) document.title = meta.title;
    setCanonical(absolute(meta.canonical));
    upsertMeta('meta[name="description"]', "name", "description", meta.description);
    upsertMeta('meta[name="keywords"]', "name", "keywords", (meta.keywords || []).join(", "));
    upsertMeta('meta[name="robots"]', "name", "robots", meta.robots);
    upsertMeta('meta[property="og:title"]', "property", "og:title", meta.title);
    upsertMeta('meta[property="og:description"]', "property", "og:description", meta.description);
    upsertMeta('meta[property="og:url"]', "property", "og:url", absolute(meta.canonical));
    upsertMeta('meta[property="og:image"]', "property", "og:image", absolute(meta.ogImage));
    upsertMeta('meta[property="og:type"]', "property", "og:type", "article");
}

const DAY = 24 * 60 * 60 * 1000;

export const FRESHNESS_BUCKETS = ["Last 24 hours", "Last 7 days", "Last 30 days"];

export function daysSince(dateString) {
    if (!dateString) return Infinity;
    const then = new Date(`${dateString}T00:00:00+05:30`).getTime();
    if (Number.isNaN(then)) return Infinity;
    return (Date.now() - then) / DAY;
}

export function freshnessBucket(item) {
    const days = daysSince(item.addedDate || item.postedDate);
    if (days <= 1) return "Last 24 hours";
    if (days <= 7) return "Last 7 days";
    return "Last 30 days";
}

export function salaryBucket(item) {
    const min = Number(item.salaryMinLpa || 0);
    const band = String(item.salaryBand || "");
    if (!min || /not disclosed/i.test(band)) return "Not disclosed";
    if (min < 6) return "Under 6 LPA";
    if (min < 10) return "6-10 LPA";
    if (min < 15) return "10-15 LPA";
    if (min < 25) return "15-25 LPA";
    return "25+ LPA";
}

export function isExpired(item) {
    return String(item.status || "open").toLowerCase() !== "open";
}

export function applyJobSeo(page, id) {
    const meta = page.meta || {};
    const listing = page.listing || {};
    applyMeta(meta);

    if (isExpired(listing)) {
        const robots = document.head.querySelector('meta[name="robots"]');
        if (robots) robots.setAttribute("content", "noindex, follow");
    }

    injectJsonLd("job-breadcrumb-schema", {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "TriSaar Careers", item: absolute("index.html") },
            { "@type": "ListItem", position: 2, name: "All jobs", item: absolute("jobs.html") },
            { "@type": "ListItem", position: 3, name: `${listing.title} at ${listing.company}` }
        ]
    });
}

export function applyJobsIndexSeo(jobs = []) {
    const origin = config().siteOrigin || "";
    applyMeta({
        title: "All jobs | TriSaar Careers",
        description: "Browse curated job openings across analytics, automation, AI and operations. Filter by role, location, work mode, experience, salary and company.",
        canonical: `${origin}/jobs.html`,
        ogImage: `${origin}/docs/assets/images/Social-preview.png`
    });

    injectJsonLd("jobs-itemlist-schema", {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Curated job openings",
        numberOfItems: jobs.length,
        itemListElement: jobs.map((job, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: `${job.title} at ${job.company}`,
            url: `${origin}/job.html?id=${encodeURIComponent(job.id)}`
        }))
    });
}
