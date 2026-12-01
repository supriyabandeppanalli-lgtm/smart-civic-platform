/* =========================================================
   SMART CIVIC - DASHBOARD.JS
   User details, dropdown, logout, password, feedback and
   notifications are handled by shell.js (shared by all pages).
========================================================= */

const SC = window.SmartCivic;

function getComplaints() {
    return SC.getReports();
}

function getStatus(item) {
    return (item.status || "Pending").toLowerCase().replace(/\s+/g, "-");
}

function getCreated(item) {
    return item.createdAt || item.date || "";
}

function getReportId(item) {
    return item.reportId || item.id || "New report";
}

/* ---------- greeting + name ---------- */

function showWelcome() {
    const hour = new Date().getHours();

    const greeting =
        hour < 12 ? "Good morning" :
        hour < 17 ? "Good afternoon" : "Good evening";

    document.getElementById("greeting").textContent = greeting;
    document.getElementById("welcomeName").textContent = SC.getName();
}

/* ---------- statistics ---------- */

function formatDuration(milliseconds) {
    const hours = milliseconds / 3600000;

    if (hours < 1) return Math.max(1, Math.round(hours * 60)) + " min";
    if (hours < 24) return hours.toFixed(1) + " hrs";

    return (hours / 24).toFixed(1) + " days";
}

function updateAverageTime(complaints) {
    const times = complaints
        .filter(item => getStatus(item) === "resolved" && item.resolvedAt)
        .map(item =>
            new Date(item.resolvedAt) - new Date(getCreated(item))
        )
        .filter(value => !isNaN(value) && value >= 0);

    document.getElementById("averageTime").textContent = times.length
        ? formatDuration(times.reduce((a, b) => a + b, 0) / times.length)
        : "--";
}

function updateStatistics() {
    const complaints = getComplaints();

    const count = name =>
        complaints.filter(item => getStatus(item) === name).length;

    document.getElementById("totalComplaints").textContent = complaints.length;
    document.getElementById("pendingComplaints").textContent = count("pending");
    document.getElementById("progressComplaints").textContent = count("in-progress");
    document.getElementById("resolvedComplaints").textContent = count("resolved");

    SC.updateSidebarCounts();
    updateAverageTime(complaints);
}

/* ---------- categories ---------- */

const categories = [
    "Roads",
    "Water Supply",
    "Electricity",
    "Waste Management",
    "Public Safety",
    "Environment",
    "Other"
];

const categoryColors = [
    "#2563eb",
    "#06b6d4",
    "#f59e0b",
    "#10b981",
    "#ef4444",
    "#84cc16",
    "#94a3b8"
];

function normalizeCategory(value) {
    const text = String(value || "").toLowerCase();

    if (text.includes("road")) return "Roads";
    if (text.includes("water")) return "Water Supply";
    if (text.includes("electric")) return "Electricity";
    if (text.includes("waste") || text.includes("garbage")) return "Waste Management";
    if (text.includes("safety")) return "Public Safety";
    if (text.includes("environment")) return "Environment";

    return "Other";
}

/* ---------- recent reports ---------- */

function updateRecentReports(selectedCategory = "") {
    let complaints = getComplaints().slice().sort(
        (a, b) => new Date(getCreated(b)) - new Date(getCreated(a))
    );

    if (selectedCategory) {
        complaints = complaints.filter(
            item => normalizeCategory(item.category) === selectedCategory
        );
    }

    const tbody = document.getElementById("recentReports");

    if (complaints.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-row">
                    No reports found.
                    <br>
                    <a href="report.html">Create a report</a>
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = "";

    complaints.slice(0, 4).forEach(item => {
        const row = document.createElement("tr");

        const titleCell = document.createElement("td");
        const title = document.createElement("span");
        title.className = "report-title";
        title.textContent = item.title || "Untitled report";

        const subtitle = document.createElement("span");
        subtitle.className = "report-subtitle";
        subtitle.textContent =
            getReportId(item) + " · " +
            (item.location || "Location not provided");

        titleCell.append(title, subtitle);

        const categoryCell = document.createElement("td");
        categoryCell.textContent = item.category || "Other";

        const priorityCell = document.createElement("td");
        const priority = document.createElement("span");
        priority.className = "priority priority-" +
            (item.priority || "normal").toLowerCase();
        priority.textContent = item.priority || "Normal";
        priorityCell.appendChild(priority);

        const statusCell = document.createElement("td");
        const status = document.createElement("span");
        status.className = "status status-" + getStatus(item);
        status.textContent = item.status || "Pending";
        statusCell.appendChild(status);

        row.append(titleCell, categoryCell, priorityCell, statusCell);

        row.style.cursor = "pointer";
        row.title = "Open complaint details";

        row.addEventListener("click", () => {
            window.location.href =
                "complaints.html?reportId=" + encodeURIComponent(getReportId(item));
        });

        tbody.appendChild(row);
    });
}

/* ---------- charts ---------- */

let categoryChart;
let activityChart;

function updateCategoryChart() {
    const complaints = getComplaints();

    const categoryCounts = categories.map(category =>
        complaints.filter(
            item => normalizeCategory(item.category) === category
        ).length
    );

    document.getElementById("categoryTotal").textContent = complaints.length;

    const ctx = document.getElementById("categoryChart");

    if (categoryChart) categoryChart.destroy();

    categoryChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: categories,
            datasets: [{
                data: categoryCounts,
                backgroundColor: categoryColors,
                borderWidth: 0,
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "65%",
            plugins: {
                legend: { display: false },
                tooltip: { enabled: true }
            },
            onClick: (event, elements) => {
                if (elements.length) {
                    selectCategory(categories[elements[0].index]);
                }
            }
        }
    });

    const legend = document.getElementById("categoryLegend");
    legend.innerHTML = "";

    categories.forEach((category, index) => {
        const button = document.createElement("button");
        button.className = "category-item";

        const name = document.createElement("span");
        name.className = "category-name";

        const dot = document.createElement("span");
        dot.className = "category-color";
        dot.style.background = categoryColors[index];

        name.append(dot, document.createTextNode(category));

        const percentage = complaints.length
            ? Math.round(categoryCounts[index] / complaints.length * 100)
            : 0;

        const amount = document.createElement("strong");
        amount.textContent = percentage + "%";

        button.append(name, amount);
        button.addEventListener("click", () => selectCategory(category));

        legend.appendChild(button);
    });
}

