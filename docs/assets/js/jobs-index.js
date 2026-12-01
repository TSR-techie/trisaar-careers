import { createElement } from "./utils.js";
import { icon } from "./icons.js";
import { applyJobsIndexSeo, isClosed } from "./seo.js";

const DEFAULT_FILTERS = {
    q: "",
    department: [],
    location: [],
    workMode: [],
    employmentType: [],
    sort: "newest"
};

const SORT_OPTIONS = [
    ["newest", "Newest first"],
    ["closing", "Closing soon"],
    ["title", "Title A-Z"]
];

const DEPARTMENT_ICONS = {
    Analytics: "grid",
    Automation: "network",
    AI: "circuit",
    Delivery: "people"
};

function blankFilters() {
    return {
        q: "",
        department: [],
        location: [],
        workMode: [],
        employmentType: [],
        sort: DEFAULT_FILTERS.sort
    };
}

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
        item.summary,
        item.reqId,
        item.department,
        item.location,
        item.workMode,
        item.employmentType,
        item.seniority,
        item.experience,
        ...(item.skills || [])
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
    return {
        q: params.get("q") || "",
        department: readListParam(params, "department"),
        location: readListParam(params, "location"),
        workMode: readListParam(params, "workMode"),
        employmentType: readListParam(params, "employmentType"),
        sort: params.get("sort") || DEFAULT_FILTERS.sort
    };
}

function writeFiltersToUrl(filters) {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    ["department", "location", "workMode", "employmentType"].forEach((key) => {
        if (filters[key]?.length) params.set(key, filters[key].join(","));
    });
    if (filters.sort && filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);

    const query = params.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", url);
}

function filterJobs(jobs, filters) {
    const query = normalize(filters.q);

    return jobs.filter((item) => {
        if (query && !haystack(item).includes(query)) return false;
        if (filters.department?.length && !filters.department.includes(item.department)) return false;
        if (filters.location?.length && !filters.location.includes(item.location)) return false;
        if (filters.workMode?.length && !filters.workMode.includes(item.workMode)) return false;
        if (filters.employmentType?.length && !filters.employmentType.includes(item.employmentType)) return false;
        return true;
    });
}

function sortJobs(jobs, sort) {
    const copy = [...jobs];
    if (sort === "title") return copy.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "closing") return copy.sort((a, b) => String(a.closingDate || "9999").localeCompare(String(b.closingDate || "9999")));
    return copy.sort((a, b) => String(b.postedDate || "").localeCompare(String(a.postedDate || "")));
}

