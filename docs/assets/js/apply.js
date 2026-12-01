import { createElement } from "./utils.js";
import { icon } from "./icons.js";
import { getListingId, loadListing } from "./renderer.js";

function renderError(root, message) {
    root.replaceChildren(
        createElement("section", { className: "apply-card" }),
        createElement("p", { className: "case-index-empty", text: message }),
        createElement("a", {
            className: "btn btn-primary",
            text: "Back to the job board",
            attributes: { href: "jobs.html" }
        })
    );
}

function renderInterstitial(root, page) {
    const listing = page.listing || {};

    const card = createElement("section", { className: "apply-card" });
    card.append(
        createElement("span", { className: "section-label", text: "Leaving TriSaar Careers" }),
        createElement("h1", { className: "apply-title", text: "You're heading to the original posting" })
    );

    const role = createElement("p", { className: "apply-role" });
    role.append(
        createElement("strong", { text: listing.title }),
        document.createTextNode(` at ${listing.company}`)
    );
    card.append(role);

    const note = createElement("div", { className: "apply-note" });
    note.append(
        icon("warning", "apply-note-icon"),
        createElement("p", {
            text: `Applications for this role are handled by ${listing.company} on ${listing.sourceSite}. TriSaar Careers does not collect CVs, does not take fees from candidates, and is not involved in the hiring decision.`
        })
    );
    card.append(note);

    const details = createElement("ul", { className: "apply-details" });
    [
        ["Location", listing.location],
        ["Work mode", listing.workMode],
        ["Experience", listing.experienceLevel],
        ["Employment", listing.employmentType],
        ["Salary", listing.salaryBand],
        ["Source", listing.sourceSite]
    ].filter(([, value]) => value).forEach(([label, value]) => {
        const item = createElement("li");
        item.append(
            createElement("span", { text: label }),
            createElement("strong", { text: value })
        );
        details.append(item);
    });
    card.append(details);

    const actions = createElement("div", { className: "apply-actions" });
    actions.append(
        createElement("a", {
            className: "btn btn-primary",
            text: `Continue to ${listing.sourceSite}`,
            attributes: {
                href: listing.sourceUrl,
                target: "_blank",
                rel: "noopener noreferrer nofollow"
            }
        }),
        createElement("a", {
            className: "btn btn-secondary",
            text: "Back to the listing",
            attributes: { href: `job.html?id=${encodeURIComponent(listing.id)}` }
        })
    );
    card.append(actions);

    const fallback = createElement("p", { className: "apply-fallback" });
    fallback.append(
        document.createTextNode("If the button does not open, use this link: "),
        createElement("a", {
            text: listing.sourceUrl,
            attributes: { href: listing.sourceUrl, target: "_blank", rel: "noopener noreferrer nofollow" }
        })
    );
    card.append(fallback);

    root.replaceChildren(card);
}

async function init() {
    const root = document.getElementById("apply-root");
    if (!root) return;

    const id = getListingId();

    if (!id) {
        renderError(root, "No listing was specified. Pick a role from the job board first.");
        return;
    }

    try {
        const page = await loadListing(id);
        renderInterstitial(root, page);
    } catch (error) {
        console.error(error);
        renderError(root, "This listing could not be loaded. It may have been removed.");
    }
}

document.addEventListener("DOMContentLoaded", init);