function selectCategory(category) {
    updateRecentReports(category);

    document.getElementById("categoryHint").textContent =
        "Showing recent reports in " + category +
        ". Click View all to see the complaints page.";
}

function getActivityData(period) {
    const complaints = getComplaints();
    const now = new Date();

    const buckets = [];

    if (period === "year") {
        for (let month = 0; month <= now.getMonth(); month++) {
            const start = new Date(now.getFullYear(), month, 1);

            buckets.push({
                label: start.toLocaleDateString("en-IN", { month: "short" }),
                start,
                end: new Date(now.getFullYear(), month + 1, 1)
            });
        }
    } else if (period === "3weeks") {
        for (let week = 2; week >= 0; week--) {
            const end = new Date(now);
            end.setDate(now.getDate() - week * 7 + 1);
            end.setHours(0, 0, 0, 0);

            const start = new Date(end);
            start.setDate(end.getDate() - 7);

            buckets.push({ label: "Week " + (3 - week), start, end });
        }
    } else {
        for (let i = 5; i >= 0; i--) {
            const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);

            buckets.push({
                label: start.toLocaleDateString("en-IN", { month: "short" }),
                start,
                end
            });
        }
    }

    const labels = [];
    const reported = [];
    const resolved = [];

    buckets.forEach(bucket => {
        const items = complaints.filter(item => {
            const created = getCreated(item);

            if (!created) return false;

            const date = new Date(created);

            return !isNaN(date) && date >= bucket.start && date < bucket.end;
        });

        labels.push(bucket.label);
        reported.push(items.length);
        resolved.push(items.filter(item => getStatus(item) === "resolved").length);
    });

    return { labels, reported, resolved };
}

function updateActivityChart(period = "6") {
    const data = getActivityData(period);
    const ctx = document.getElementById("activityChart");

    if (activityChart) activityChart.destroy();

    activityChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: "Reported",
                    data: data.reported,
                    borderColor: "#1762ff",
                    backgroundColor: "rgba(23,98,255,0.10)",
                    fill: true,
                    tension: 0.4,
                    pointRadius: 3
                },
                {
                    label: "Resolved",
                    data: data.resolved,
                    borderColor: "#10b981",
                    backgroundColor: "rgba(16,185,129,0.08)",
                    fill: false,
                    tension: 0.4,
                    pointRadius: 3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: "#edf2f8" }
                },
                x: { grid: { display: false } }
            }
        }
    });
}

/* ---------- notifications card (the bell panel is in shell.js) ---------- */

function renderNotificationCard(notifications) {
    const list = document.getElementById("recentNotifications");
    const unread = notifications.filter(item => !item.read).length;

    document.getElementById("newNotificationCount").textContent =
        unread + " new";

    if (!notifications.length) {
        list.innerHTML = '<p class="empty-notification">No recent updates.</p>';
        return;
    }

    list.innerHTML = "";

    notifications.slice(-3).reverse().forEach(item => {
        const entry = document.createElement("div");
        entry.className = "notification-item";
        entry.style.cursor = "pointer";
        entry.addEventListener("click", () => {
            SC.openNotificationDetails(item.id);
        });

        const icon = document.createElement("div");
        icon.className = "notification-icon green";
        icon.innerHTML = '<i data-lucide="bell"></i>';

        const content = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = item.title || "New update";

        const message = document.createElement("p");
        message.textContent = item.message || "";

        const time = document.createElement("small");
        time.textContent = SC.timeAgo(item.createdAt) || item.time || "";

        content.append(heading, message, time);
        entry.append(icon, content);
        list.appendChild(entry);
    });

    if (window.lucide) lucide.createIcons();
}

/* ---------- page events ---------- */

document.getElementById("periodSelect")
    .addEventListener("change", event => {
        updateActivityChart(event.target.value);
    });

document.getElementById("categoryMoreBtn").addEventListener("click", () => {
    document.getElementById("categoryHint").textContent =
        "Select a category in the legend or chart to filter recent reports.";
});

document.querySelectorAll(".stat-card[data-status]").forEach(card => {
    card.style.cursor = "pointer";

    card.addEventListener("click", function () {
        window.location.href =
            "complaints.html?status=" + encodeURIComponent(this.dataset.status);
    });
});

/* ---------- start ---------- */

showWelcome();
updateStatistics();
updateRecentReports();
updateCategoryChart();
updateActivityChart();
SC.onNotificationsChange(renderNotificationCard);

if (window.lucide) lucide.createIcons();
