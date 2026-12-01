import { createElement } from "./utils.js";
import { icon } from "./icons.js";
import { isClosed } from "./seo.js";

const CATALOG = "./docs/assets/data/jobs/jobs-catalog.json";
const PREVIEW_COUNT = 3;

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

    [item.department, item.workMode, item.employmentType].filter(Boolean).forEach((tag, index) => {
        tags.append(createElement("span", {
            className: `case-index-tag${index === 0 ? "" : " case-index-tag--muted"}`,
            text: tag
        }));
    });

    body.append(
        tags,
        createElement("h3", { className: "case-index-card-title", text: item.title }),
        createElement("p", { className: "case-index-card-summary", text: item.summary })
    );

    const footer = createElement("div", { className: "case-index-card-footer" });
    const location = createElement("span", { className: "case-index-card-duration" });
    location.append(icon("globe", "case-index-card-duration-icon"));
    location.append(createElement("span", { text: item.location || "" }));

    const caps = createElement("div", { className: "case-index-card-caps" });
    [item.experience, item.salaryText].filter(Boolean).forEach((text) => {
        caps.append(createElement("span", { className: "case-index-tag case-index-tag--muted", text }));
    });

    footer.append(location, caps, icon("arrow-right", "case-index-card-arrow"));
    body.append(footer);
    card.append(body);
    return card;
}

function setFact(index, value) {
    const strong = document.querySelector(`.careers-facts li:nth-child(${index}) strong`);
    if (strong && value) strong.textContent = value;
}

async function init() {
    const mount = document.getElementById("careers-roles");
    if (!mount) return;

    try {
        const jobs = (await loadJobs())
            .filter((job) => !isClosed(job))
            .sort((a, b) => String(b.postedDate || "").localeCompare(String(a.postedDate || "")));

        const departments = new Set(jobs.map((job) => job.department).filter(Boolean));
        setFact(1, String(jobs.length));
        setFact(2, String(departments.size));

        if (!jobs.length) {
            mount.append(createElement("p", {
                className: "case-index-empty",
                text: "There are no open roles right now. Send us a speculative application and we will keep it on file."
            }));
            return;
        }

        jobs.slice(0, PREVIEW_COUNT).forEach((job) => mount.append(renderCard(job)));
    } catch (error) {
        console.error(error);
        mount.append(createElement("p", {
            className: "case-index-empty",
            text: "Open roles could not be loaded. Please refresh the page."
        }));
    }
}

document.addEventListener("DOMContentLoaded", init);
