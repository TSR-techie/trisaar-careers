import { createElement } from "./utils.js";
import { icon } from "./icons.js";
import { isExpired } from "./seo.js";

const CATALOG = "./docs/assets/data/jobs/jobs-catalog.json";
const PREVIEW_COUNT = 3;

function config() {
    return (window.TriSaar && window.TriSaar.Config) || {};
}

async function loadJobs() {
    const response = await fetch(CATALOG);
    if (!response.ok) throw new Error("Unable to load the jobs catalog.");
    const data = await response.json();
    return Array.isArray(data.jobs) ? data.jobs : [];
}

function renderCard(item) {
    const card = createElement("a", {
        className: "case-index-card job-card",
        attributes: { href: `job.html?id=${encodeURIComponent(item.id)}` }
    });

    const body = createElement("div", { className: "case-index-card-body" });
    const tags = createElement("div", { className: "case-index-card-tags" });

    [item.function, item.workMode].filter(Boolean).forEach((tag, index) => {
        tags.append(createElement("span", {
            className: `case-index-tag${index === 0 ? "" : " case-index-tag--muted"}`,
            text: tag
        }));
    });

    const company = createElement("p", { className: "job-card-company" });
    company.append(
        icon("building", "job-card-company-icon"),
        createElement("span", { text: item.company }),
        createElement("span", { className: "job-card-source", text: `via ${item.sourceSite}` })
    );

    body.append(
        tags,
        createElement("h3", { className: "case-index-card-title", text: item.title }),
        company,
        createElement("p", { className: "case-index-card-summary", text: item.summary })
    );

    const footer = createElement("div", { className: "case-index-card-footer" });
    const location = createElement("span", { className: "case-index-card-duration" });
    location.append(icon("globe", "case-index-card-duration-icon"));
    location.append(createElement("span", { text: item.location || "" }));

    const caps = createElement("div", { className: "case-index-card-caps" });
    [item.experienceLevel, item.salaryBand].filter(Boolean).forEach((text) => {
        caps.append(createElement("span", { className: "case-index-tag case-index-tag--muted", text }));
    });

    footer.append(location, caps, icon("arrow-right", "case-index-card-arrow"));
    body.append(footer);
    card.append(body);
    return card;
}

function setStat(index, value) {
    const strong = document.querySelector(`.careers-facts li:nth-child(${index}) strong`);
    if (strong && value) strong.textContent = value;
}

function hydrateSupport() {
    const cfg = config();
    const qr = document.getElementById("upi-qr");
    const idText = document.getElementById("upi-id");
    const nameText = document.getElementById("upi-name");

    if (qr && cfg.upiQrImage) {
        qr.setAttribute("src", cfg.upiQrImage);
    }
    if (idText && cfg.upiId) idText.textContent = cfg.upiId;
    if (nameText && cfg.upiName) nameText.textContent = cfg.upiName;
}

async function init() {
    hydrateSupport();

    const mount = document.getElementById("latest-roles");
    if (!mount) return;

    try {
        const jobs = (await loadJobs())
            .filter((job) => !isExpired(job))
            .sort((a, b) => String(b.addedDate || "").localeCompare(String(a.addedDate || "")));

        const companies = new Set(jobs.map((job) => job.company).filter(Boolean));
        setStat(1, String(jobs.length));
        setStat(2, String(companies.size));

        if (!jobs.length) {
            mount.append(createElement("p", {
                className: "case-index-empty",
                text: "No openings on the board right now. Check back soon."
            }));
            return;
        }

        jobs.slice(0, PREVIEW_COUNT).forEach((job) => mount.append(renderCard(job)));
    } catch (error) {
        console.error(error);
        mount.append(createElement("p", {
            className: "case-index-empty",
            text: "Listings could not be loaded. Please refresh the page."
        }));
    }
}

document.addEventListener("DOMContentLoaded", init);
