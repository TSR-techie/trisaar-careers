import { createElement } from "./utils.js";
import { icon } from "./icons.js";
import {
    applyJobsIndexSeo,
    freshnessBucket,
    salaryBucket,
    FRESHNESS_BUCKETS,
    isExpired
} from "./seo.js";

const DEFAULT_FILTERS = {
    q: "",
    function: [],
    location: [],
    workMode: [],
    experienceLevel: [],
    employmentType: [],
    salary: [],
    company: [],
    freshness: [],
    sort: "newest"
};

const SALARY_BUCKETS = ["Under 6 LPA", "6-10 LPA", "10-15 LPA", "15-25 LPA", "25+ LPA", "Not disclosed"];

const SORT_OPTIONS = [
    ["newest", "Recently added"],
    ["posted", "Newest posted"],
    ["salary", "Salary high to low"],
    ["company", "Company A-Z"]
];

const FUNCTION_ICONS = {
    "Data & Analytics": "chart",
    "Business Intelligence": "grid",
    "Automation": "flow",
    "AI & ML": "circuit",
    "Operations": "workstation",
    "Consulting": "people"
};

function blankFilters() {
    return {
        q: "",
        function: [],
        location: [],
        workMode: [],
        experienceLevel: [],
        employmentType: [],
        salary: [],
        company: [],
        freshness: [],
        sort: DEFAULT_FILTERS.sort
    };
}

const LIST_KEYS = ["function", "location", "workMode", "experienceLevel", "employmentType", "salary", "company", "freshness"];

function asList(value) {
    return Array.isArray(value) ? value : value ? [value] : [];
}

function uniqueSorted(values) {
    return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function normalize(value) {
    return String(value || "").trim().toLowerCase();
}

function toggleListValue(list, value) {
    if (!value) return [];
    const next = new Set(asList(list));
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return [...next];
}

function summaryLabel(allLabel, selected) {
    const list = asList(selected);
    if (!list.length) return allLabel;
    if (list.length === 1) return list[0];
    return `${allLabel.replace(/^All /, "")} (${list.length})`;
}

function haystack(item) {
    return [
        item.title,
        item.company,
        item.summary,
        item.function,
        item.location,
        item.workMode,
        item.experienceLevel,
        item.employmentType,
        item.salaryBand,
        item.sourceSite,
        ...(item.tags || [])
    ].join(" ").toLowerCase();
}

function readListParam(params, key) {
    return params.getAll(key)
        .flatMap((value) => String(value).split(","))
        .map((value) => value.trim())
        .filter(Boolean);
}

function readFiltersFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const filters = { q: params.get("q") || "", sort: params.get("sort") || DEFAULT_FILTERS.sort };
    LIST_KEYS.forEach((key) => {
        filters[key] = readListParam(params, key);
    });
    return filters;
}

