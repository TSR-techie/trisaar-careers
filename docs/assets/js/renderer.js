import { ComponentRegistry } from "./component-registry.js";
import { createElement } from "./utils.js";
import { applyJobSeo, isExpired } from "./seo.js";

const DATA_ROOT = "./docs/assets/data/jobs";

export function getListingId() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    return id && /^[a-zA-Z0-9_-]+$/.test(id) ? id : null;
}

export async function loadListing(id) {
    const response = await fetch(`${DATA_ROOT}/${id}.json`);
    if (!response.ok) throw new Error(`Unable to load listing "${id}" (${response.status}).`);
    return response.json();
}

function resolveNeighbors(jobId, jobs = []) {
    const index = jobs.indexOf(jobId);
    if (index === -1) return { prevId: null, nextId: null };
    return {
        prevId: index > 0 ? jobs[index - 1] : null,
        nextId: index < jobs.length - 1 ? jobs[index + 1] : null
    };
}

async function loadJobIndex() {
    try {
        const response = await fetch(`${DATA_ROOT}/jobs-index.json`);
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data.jobs) ? data.jobs : [];
    } catch (error) {
        console.warn("Unable to load jobs-index.json", error);
        return [];
    }
}

function takeHeading(root) {
    return root.querySelector("#job-heading")
        || root.querySelector("h1.cs-hero-title")
        || root.querySelector("h1");
}

function clearRootKeepHeading(root) {
    const heading = takeHeading(root);
    Array.from(root.childNodes).forEach((child) => {
        if (child !== heading) child.remove();
    });
    return heading;
}

function renderError(root, message) {
    const heading = takeHeading(root);
    clearRootKeepHeading(root);

    const error = createElement("section", { className: "case-study-error" });
    const container = createElement("div", { className: "case-study-container" });

    const title = heading || createElement("h1", {
        className: "case-study-error-title",
        attributes: { id: "job-heading" }
    });
    title.className = "case-study-error-title";
    title.id = "job-heading";
    title.textContent = "Listing not found";

    container.append(
        title,
        createElement("p", { className: "case-study-error-body", text: message }),
        createElement("a", {
            className: "btn btn-primary",
            text: "See all jobs",
            attributes: { href: "jobs.html" }
        })
    );

    error.append(container);
    root.append(error);
}

function renderExpiredNotice(listing) {
    const notice = createElement("section", { className: "job-closed-notice" });
    const container = createElement("div", { className: "case-study-container" });

    container.append(
        createElement("strong", { text: "This listing is no longer open." }),
        createElement("p", {
            text: "The original posting may have been filled or withdrawn. Browse current openings for similar roles."
        }),
        createElement("a", {
            className: "btn btn-secondary",
            text: "See current openings",
            attributes: { href: "jobs.html" }
        })
    );

    notice.append(container);
    return notice;
}

export async function renderJob() {
    const root = document.getElementById("job-root");

    if (!root) {
        console.error("Missing #job-root");
        return;
    }

    const id = getListingId();

    if (!id) {
        renderError(root, "No listing was specified. Pick a role from the job board.");
        return;
    }

    try {
        const [page, jobs] = await Promise.all([loadListing(id), loadJobIndex()]);
        const { prevId, nextId } = resolveNeighbors(id, jobs);

        applyJobSeo(page, id);
        clearRootKeepHeading(root);

        if (isExpired(page.listing)) {
            root.append(renderExpiredNotice(page.listing));
        }

        const context = { jobId: id, prevId, nextId };

        for (const section of page.sections || []) {
            if (section.visible === false) continue;

            const component = ComponentRegistry[section.component];

            if (!component) {
                console.warn(`Unknown component: ${section.component}`);
                continue;
            }

            const element = component.render(section, context);

            if (element instanceof Node) {
                root.appendChild(element);
            }
        }
    } catch (error) {
        console.error(error);
        renderError(root, error.message || `Unable to load listing "${id}".`);
    }
}
