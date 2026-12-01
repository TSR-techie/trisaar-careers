/**
 * ==========================================================
 * TriSaar Careers - SEO
 * Sets per-page meta tags and injects JobPosting JSON-LD.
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

function setTitle(title) {
    if (title) document.title = title;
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
    setTitle(meta.title);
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

const EMPLOYMENT_TYPES = {
    "full-time": "FULL_TIME",
    "part-time": "PART_TIME",
    "internship": "INTERN",
    "contract": "CONTRACTOR",
    "temporary": "TEMPORARY"
};

function employmentType(value = "") {
    return EMPLOYMENT_TYPES[String(value).toLowerCase()] || "OTHER";
}

function jobLocation(job = {}) {
    return {
        "@type": "Place",
        address: {
            "@type": "PostalAddress",
            addressLocality: job.city || "India",
            addressRegion: job.region || "",
            addressCountry: "IN"
        }
    };
}

function baseSalary(job = {}) {
    const salary = job.salary || {};
    if (!salary.min) return undefined;
    return {
        "@type": "MonetaryAmount",
        currency: salary.currency || "INR",
        value: {
            "@type": "QuantitativeValue",
            minValue: salary.min,
            maxValue: salary.max || salary.min,
            unitText: salary.unit || "YEAR"
        }
    };
}

function buildJobPosting(page = {}) {
    const job = page.job || {};
    const meta = page.meta || {};
    const isRemote = String(job.workMode || "").toLowerCase() === "remote";

    const posting = {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        title: job.title,
        description: meta.description,
        datePosted: job.postedDate,
        validThrough: job.closingDate ? `${job.closingDate}T23:59:59+05:30` : undefined,
        employmentType: employmentType(job.employmentType),
        identifier: {
            "@type": "PropertyValue",
            name: "TriSaar Consulting",
            value: job.reqId || job.id
        },
        hiringOrganization: {
            "@type": "Organization",
            name: "TriSaar Consulting",
            sameAs: config().siteOrigin
        },
        industry: "Business Analytics, Automation and AI Consulting",
        directApply: true,
        url: absolute(meta.canonical)
    };

    if (isRemote) {
        posting.jobLocationType = "TELECOMMUTE";
        posting.applicantLocationRequirements = { "@type": "Country", name: "India" };
    } else {
        posting.jobLocation = jobLocation(job);
    }

    const salary = baseSalary(job);
    if (salary) posting.baseSalary = salary;

    Object.keys(posting).forEach((key) => {
        if (posting[key] === undefined || posting[key] === null || posting[key] === "") {
            delete posting[key];
        }
    });

    return posting;
}

function isClosed(job = {}) {
    if (!job.closingDate) return false;
    const closing = new Date(`${job.closingDate}T23:59:59+05:30`);
    return !Number.isNaN(closing.getTime()) && closing.getTime() < Date.now();
}

export function applyJobSeo(page, id) {
    const meta = page.meta || {};
    applyMeta(meta);

    if (isClosed(page.job)) {
        const robots = document.head.querySelector('meta[name="robots"]');
        if (robots) robots.setAttribute("content", "noindex, follow");
        return;
    }

    injectJsonLd("job-posting-schema", buildJobPosting(page));

    const breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Careers", item: absolute("index.html") },
            { "@type": "ListItem", position: 2, name: "Open Roles", item: absolute("jobs.html") },
            { "@type": "ListItem", position: 3, name: (page.job || {}).title || id }
        ]
    };
    injectJsonLd("job-breadcrumb-schema", breadcrumb);
}

export function applyJobsIndexSeo(jobs = []) {
    const origin = config().siteOrigin || "";
    const meta = {
        title: "Open Roles | TriSaar Consulting Careers",
        description: "Open positions at TriSaar Consulting across analytics, automation and AI. Filter roles by department, location, work mode and experience level.",
        canonical: `${origin}/jobs.html`,
        ogImage: `${origin}/docs/assets/images/Social-preview.png`
    };
    applyMeta(meta);

    injectJsonLd("jobs-itemlist-schema", {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Open roles at TriSaar Consulting",
        numberOfItems: jobs.length,
        itemListElement: jobs.map((job, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: job.title,
            url: `${origin}/job.html?id=${encodeURIComponent(job.id)}`
        }))
    });
}

export { isClosed };