function writeFiltersToUrl(filters) {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    LIST_KEYS.forEach((key) => {
        if (filters[key]?.length) params.set(key, filters[key].join(","));
    });
    if (filters.sort && filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);

    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

function facetValue(item, key) {
    if (key === "salary") return salaryBucket(item);
    if (key === "freshness") return freshnessBucket(item);
    return item[key];
}

function filterJobs(jobs, filters) {
    const query = normalize(filters.q);

    return jobs.filter((item) => {
        if (query && !haystack(item).includes(query)) return false;

        for (const key of LIST_KEYS) {
            const selected = filters[key];
            if (!selected?.length) continue;
            if (!selected.includes(facetValue(item, key))) return false;
        }

        return true;
    });
}

function sortJobs(jobs, sort) {
    const copy = [...jobs];
    if (sort === "company") return copy.sort((a, b) => String(a.company).localeCompare(String(b.company)));
    if (sort === "salary") return copy.sort((a, b) => Number(b.salaryMinLpa || 0) - Number(a.salaryMinLpa || 0));
    if (sort === "posted") return copy.sort((a, b) => String(b.postedDate || "").localeCompare(String(a.postedDate || "")));
    return copy.sort((a, b) => String(b.addedDate || "").localeCompare(String(a.addedDate || "")));
}

function wrapDropdown(allLabel, name, selected, panel) {
    const selectedList = asList(selected);
    const details = createElement("details", {
        className: `case-index-dropdown${selectedList.length ? " is-active" : ""}`,
        attributes: { "data-name": name, "data-all-label": allLabel }
    });

    const summary = createElement("summary", { className: "case-index-dropdown-toggle" });
    summary.append(
        createElement("span", { className: "case-index-dropdown-label", text: summaryLabel(allLabel, selectedList) }),
        icon("chevron-up", "case-index-dropdown-caret")
    );

    const menu = createElement("div", {
        className: "case-index-dropdown-panel",
        attributes: { role: "group", "aria-label": allLabel }
    });
    menu.append(panel);
    details.append(summary, menu);
    return details;
}

function syncDropdownSummary(dropdown) {
    const name = dropdown.dataset.name;
    const allLabel = dropdown.dataset.allLabel || "All";
    const checked = [...dropdown.querySelectorAll(`input[type="checkbox"][name="${name}"]:checked`)]
        .map((input) => input.value);
    const label = dropdown.querySelector(".case-index-dropdown-label");
    if (label) label.textContent = summaryLabel(allLabel, checked);
    dropdown.classList.toggle("is-active", checked.length > 0);
}

function renderCheckbox(name, value, label, checked) {
    const wrap = createElement("label", { className: "case-index-check" });
    const input = createElement("input", { attributes: { type: "checkbox", name, value } });
    input.checked = Boolean(checked);
    wrap.append(input, createElement("span", { text: label }));
    return wrap;
}

function renderFilterGroup(allLabel, name, values, selected) {
    const panel = createElement("div", { className: "case-index-dropdown-options" });
    const selectedSet = new Set(asList(selected));
    values.forEach((value) => {
        panel.append(renderCheckbox(name, value, value, selectedSet.has(value)));
    });
    return wrapDropdown(allLabel, name, selected, panel);
}

function markNavActive() {
    document.querySelectorAll(".nav-menu a").forEach((link) => {
        const href = link.getAttribute("href") || "";
        link.classList.toggle("is-active", href.includes("jobs.html"));
    });
}

function takeIndexHeading(root) {
    const heading = root.querySelector("#jobs-index-heading")
        || root.querySelector("h1.case-index-title")
        || root.querySelector("h1");
    if (heading) heading.remove();
    return heading;
}

function renderIndexTitle(heading) {
    const title = heading || createElement("h1", {
        className: "case-index-title",
        attributes: { id: "jobs-index-heading" }
    });
    title.className = "case-index-title";
    title.id = "jobs-index-heading";
    title.innerHTML = 'Every Open Role, <span class="impact-title-accent">One Board.</span>';
    return title;
}

function renderHero(jobs, heading) {
    const companies = uniqueSorted(jobs.map((item) => item.company));
    const functions = uniqueSorted(jobs.map((item) => item.function));
    const hero = createElement("section", { className: "case-index-hero" });
    const wrap = createElement("div", { className: "container case-index-hero-inner" });
    const copy = createElement("div", { className: "case-index-hero-copy" });

    copy.append(
        createElement("span", { className: "section-label", text: "Job board" }),
        renderIndexTitle(heading),
        createElement("p", {
            className: "case-index-lede",
            text: "Hand-picked openings from other companies, each linked to the original posting. Filter by role, location, work mode, experience, salary and company. Applications always happen on the employer's site."
        })
    );

    const stats = createElement("div", { className: "case-index-stats" });
    [
        { icon: "grid", value: String(jobs.length), label: jobs.length === 1 ? "Open role" : "Open roles" },
        { icon: "building", value: String(companies.length), label: "Companies" },
        { icon: "chart", value: String(functions.length), label: "Role areas" },
        { icon: "heart", value: "Free", label: "No fees, ever" }
    ].forEach((tile) => {
        const item = createElement("div", { className: "case-index-stat" });
        item.append(icon(tile.icon, "case-index-stat-icon"));
        const block = createElement("div");
        block.append(createElement("strong", { text: tile.value }), createElement("span", { text: tile.label }));
        item.append(block);
        stats.append(item);
    });

    wrap.append(copy, stats);
    hero.append(wrap);
    return hero;
}

function renderFilters(jobs, filters) {
    const bar = createElement("form", {
        className: "case-index-filters jobs-filters",
        attributes: { id: "jobs-index-filters" }
    });

    const search = createElement("label", { className: "case-index-search" });
    search.append(icon("search", "case-index-search-icon"));
    search.append(createElement("input", {
        attributes: {
            type: "search",
            name: "q",
            placeholder: "Search role, company, skill or city...",
            value: filters.q,
            "aria-label": "Search jobs"
        }
    }));

    const controls = createElement("div", { className: "case-index-filter-controls jobs-filter-controls" });
    controls.append(
        renderFilterGroup("All Roles", "function", uniqueSorted(jobs.map((item) => item.function)), filters.function),
        renderFilterGroup("All Locations", "location", uniqueSorted(jobs.map((item) => item.location)), filters.location),
        renderFilterGroup("All Work Modes", "workMode", uniqueSorted(jobs.map((item) => item.workMode)), filters.workMode),
        renderFilterGroup("All Experience", "experienceLevel", uniqueSorted(jobs.map((item) => item.experienceLevel)), filters.experienceLevel),
        renderFilterGroup("All Employment Types", "employmentType", uniqueSorted(jobs.map((item) => item.employmentType)), filters.employmentType),
        renderFilterGroup("All Salaries", "salary", SALARY_BUCKETS, filters.salary),
        renderFilterGroup("All Companies", "company", uniqueSorted(jobs.map((item) => item.company)), filters.company),
        renderFilterGroup("Any Time", "freshness", FRESHNESS_BUCKETS, filters.freshness)
    );

    const reset = createElement("button", { className: "case-index-reset", text: "Reset", attributes: { type: "reset" } });
    const apply = createElement("button", {
        className: "btn btn-primary case-index-apply",
        text: "Apply Filters",
        attributes: { type: "submit" }
    });

    bar.append(search, controls, reset, apply);
    return bar;
}

function renderFunctionChips(jobs, selected) {
    const selectedList = asList(selected);
    const counts = jobs.reduce((map, item) => {
        if (!item.function) return map;
        map[item.function] = (map[item.function] || 0) + 1;
        return map;
    }, {});

    const row = createElement("div", { className: "case-index-industries" });
    row.append(createElement("span", { className: "case-index-industries-label", text: "Browse by role" }));

    const scroller = createElement("div", { className: "case-index-industry-list", attributes: { role: "list" } });
    const chips = [
        { value: "", label: "All roles", count: jobs.length, active: !selectedList.length },
        ...Object.entries(counts).map(([label, count]) => ({
            value: label,
            label,
            count,
            active: selectedList.includes(label)
        }))
    ];

    chips.forEach((chip) => {
        const button = createElement("button", {
            className: `case-index-chip${chip.active ? " is-active" : ""}`,
            attributes: { type: "button", role: "listitem", "data-function": chip.value }
        });
        button.append(
            icon(FUNCTION_ICONS[chip.label] || "grid", "case-index-chip-icon"),
            createElement("span", { text: chip.label }),
            createElement("em", { text: String(chip.count) })
        );
        scroller.append(button);
    });

    row.append(scroller);
    return row;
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
        createElement("h2", { className: "case-index-card-title", text: item.title }),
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

function renderResults(items, sort) {
    const section = createElement("div", { className: "case-index-results" });
    const toolbar = createElement("div", { className: "case-index-toolbar" });
    const count = items.length === 1 ? "Showing 1 open role" : `Showing ${items.length} open roles`;

    toolbar.append(createElement("p", { className: "case-index-count", text: count }));

    const sortWrap = createElement("label", { className: "case-index-sort" });
    sortWrap.append(createElement("span", { text: "Sort by" }));
    const select = createElement("select", {
        className: "case-index-select",
        attributes: { name: "sort", "aria-label": "Sort jobs" }
    });
    SORT_OPTIONS.forEach(([value, label]) => select.append(new Option(label, value)));
    select.value = sort;
    sortWrap.append(select);
    toolbar.append(sortWrap);
    section.append(toolbar);

    if (!items.length) {
        section.append(createElement("p", {
            className: "case-index-empty",
            text: "No roles match these filters. Reset to see every listing, or tell us what you are looking for and we will keep an eye out."
        }));
        return section;
    }

    const grid = createElement("div", { className: "case-index-grid" });
    items.forEach((item) => grid.append(renderCard(item)));
    section.append(grid);
    return section;
}

function readForm(form, sort) {
    const data = new FormData(form);
    const filters = { q: String(data.get("q") || "").trim(), sort };
    LIST_KEYS.forEach((key) => {
        filters[key] = data.getAll(key).filter(Boolean);
    });
    return filters;
}

async function loadCatalog() {
    const response = await fetch("./docs/assets/data/jobs/jobs-catalog.json");
    if (!response.ok) throw new Error("Unable to load the jobs catalog.");
    const data = await response.json();
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];
    return jobs.filter((job) => !isExpired(job));
}

function renderPage(root, jobs, filters) {
    const visible = sortJobs(filterJobs(jobs, filters), filters.sort);
    const heading = takeIndexHeading(root);
    root.replaceChildren();

    const shell = createElement("div", { className: "case-index-shell" });
    shell.append(renderHero(jobs, heading));

    const body = createElement("div", { className: "container case-index-body" });
    const form = renderFilters(jobs, filters);
    body.append(form, renderFunctionChips(jobs, filters.function), renderResults(visible, filters.sort));
    shell.append(body);
    root.append(shell);

    const sortSelect = body.querySelector('select[name="sort"]');

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const next = readForm(form, sortSelect?.value || filters.sort);
        writeFiltersToUrl(next);
        renderPage(root, jobs, next);
    });

    form.addEventListener("reset", (event) => {
        event.preventDefault();
        writeFiltersToUrl(blankFilters());
        renderPage(root, jobs, blankFilters());
    });

    form.querySelector('input[name="q"]')?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            form.requestSubmit();
        }
    });

    form.querySelectorAll(".case-index-dropdown").forEach((dropdown) => {
        dropdown.addEventListener("toggle", () => {
            if (!dropdown.open) return;
            form.querySelectorAll(".case-index-dropdown").forEach((other) => {
                if (other !== dropdown) other.open = false;
            });
        });
    });

    form.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        form.querySelectorAll(".case-index-dropdown[open]").forEach((dropdown) => {
            dropdown.open = false;
        });
    });

    shell.addEventListener("pointerdown", (event) => {
        if (event.target.closest(".case-index-dropdown")) return;
        form.querySelectorAll(".case-index-dropdown[open]").forEach((dropdown) => {
            dropdown.open = false;
        });
    });

    form.addEventListener("change", (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement) || input.type !== "checkbox") return;
        const dropdown = input.closest(".case-index-dropdown");
        if (dropdown) syncDropdownSummary(dropdown);
    });

    sortSelect?.addEventListener("change", () => {
        const next = readForm(form, sortSelect.value);
        writeFiltersToUrl(next);
        renderPage(root, jobs, next);
    });

    body.querySelectorAll("[data-function]").forEach((chip) => {
        chip.addEventListener("click", () => {
            const next = {
                ...readForm(form, sortSelect?.value || filters.sort),
                function: toggleListValue(filters.function, chip.getAttribute("data-function") || "")
            };
            writeFiltersToUrl(next);
            renderPage(root, jobs, next);
        });
    });
}

function waitForNav() {
    if (document.querySelector(".nav-menu a")) return Promise.resolve();

    return new Promise((resolve) => {
        const target = document.getElementById("navbar") || document.body;
        const observer = new MutationObserver(() => {
            if (document.querySelector(".nav-menu a")) {
                observer.disconnect();
                resolve();
            }
        });
        observer.observe(target, { childList: true, subtree: true });
        window.setTimeout(() => {
            observer.disconnect();
            resolve();
        }, 2000);
    });
}

async function init() {
    const root = document.getElementById("jobs-index-root");
    if (!root) return;

    try {
        const jobs = await loadCatalog();
        applyJobsIndexSeo(jobs);
        renderPage(root, jobs, readFiltersFromUrl());
    } catch (error) {
        const heading = takeIndexHeading(root);
        const message = createElement("p", {
            className: "container case-index-empty",
            text: "Listings could not be loaded. Please refresh the page."
        });
        root.replaceChildren(...[heading, message].filter(Boolean));
        console.error(error);
    }

    await waitForNav();
    markNavActive();
}

document.addEventListener("DOMContentLoaded", init);
