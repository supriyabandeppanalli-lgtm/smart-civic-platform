
/* =========================================
   SMART CIVIC - COMPLAINTS.JS
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // GET HTML ELEMENTS
    // =====================================

    const complaintList = document.getElementById("complaintList");
    const complaintsCount = document.getElementById("complaintsCount");

    const complaintSearch = document.getElementById("complaintSearch");
    const sortComplaints = document.getElementById("sortComplaints");

    const statusFilters = document.querySelectorAll(".status-filter");

    const categoryFilter = document.getElementById("categoryFilter");
    const priorityFilter = document.getElementById("priorityFilter");

    const moreFiltersButton = document.getElementById("moreFiltersButton");
    const extraFilters = document.getElementById("extraFilters");

    const detailsEmptyState = document.getElementById("detailsEmptyState");
    const complaintDetailsContent = document.getElementById("complaintDetailsContent");

    const statusUpdateBox = document.getElementById("statusUpdateBox");
    const statusUpdateSelect = document.getElementById("statusUpdateSelect");
    const statusUpdateBtn = document.getElementById("statusUpdateBtn");

    // CITIZEN QUESTIONS & SOLUTIONS
    const citizenInputsList = document.getElementById("citizenInputsList");
    const citizenInputCount = document.getElementById("citizenInputCount");

    const toggleCitizenInput = document.getElementById("toggleCitizenInput");
    const citizenInputForm = document.getElementById("citizenInputForm");

    const citizenInputText = document.getElementById("citizenInputText");
    const submitCitizenInput = document.getElementById("submitCitizenInput");

    const CITIZEN_INPUTS_KEY = "smartCivicCitizenInputs";

    // TIME LIMITS (in minutes) - change these numbers as you like
    const EDIT_LIMIT_MINUTES = 30;             // Edit
    const DELETE_EVERYONE_LIMIT_MINUTES = 15;  // Delete for everyone
    // Delete for me: anytime (no limit)

    const STORAGE_KEY = "smartCivicReports";

    let complaints = [];
    let selectedComplaintId = "";

    const pageParams = new URLSearchParams(window.location.search);

    let activeStatus = pageParams.get("status") || "All";

    const requestedReportId = pageParams.get("reportId");


    // =====================================
    // DEPARTMENT DATA
    // =====================================

    const departmentData = {
        "Roads": "Roads and Infrastructure Department",
        "Water Supply": "Water Supply Department",
        "Electricity": "Electricity Department",
        "Waste Management": "Waste Management Department",
        "Public Safety": "Public Safety Department",
        "Environment": "Environment Department",
        "Other": "General Administration Department"
    };


    // =====================================
    // READ COMPLAINTS FROM LOCAL STORAGE
    // =====================================

    function loadComplaints() {

        try {

            const savedData = localStorage.getItem(STORAGE_KEY);

            complaints = savedData ? JSON.parse(savedData) : [];

            if (!Array.isArray(complaints)) {
                complaints = [];
            }

        } catch (error) {

            console.error("Unable to load complaints:", error);
            complaints = [];

        }

    }


    // =====================================
    // SAVE COMPLAINTS TO LOCAL STORAGE
    // =====================================

    function saveComplaints() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(complaints)
            );

            return true;

        } catch (error) {

            window.SmartCivic.toast("Unable to save complaint details.", "error");

            return false;

        }

    }


    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function getReportId(complaint) {

        return complaint.reportId ||
               complaint.id ||
               complaint.complaintId ||
               "";

    }


    function getPriority(complaint) {

        const priority = String(
            complaint.priority || "Normal"
        ).toLowerCase();

        if (priority === "high") return "High";

        if (priority === "low") return "Low";

        return "Normal";

    }


    function getStatus(complaint) {

        return complaint.status || "Pending";

    }


    function getProgress(complaint) {

        const status = getStatus(complaint);

        if (status === "Resolved") {
            return 100;
        }

        if (status === "In Progress") {
            return Math.max(1, Number(complaint.progress) || 62);
        }

        return Math.max(0, Number(complaint.progress) || 0);

    }


    function getDate(complaint) {

        if (!complaint.createdAt) {
            return new Date(0);
        }

        const date = new Date(complaint.createdAt);

        return isNaN(date.getTime()) ? new Date(0) : date;

    }


    function formatDate(dateValue) {

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    }


    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];

        });

    }


    function getCategoryClass(category) {

        const value = String(category || "").toLowerCase();

        if (value.includes("electric")) return "electricity";

        if (value.includes("waste")) return "waste";

        if (value.includes("environment")) return "environment";

        if (value.includes("water")) return "water";

        if (value.includes("safety")) return "safety";

        return "";

    }


    function getCategoryIcon(category) {

        const value = String(category || "").toLowerCase();

        if (value.includes("electric")) return "zap";

        if (value.includes("waste")) return "recycle";

        if (value.includes("environment")) return "trees";

        if (value.includes("water")) return "droplets";

        if (value.includes("safety")) return "shield-check";

        return "file-text";

    }


    function getStatusClass(status) {

        return String(status || "")
            .toLowerCase()
            .replace(/\s+/g, "-");

    }


    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }

    }


    // =====================================
    // UPDATE SIDEBAR COUNTS
    // =====================================

    function updateSidebarCounts() {

        const countElement =
            document.getElementById("sidebarComplaintCount");

        const resolvedElement =
            document.getElementById("communityResolved");

        if (countElement) {
            countElement.textContent = complaints.length;
        }

        if (resolvedElement) {

            const resolvedCount = complaints.filter(function (complaint) {
                return getStatus(complaint) === "Resolved";
            }).length;

            resolvedElement.textContent = resolvedCount;

        }

    }


    // =====================================
    // SORT COMPLAINTS
    // =====================================

    function sortComplaintData(data) {

        const sortValue = sortComplaints.value;

        const sortedData = [...data];

        if (sortValue === "newest") {

            sortedData.sort(function (a, b) {
                return getDate(b) - getDate(a);
            });

        }

        else if (sortValue === "oldest") {

            sortedData.sort(function (a, b) {
                return getDate(a) - getDate(b);
            });

        }

        else if (sortValue === "priority") {

            const priorityOrder = {
                "High": 1,
                "Normal": 2,
                "Low": 3
            };

            sortedData.sort(function (a, b) {

                const priorityA = priorityOrder[getPriority(a)];
                const priorityB = priorityOrder[getPriority(b)];

                if (priorityA !== priorityB) {
                    return priorityA - priorityB;
                }

                return getDate(b) - getDate(a);

            });

        }

        return sortedData;

    }


    // =====================================
    // FILTER COMPLAINTS
    // =====================================

    function getFilteredComplaints() {

        const searchText =
            complaintSearch.value.trim().toLowerCase();

        const selectedCategory = categoryFilter.value;
        const selectedPriority = priorityFilter.value;

        let filtered = complaints.filter(function (complaint) {

            const title = String(complaint.title || "").toLowerCase();

            const reportId = String(getReportId(complaint)).toLowerCase();

            const location = String(complaint.location || "").toLowerCase();

            const description =
                String(complaint.description || "").toLowerCase();

            const matchesSearch =
                !searchText ||
                title.includes(searchText) ||
                reportId.includes(searchText) ||
                location.includes(searchText) ||
                description.includes(searchText);

            const matchesStatus =
                activeStatus === "All" ||
                getStatus(complaint) === activeStatus;

            const matchesCategory =
                selectedCategory === "All" ||
                complaint.category === selectedCategory;

            const matchesPriority =
                selectedPriority === "All" ||
                getPriority(complaint) === selectedPriority;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesCategory &&
                matchesPriority
            );

        });

        return sortComplaintData(filtered);

    }


    // =====================================
    // DISPLAY COMPLAINT LIST
    // =====================================

    function renderComplaints() {

        const filteredComplaints = getFilteredComplaints();

        complaintsCount.textContent = filteredComplaints.length;

        if (filteredComplaints.length === 0) {

            complaintList.innerHTML = `
                <div class="complaints-empty-state">
                    <i data-lucide="file-text"></i>
                    <h3>No complaints found</h3>
                    <p>
                        No complaints match your search or selected filters.
                    </p>
                </div>
            `;

            refreshIcons();
            return;

        }


        complaintList.innerHTML = filteredComplaints.map(function (complaint) {

            const reportId = getReportId(complaint);

            const priority = getPriority(complaint);

            const status = getStatus(complaint);

            const progress = getProgress(complaint);

            const category = complaint.category || "Other";

            const department =
                complaint.department ||
                departmentData[category] ||
                "General Administration Department";

            const categoryClass = getCategoryClass(category);

            const selectedClass =
                selectedComplaintId === reportId ? "selected" : "";

            const progressClass =
                status === "Resolved" ? "resolved" : "";

            return `

                <div class="complaint-list-item ${selectedClass}"
                     data-report-id="${escapeHTML(reportId)}">

                    <div class="complaint-list-icon ${categoryClass}">
                        <i data-lucide="${getCategoryIcon(category)}"></i>
                    </div>

                    <div class="complaint-list-main">

                        <div class="complaint-list-top">

                            <div class="complaint-list-meta">

                                <span class="complaint-report-id">
                                    ${escapeHTML(reportId)}
                                </span>

                                <span class="priority-badge ${priority.toLowerCase()}">
                                    ${escapeHTML(priority)}
                                </span>

                            </div>

                            <span class="status-badge ${getStatusClass(status)}">
                                ${escapeHTML(status)}
                            </span>

                        </div>

                        <h3>${escapeHTML(complaint.title || "Untitled complaint")}</h3>

                        <div class="complaint-list-details">

                            <span>
                                <i data-lucide="map-pin"></i>
                                ${escapeHTML(complaint.location || "Location unavailable")}
                            </span>

                            <span>${escapeHTML(category)}</span>

                            <span>${formatDate(getDate(complaint))}</span>

                        </div>

                        <div class="complaint-progress-track">

                            <div class="complaint-progress-fill ${progressClass}"
                                 style="width: ${progress}%">
                            </div>

                        </div>

                    </div>

                    <i data-lucide="arrow-right"
                       class="complaint-list-arrow"></i>

                </div>

            `;

        }).join("");

        refreshIcons();

    }


    // =====================================
    // CITIZEN QUESTIONS & SUGGESTIONS
    // =====================================

    function getCitizenInputs() {

        try {

            const savedInputs =
                localStorage.getItem(CITIZEN_INPUTS_KEY);

            const inputs = savedInputs ? JSON.parse(savedInputs) : [];

            return Array.isArray(inputs) ? inputs : [];

        } catch (error) {

            console.error("Unable to load citizen inputs:", error);

            return [];

        }

    }


    // SHOW / HIDE CITIZEN INPUT FORM

    function selectCitizenInputType() {

        if (!citizenInputForm) return;

        citizenInputForm.hidden = !citizenInputForm.hidden;

        if (citizenInputForm.hidden && citizenInputText) {
            citizenInputText.value = "";
        }

    }


    // DISPLAY SUBMITTED QUESTIONS AND SUGGESTIONS

 
    function renderCitizenInputs(complaint) {

        if (!citizenInputsList) return;

        if (!complaint) {

            citizenInputsList.innerHTML = "";

            if (citizenInputCount) {
                citizenInputCount.textContent = "0";
            }

            return;
        }

        const reportId = getReportId(complaint);
        const savedInputs = getCitizenInputs();

        const complaintInputs = savedInputs.filter(function (input) {
            return input.complaintId === reportId && !isInputHiddenForMe(input);
        });

        if (citizenInputCount) {
            citizenInputCount.textContent = complaintInputs.length;
        }

        if (complaintInputs.length === 0) {

            citizenInputsList.innerHTML = `
                <p class="empty-input-message">
                    No questions or suggestions yet.
                </p>
            `;

            return;
        }

        citizenInputsList.innerHTML = complaintInputs.map(function (input) {

            const inputType = (input.type || "").toLowerCase();

            const typeClass =
                inputType === "question" ? "question" :
                inputType === "suggestion" ? "suggestion" :
                "general";

            const isEditing = editingInputId === input.id;

            const canManage = isInputOwner(input) && !input.deleted && !isEditing;

            let bodyHTML;

            if (input.deleted) {

                bodyHTML = `
                    <p class="citizen-input-message deleted-text">
                        This message was deleted.
                    </p>
                `;

            } else if (isEditing) {

                bodyHTML = `
                    <div class="item-edit-box">

                        <textarea rows="3" data-edit-input>${escapeHTML(input.content)}</textarea>

                        <div class="item-edit-actions">
                            <button type="button" data-input-action="cancel"
                                    data-id="${escapeHTML(input.id)}">Cancel</button>
                            <button type="button" class="primary" data-input-action="save"
                                    data-id="${escapeHTML(input.id)}">Save</button>
                        </div>

                    </div>
                `;

            } else {

                bodyHTML = `
                    <p class="citizen-input-message">
                        ${escapeHTML(input.content)}
                        ${input.edited ? '<span class="edited-label">Edited</span>' : ""}
                    </p>
                `;

            }

            const menuHTML = canManage ? `
                <div class="item-menu">

                    <button type="button" class="item-menu-btn"
                            data-menu-toggle title="Options">
                        <i data-lucide="more-vertical"></i>
                    </button>

                    <div class="item-menu-dropdown" hidden>

                        ${inputWithin(input, EDIT_LIMIT_MINUTES) ? `
                        <button type="button" data-input-action="edit"
                                data-id="${escapeHTML(input.id)}">
                            <i data-lucide="pencil"></i> Edit
                        </button>` : ""}

                        <button type="button" data-input-action="delete-me"
                                data-id="${escapeHTML(input.id)}">
                            <i data-lucide="eye-off"></i> Delete for me
                        </button>

                        ${inputWithin(input, DELETE_EVERYONE_LIMIT_MINUTES) ? `
                        <button type="button" class="danger" data-input-action="delete-all"
                                data-id="${escapeHTML(input.id)}">
                            <i data-lucide="trash-2"></i> Delete for everyone
                        </button>` : ""}

                    </div>

                </div>
            ` : "";

            return `
                <div class="citizen-input-item">

                    <div class="citizen-input-item-header">

                        <div class="citizen-input-user">

                            <span class="citizen-input-type ${typeClass}">
                                ${escapeHTML(input.type || "Citizen input")}
                            </span>

                            <strong>
                                ${escapeHTML(input.author || "Citizen")}
                            </strong>

                        </div>

                        <div class="citizen-input-right">

                            <small class="citizen-input-date">
                                ${formatDate(input.createdAt)}
                            </small>

                            ${menuHTML}

                        </div>

                    </div>

                    ${bodyHTML}

                </div>
            `;

        }).join("");

        refreshIcons();

    }


    // =====================================
    // EDIT / DELETE OWN QUESTION (three-dot menu)
    // =====================================

    let editingInputId = null;

    function isInputHiddenForMe(input) {

        return Array.isArray(input.hiddenFor) &&
            input.hiddenFor.includes(window.SmartCivic.getName());

    }

    // Is the item still inside the time limit?
    function inputWithin(input, minutes) {

        const created = new Date(input.createdAt).getTime();

        if (isNaN(created)) return false;

        return (Date.now() - created) <= minutes * 60 * 1000;

    }

    // Only the person who wrote it can edit / delete it
    function isInputOwner(input) {

        return String(input.author || "") === String(window.SmartCivic.getName());

    }

    function refreshCitizenInputs() {

        const current = complaints.find(function (item) {
            return getReportId(item) === selectedComplaintId;
        });

        renderCitizenInputs(current);

    }

    function closeAllMenus() {

        document.querySelectorAll(".item-menu-dropdown").forEach(function (menu) {
            menu.hidden = true;
        });

    }

    function handleInputAction(button) {

        const action = button.dataset.inputAction;
        const id = button.dataset.id;

        closeAllMenus();

        if (action === "edit") {

            const target = getCitizenInputs().find(function (entry) {
                return String(entry.id) === String(id);
            });

            if (!target || !inputWithin(target, EDIT_LIMIT_MINUTES)) {
                refreshCitizenInputs();
                window.SmartCivic.toast("Edit time is over (" + EDIT_LIMIT_MINUTES + " minutes).", "error");
                return;
            }

            editingInputId = id;
            refreshCitizenInputs();
            return;
        }

        if (action === "cancel") {
            editingInputId = null;
            refreshCitizenInputs();
            return;
        }

        const allInputs = getCitizenInputs();

        const input = allInputs.find(function (entry) {
            return String(entry.id) === String(id);
        });

        // Must exist, must be the owner, must not be deleted already
        if (!input || !isInputOwner(input) || input.deleted) return;

        if (action === "save") {

            if (!inputWithin(input, EDIT_LIMIT_MINUTES)) {
                editingInputId = null;
                refreshCitizenInputs();
                window.SmartCivic.toast("Edit time is over (" + EDIT_LIMIT_MINUTES + " minutes).", "error");
                return;
            }

            const newText = button.closest(".item-edit-box")
                .querySelector("[data-edit-input]").value.trim();

            if (!newText) {
                window.SmartCivic.toast("Please enter some text.", "error");
                return;
            }

            if (newText !== String(input.content || "")) {

                input.history = input.history || [];

                input.history.push({
                    action: "edited",
                    previousContent: input.content,
                    at: new Date().toISOString()
                });

                input.content = newText;
                input.edited = true;
                input.editedAt = new Date().toISOString();

                if (!saveAllInputs(allInputs)) return;

            }

            editingInputId = null;
            refreshCitizenInputs();
            return;

        }

        // Delete for me (anytime): hidden only for this user
        if (action === "delete-me") {

            input.hiddenFor = input.hiddenFor || [];

            const me = window.SmartCivic.getName();

            if (!input.hiddenFor.includes(me)) input.hiddenFor.push(me);

            if (!saveAllInputs(allInputs)) return;

            editingInputId = null;
            refreshCitizenInputs();

            window.SmartCivic.toast("Deleted for you.");
            return;

        }

        // Delete for everyone (within time limit, soft delete)
        if (action === "delete-all") {

            if (!inputWithin(input, DELETE_EVERYONE_LIMIT_MINUTES)) {
                refreshCitizenInputs();
                window.SmartCivic.toast(
                    "Delete for everyone time is over (" + DELETE_EVERYONE_LIMIT_MINUTES + " minutes).",
                    "error"
                );
                return;
            }

            input.history = input.history || [];

            input.history.push({
                action: "deleted",
                at: new Date().toISOString()
            });

            input.deleted = true;
            input.deletedAt = new Date().toISOString();

            if (!saveAllInputs(allInputs)) return;

            editingInputId = null;
            refreshCitizenInputs();

            window.SmartCivic.toast("Deleted for everyone.");

        }

    }

    function saveAllInputs(allInputs) {

        try {

            localStorage.setItem(
                CITIZEN_INPUTS_KEY,
                JSON.stringify(allInputs)
            );

            return true;

        } catch (error) {

            window.SmartCivic.toast("Unable to save the change. Please try again.", "error");
            return false;

        }

    }

    if (citizenInputsList) {

        citizenInputsList.addEventListener("click", function (event) {

            const toggle = event.target.closest("[data-menu-toggle]");

            if (toggle) {

                const dropdown = toggle.parentElement.querySelector(".item-menu-dropdown");
                const wasHidden = dropdown.hidden;

                closeAllMenus();
                dropdown.hidden = !wasHidden;
                return;

            }

            const button = event.target.closest("[data-input-action]");

            if (button) handleInputAction(button);

        });

    }

    document.addEventListener("click", function (event) {

        if (!event.target.closest(".item-menu")) closeAllMenus();

    });



    // =====================================
    // DISPLAY SELECTED COMPLAINT DETAILS
    // =====================================

    function showComplaintDetails(complaint) {

        if (!complaint) {

            detailsEmptyState.hidden = false;
            complaintDetailsContent.hidden = true;

            renderCitizenInputs(null);

            if (citizenInputForm) {
                citizenInputForm.hidden = true;
            }

            return;

        }

        detailsEmptyState.hidden = true;

        complaintDetailsContent.hidden = false;

        updateCitizenInputPermission();

        renderCitizenInputs(complaint);


        const status = getStatus(complaint);

        const priority = getPriority(complaint);

        const progress = getProgress(complaint);

        const category = complaint.category || "Other";

        const department =
            complaint.department ||
            departmentData[category] ||
            "General Administration Department";

        const reportId = getReportId(complaint);

        const location =
            complaint.location ||
            complaint.address ||
            "Location unavailable";


        // REPORT ID

        const reportIdElement =
            document.getElementById("detailsReportId");

        if (reportIdElement) {
            reportIdElement.textContent = reportId || "ID unavailable";
        }


        // TITLE AND DESCRIPTION

        document.getElementById("detailsTitle").textContent =
            complaint.title || "Untitled complaint";

        document.getElementById("detailsDescription").textContent =
            complaint.description || "No description provided.";


        // STATUS

        const statusElement =
            document.getElementById("detailsStatus");

        if (statusElement) {

            statusElement.textContent = status;

            statusElement.className =
                "details-status " + getStatusClass(status);

        }


        // PRIORITY

        const priorityElement =
            document.getElementById("detailsPriority");

        if (priorityElement) {

            priorityElement.textContent = priority;

            priorityElement.className =
                "details-priority " + priority.toLowerCase();

        }


        // CATEGORY

        const categoryElement =
            document.getElementById("detailsCategory");

        if (categoryElement) {
            categoryElement.textContent = category;
        }


        // DEPARTMENT

        const departmentElement =
            document.getElementById("detailsDepartment");

        if (departmentElement) {
            departmentElement.textContent = department;
        }


        // LOCATION

        const locationElement =
            document.getElementById("detailsLocation");

        if (locationElement) {
            locationElement.textContent = location;
        }


        // PROGRESS BAR

        const progressBar =
            document.getElementById("detailsProgressBar");

        if (progressBar) {

            progressBar.style.width = progress + "%";

            progressBar.classList.toggle(
                "resolved",
                status === "Resolved"
            );

        }

        const progressPercent =
            document.getElementById("detailsProgressPercent");

        if (progressPercent) {
            progressPercent.textContent = progress + "%";
        }


        // TIMELINE

        document.getElementById("timelineReportedDate").textContent =
            formatDate(getDate(complaint));

        document.getElementById("timelineDepartment").textContent =
            department;


        const workTitle =
            document.getElementById("timelineWorkTitle");

        const workDescription =
            document.getElementById("timelineWorkDescription");

        const resolvedItem =
            document.getElementById("timelineResolvedItem");

        const timelineItems =
            document.querySelectorAll(".resolution-timeline .timeline-item");


        timelineItems.forEach(function (item) {

            item.classList.remove("completed", "active");

        });


        if (status === "Pending") {

            workTitle.textContent = "Work in progress";

            workDescription.textContent = "Awaiting department action";

            timelineItems[0].classList.add("completed");

            timelineItems[1].classList.add("active");

            resolvedItem.hidden = true;

        }

        else if (status === "In Progress") {

            workTitle.textContent = "Work in progress";

            workDescription.textContent = progress + "% complete";

            timelineItems[0].classList.add("completed");

            timelineItems[1].classList.add("completed");

            timelineItems[2].classList.add("active");

            resolvedItem.hidden = true;

        }

        else if (status === "Resolved") {

            workTitle.textContent = "Resolved";

            workDescription.textContent = "100% complete";

            timelineItems[0].classList.add("completed");

            timelineItems[1].classList.add("completed");

            timelineItems[2].classList.add("completed");

            resolvedItem.hidden = false;

            document.getElementById("timelineResolvedDate").textContent =
                complaint.resolvedAt
                    ? formatDate(complaint.resolvedAt)
                    : "Issue resolved";

            resolvedItem.classList.add("completed");

        }


        // UPLOADED PHOTO

        const photoSection =
            document.getElementById("detailsPhotoSection");

        const photoImage =
            document.getElementById("detailsPhoto");

        if (photoSection && photoImage) {

            if (complaint.photo) {

                photoSection.hidden = false;

                photoImage.src = complaint.photo;

            } else {

                photoSection.hidden = true;

                photoImage.removeAttribute("src");

            }

        }


        // UPDATE STATUS (only for department / stakeholder roles)

        if (statusUpdateBox) {

            statusUpdateBox.hidden = window.SmartCivic.isCitizen();

            statusUpdateSelect.value = status;

        }

        refreshIcons();

    }


    // =====================================
    // SELECT COMPLAINT
    // =====================================

    function selectComplaint(reportId) {

        const complaint = complaints.find(function (item) {

            return getReportId(item) === reportId;

        });

        if (!complaint) return;

        selectedComplaintId = reportId;

        showComplaintDetails(complaint);

        renderComplaints();

    }


    // =====================================
    // CITIZEN INPUT BUTTON EVENTS
    // =====================================

    if (toggleCitizenInput) {

        toggleCitizenInput.addEventListener("click", function () {

            if (!window.SmartCivic.isCitizen()) return;

            selectCitizenInputType();

        });

    }


    const cancelCitizenInput = document.getElementById("cancelCitizenInput");

    if (cancelCitizenInput) {

        cancelCitizenInput.addEventListener("click", function () {

            citizenInputText.value = "";

            citizenInputForm.hidden = true;

        });

    }


    // =====================================
    // SUBMIT CITIZEN INPUT
    // =====================================

    if (submitCitizenInput) {

        submitCitizenInput.addEventListener("click", function () {

            if (!window.SmartCivic.isCitizen()) {

                window.SmartCivic.toast("Only citizens can submit questions or suggestions.", "error");

                return;

            }

            if (!selectedComplaintId) {

                window.SmartCivic.toast("Please select a complaint first.", "error");

                return;

            }

            const content = citizenInputText.value.trim();

            if (!content) {

                window.SmartCivic.toast("Please enter your question or suggestion.", "error");

                return;

            }

            const savedInputs = getCitizenInputs();

            savedInputs.push({

                id: "CI-" + Date.now(),

                complaintId: selectedComplaintId,

                type: "Suggestion / Question",

                author: window.SmartCivic.getName(),

                content: content,

                createdAt: new Date().toISOString()

            });


            try {

                localStorage.setItem(
                    CITIZEN_INPUTS_KEY,
                    JSON.stringify(savedInputs)
                );

            } catch (error) {

                window.SmartCivic.toast("Unable to save your input.", "error");

                return;

            }


            citizenInputText.value = "";

            if (citizenInputForm) {
                citizenInputForm.hidden = true;
            }


            const selectedComplaint = complaints.find(function (item) {

                return getReportId(item) === selectedComplaintId;

            });

            renderCitizenInputs(selectedComplaint);

            window.SmartCivic.toast("Your input has been submitted successfully.");

            window.SmartCivic.notify(
                "New citizen input",
                window.SmartCivic.getName() + " added a suggestion / question on " + selectedComplaintId,
                "info"
            );

        });

    }


    // =====================================
    // COMPLAINT LIST CLICK
    // =====================================

    complaintList.addEventListener("click", function (event) {

        const complaintItem =
            event.target.closest(".complaint-list-item");

        if (!complaintItem) return;

        const reportId = complaintItem.dataset.reportId;

        selectComplaint(reportId);

    });


    // =====================================
    // SEARCH
    // =====================================

    complaintSearch.addEventListener("input", function () {

        renderComplaints();

    });


    // =====================================
    // SORTING
    // =====================================

    sortComplaints.addEventListener("change", function () {

        renderComplaints();

    });


    // =====================================
    // STATUS FILTERS
    // =====================================

    statusFilters.forEach(function (button) {

        button.addEventListener("click", function () {

            statusFilters.forEach(function (item) {

                item.classList.remove("active");

            });

            button.classList.add("active");

            activeStatus = button.dataset.status;

            renderComplaints();

        });

    });


    // =====================================
    // CATEGORY AND PRIORITY FILTERS
    // =====================================

    categoryFilter.addEventListener("change", renderComplaints);

    priorityFilter.addEventListener("change", renderComplaints);


    // =====================================
    // MORE FILTERS
    // =====================================

    moreFiltersButton.addEventListener("click", function () {

        extraFilters.hidden = !extraFilters.hidden;

    });


    // =====================================
    // UPDATE COMPLAINT STATUS
    // =====================================

    if (statusUpdateBtn) {

        statusUpdateBtn.addEventListener("click", function () {

            if (window.SmartCivic.isCitizen() || !selectedComplaintId) return;

            const complaint = complaints.find(function (item) {

                return getReportId(item) === selectedComplaintId;

            });

            if (!complaint) return;

            const newStatus = statusUpdateSelect.value;

            if (getStatus(complaint) === newStatus) {

                window.SmartCivic.toast("Status is already " + newStatus + ".", "error");

                return;

            }

            complaint.status = newStatus;

            if (newStatus === "Resolved") {

                complaint.progress = 100;
                complaint.resolvedAt = new Date().toISOString();

            } else if (newStatus === "In Progress") {

                complaint.progress = Math.min(Number(complaint.progress) || 62, 99);
                delete complaint.resolvedAt;

            } else {

                complaint.progress = 0;
                delete complaint.resolvedAt;

            }

            if (!saveComplaints()) {
                return;
            }

            showComplaintDetails(complaint);

            renderComplaints();

            updateSidebarCounts();

            window.SmartCivic.toast("Status updated to " + newStatus + ".");

            window.SmartCivic.notify(
                "Complaint status updated",
                selectedComplaintId + " is now " + newStatus,
                newStatus === "Resolved" ? "success" : "info"
            );

        });

    }


    // =====================================
    // CITIZEN INPUT PERMISSION
    // =====================================

    function updateCitizenInputPermission() {

        const inputSection =
            document.querySelector(".add-citizen-input");

        if (inputSection) {

            inputSection.hidden = !window.SmartCivic.isCitizen();

        }

    }


    // =====================================
    // INITIAL SETUP
    // =====================================

    loadComplaints();

    updateCitizenInputPermission();

    updateSidebarCounts();

    // Highlight the status button that matches the page link (?status=...)
    statusFilters.forEach(function (button) {

        button.classList.toggle(
            "active",
            button.dataset.status === activeStatus
        );

    });

    renderComplaints();


    // Initially show empty state

    showComplaintDetails(null);


    // Automatically select report opened from Track My Report

    if (requestedReportId) {

        const requestedComplaint = complaints.find(function (complaint) {

            return getReportId(complaint) === requestedReportId;

        });

        if (requestedComplaint) {

            selectComplaint(requestedReportId);

        }

    }

    refreshIcons();

});