function wrapDropdown(allLabel, name, selected, panel) {
    const selectedList = asList(selected);
    const details = createElement("details", {
        className: `case-index-dropdown${selectedList.length ? " is-active" : ""}`,
        attributes: {
            "data-name": name,
            "data-all-label": allLabel
        }
    });

    const summary = createElement("summary", { className: "case-index-dropdown-toggle" });
    summary.append(
        createElement("span", {
            className: "case-index-dropdown-label",
            text: summaryLabel(allLabel, selectedList)
        }),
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
    const input = createElement("input", {
        attributes: { type: "checkbox", name, value }
    });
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
    title.innerHTML = 'Build Systems That Change How Business Runs. <span class="impact-title-accent">Join TriSaar.</span>';
    return title;
}

function renderHero(jobs, heading) {
    const departments = uniqueSorted(jobs.map((item) => item.department));
    const locations = uniqueSorted(jobs.map((item) => item.location));
    const hero = createElement("section", { className: "case-index-hero" });
    const wrap = createElement("div", { className: "container case-index-hero-inner" });
    const copy = createElement("div", { className: "case-index-hero-copy" });

    copy.append(
        createElement("span", { className: "section-label", text: "Careers" }),
        renderIndexTitle(heading),
        createElement("p", {
            className: "case-index-lede",
            text: "Open roles across analytics, automation and AI. Filter by department, location, work mode and employment type to find the one that fits how you want to work."
        })
    );

    const stats = createElement("div", { className: "case-index-stats" });
    const tiles = [
        { icon: "grid", value: String(jobs.length), label: jobs.length === 1 ? "Open Role" : "Open Roles" },
        { icon: "network", value: String(departments.length), label: "Departments" },
        { icon: "globe", value: String(locations.length), label: "Locations" },
        { icon: "person", value: "Direct", label: "Client Exposure" }
    ];

    tiles.forEach((tile) => {
        const item = createElement("div", { className: "case-index-stat" });
        item.append(icon(tile.icon, "case-index-stat-icon"));
        const block = createElement("div");
        block.append(
            createElement("strong", { text: tile.value }),
            createElement("span", { text: tile.label })
        );
        item.append(block);
        stats.append(item);
    });

    wrap.append(copy, stats);
    hero.append(wrap);
    return hero;
}

function renderFilters(jobs, filters) {
    const bar = createElement("form", {
        className: "case-index-filters",
        attributes: { id: "jobs-index-filters" }
    });

    const search = createElement("label", { className: "case-index-search" });
    search.append(icon("search", "case-index-search-icon"));
    search.append(createElement("input", {
        attributes: {
            type: "search",
            name: "q",
            placeholder: "Search roles, skills or locations...",
            value: filters.q,
            "aria-label": "Search roles"
        }
    }));

    const controls = createElement("div", { className: "case-index-filter-controls" });
    controls.append(
        renderFilterGroup("All Departments", "department", uniqueSorted(jobs.map((item) => item.department)), filters.department),
        renderFilterGroup("All Locations", "location", uniqueSorted(jobs.map((item) => item.location)), filters.location),
        renderFilterGroup("All Work Modes", "workMode", uniqueSorted(jobs.map((item) => item.workMode)), filters.workMode),
        renderFilterGroup("All Employment Types", "employmentType", uniqueSorted(jobs.map((item) => item.employmentType)), filters.employmentType)
    );

    const reset = createElement("button", {
        className: "case-index-reset",
        text: "Reset",
        attributes: { type: "reset" }
    });
    const apply = createElement("button", {
        className: "btn btn-primary case-index-apply",
        text: "Apply Filters",
        attributes: { type: "submit" }
    });

    bar.append(search, controls, reset, apply);
    return bar;
}

function renderDepartmentChips(jobs, selected) {
    const selectedList = asList(selected);
    const counts = jobs.reduce((map, item) => {
        if (!item.department) return map;
        map[item.department] = (map[item.department] || 0) + 1;
        return map;
    }, {});

    const row = createElement("div", { className: "case-index-industries" });
    row.append(createElement("span", {
        className: "case-index-industries-label",
        text: "Browse by department"
    }));

    const scroller = createElement("div", {
        className: "case-index-industry-list",
        attributes: { role: "list" }
    });

    const chips = [
        { value: "", label: "All Roles", count: jobs.length, active: !selectedList.length },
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
            attributes: { type: "button", role: "listitem", "data-department": chip.value }
        });
        button.append(
            icon(DEPARTMENT_ICONS[chip.label] || "grid", "case-index-chip-icon"),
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
    [item.department, item.workMode, item.employmentType].filter(Boolean).forEach((tag, index) => {
        tags.append(createElement("span", {
            className: `case-index-tag${index === 0 ? "" : " case-index-tag--muted"}`,
            text: tag
        }));
    });

    body.append(
        tags,
        createElement("h2", { className: "case-index-card-title", text: item.title }),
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

function renderResults(items, sort) {
    const section = createElement("div", { className: "case-index-results" });
    const toolbar = createElement("div", { className: "case-index-toolbar" });
    const count = items.length === 1 ? "Showing 1 open role" : `Showing ${items.length} open roles`;

    toolbar.append(createElement("p", { className: "case-index-count", text: count }));

    const sortWrap = createElement("label", { className: "case-index-sort" });
    sortWrap.append(createElement("span", { text: "Sort by" }));
    const select = createElement("select", {
        className: "case-index-select",
        attributes: { name: "sort", "aria-label": "Sort roles" }
    });
    SORT_OPTIONS.forEach(([value, label]) => select.append(new Option(label, value)));
    select.value = sort;
    sortWrap.append(select);
    toolbar.append(sortWrap);
    section.append(toolbar);

    if (!items.length) {
        section.append(createElement("p", {
            className: "case-index-empty",
            text: "No open roles match these filters. Reset to see every role, or email us your CV for future openings."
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
    return {
        q: String(data.get("q") || "").trim(),
        department: data.getAll("department").filter(Boolean),
        location: data.getAll("location").filter(Boolean),
        workMode: data.getAll("workMode").filter(Boolean),
        employmentType: data.getAll("employmentType").filter(Boolean),
        sort
    };
}

async function loadCatalog() {
    const response = await fetch("./docs/assets/data/jobs/jobs-catalog.json");
    if (!response.ok) throw new Error("Unable to load the jobs catalog.");
    const data = await response.json();
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];
    return jobs.filter((job) => !isClosed(job));
}

function renderPage(root, jobs, filters) {
    const visible = sortJobs(filterJobs(jobs, filters), filters.sort);
    const heading = takeIndexHeading(root);
    root.replaceChildren();

    const shell = createElement("div", { className: "case-index-shell" });
    shell.append(renderHero(jobs, heading));

    const body = createElement("div", { className: "container case-index-body" });
    const form = renderFilters(jobs, filters);
    body.append(form, renderDepartmentChips(jobs, filters.department), renderResults(visible, filters.sort));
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

    body.querySelectorAll("[data-department]").forEach((chip) => {
        chip.addEventListener("click", () => {
            const next = {
                ...readForm(form, sortSelect?.value || filters.sort),
                department: toggleListValue(filters.department, chip.getAttribute("data-department") || "")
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
            text: "Open roles could not be loaded. Please refresh the page."
        });
        root.replaceChildren(...[heading, message].filter(Boolean));
        console.error(error);
    }

    await waitForNav();
    markNavActive();
}

document.addEventListener("DOMContentLoaded", init);
