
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
    const statusButtons = document.getElementById("statusButtons");
    const actionPanel = document.getElementById("actionPanel");
    const solutionArea = document.getElementById("solutionArea");
    const resolutionSteps = document.getElementById("resolutionSteps");
    const trackSection = document.getElementById("trackSection");
    const trackComplaintBtn = document.getElementById("trackComplaintBtn");
    const trackComplaintLabel = document.getElementById("trackComplaintLabel");
    const confirmOverlay = document.getElementById("confirmOverlay");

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
    let trackOpen = false;
    let openPanel = ""; // "", "solution" or "feedback"

    const pageParams = new URLSearchParams(window.location.search);

    let activeStatus = pageParams.get("status") || "All";

    const requestedReportId = pageParams.get("reportId");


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


    // =====================================
    // RESOLUTION STAGES (9 steps)
    // =====================================

    const STAGES = [
        { n: 1, title: "Report submitted" },
        { n: 2, title: "Problem selected" },
        { n: 3, title: "Draft created" },
        { n: 4, title: "Solution developed" },
        { n: 5, title: "Solution submitted" },
        { n: 6, title: "Under review" },
        { n: 7, title: "Approved" },
        { n: 8, title: "Needs improvement" },
        { n: 9, title: "Resolved" }
    ];

    function stageTitle(n) {
        return STAGES[n - 1].title;
    }

    function statusForStage(n) {
        if (n >= 9) return "Resolved";
        if (n >= 6) return "Final Verification";
        if (n >= 2) return "In Progress";
        return "Pending";
    }

    function getStage(complaint) {
        const saved = Number(complaint.stage);
        if (saved >= 1 && saved <= 9) return saved;
        // older complaints saved before stages existed
        if (complaint.status === "Resolved") return 9;
        if (complaint.status === "In Progress") return 2;
        if (complaint.status === "Final Verification") return 6;
        return 1;
    }

    function getStatus(complaint) {
        return statusForStage(getStage(complaint));
    }

    // citizen | academia | industry | government
    function getRoleGroup() {
        const role = String(window.SmartCivic.getRole() || "").trim().toLowerCase();
        if (role === "citizen") return "citizen";
        if (role === "government") return "government";
        if (role === "industry") return "industry";
        return "academia";
    }

    function isSolver() {
        const group = getRoleGroup();
        return group === "academia" || group === "industry";
    }

    function isGovernment() {
        return getRoleGroup() === "government";
    }

    function formatDateTime(value) {
        const date = new Date(value);
        if (isNaN(date.getTime())) return "";
        return date.toLocaleString("en-IN", {
            day: "numeric", month: "short", year: "numeric",
            hour: "numeric", minute: "2-digit"
        });
    }

    function getLog(complaint) {
        return Array.isArray(complaint.stageLog) ? complaint.stageLog : [];
    }

    function lastLogFor(complaint, n) {
        const log = getLog(complaint).filter(function (entry) {
            return entry.stage === n;
        });
        return log.length ? log[log.length - 1] : null;
    }

    function visitedStages(complaint) {
        const stage = getStage(complaint);
        const visited = new Set([1]);
        for (let n = 2; n <= Math.min(stage, 6); n++) visited.add(n);
        if (stage === 7 || stage === 9) visited.add(7);
        if (stage === 8) visited.add(8);
        if (stage === 9) visited.add(9);
        getLog(complaint).forEach(function (entry) { visited.add(entry.stage); });
        return visited;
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

            const category = complaint.category || "Other";

            const categoryClass = getCategoryClass(category);

            const selectedClass =
                selectedComplaintId === reportId ? "selected" : "";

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

        const category = complaint.category || "Other";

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


        // LOCATION

        const locationElement =
            document.getElementById("detailsLocation");

        if (locationElement) {
            locationElement.textContent = location;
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


        // TRACK COMPLAINT (status buttons + 9-step progress)

        renderTracking(complaint);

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

        if (selectedComplaintId !== reportId) {
            trackOpen = reportId === requestedReportId;
            openPanel = "";
        }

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

            window.SmartCivic.notifyEvent("citizenInput", selectedComplaintId);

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
    // TRACK COMPLAINT: STATUS BUTTONS + 9-STEP PROGRESS
    // =====================================

    function currentComplaint() {
        return complaints.find(function (item) {
            return getReportId(item) === selectedComplaintId;
        });
    }

    function setStage(complaint, n, extra) {

        // Resolved is permanent - nobody can change it afterwards
        if (getStage(complaint) === 9) return false;

        const now = new Date().toISOString();

        if (!Array.isArray(complaint.stageLog)) complaint.stageLog = [];

        complaint.stageLog.push(Object.assign({
            stage: n,
            at: now,
            by: window.SmartCivic.getName ? window.SmartCivic.getName() : "",
            role: window.SmartCivic.getRole()
        }, extra || {}));

        complaint.stage = n;
        complaint.status = statusForStage(n);

        if (n === 9) {
            complaint.resolvedAt = now;
        }

        delete complaint.progress;

        return true;
    }

    function commit(complaint, toastMessage, eventKey) {

        if (!saveComplaints()) return;

        openPanel = "";

        showComplaintDetails(complaint);
        renderComplaints();
        updateSidebarCounts();

        if (toastMessage) window.SmartCivic.toast(toastMessage);

        if (eventKey) {
            window.SmartCivic.notifyEvent(eventKey, getReportId(complaint));
        }
    }

    function denied(message) {
        window.SmartCivic.toast(message, "error");
    }


    // ---------- status buttons ----------

    function renderStatusButtons(complaint) {

        if (!statusUpdateBox) return;

        const stage = getStage(complaint);
        const group = getRoleGroup();

        statusUpdateBox.hidden = group === "citizen";

        if (group === "citizen") return;

        let buttons = [];
        let hint = "";

        if (isSolver()) {

            buttons = [
                { key: "pending", label: "Pending",
                  active: stage === 1, disabled: true },
                { key: "progress", label: "In Progress",
                  active: stage >= 2, disabled: stage !== 1 }
            ];

            hint = stage === 1
                ? "Click In Progress to start working on this problem. You cannot go back to Pending."
                : "";

        } else {

            buttons = [
                { key: "pending", label: "Pending",
                  active: stage < 6, disabled: true },
                { key: "verification", label: "Final verification",
                  active: stage >= 6, disabled: stage !== 5 }
            ];

            hint = stage < 5
                ? "Final verification opens after Academia / Industry submit a solution."
                : (stage === 5
                    ? "A solution is submitted. Click Final verification to start the review."
                    : "");
        }

        statusButtons.innerHTML = buttons.map(function (button) {
            return '<button type="button" class="status-seg-btn' +
                (button.active ? " active" : "") + '" data-key="' + button.key + '"' +
                (button.disabled ? " disabled" : "") + ">" + button.label + "</button>";
        }).join("") + (hint ? '<p class="status-hint">' + hint + "</p>" : "");

        renderActionPanel(complaint);
    }

    function renderActionPanel(complaint) {

        const stage = getStage(complaint);
        let html = "";

        if (stage === 9) {

            html = '<p class="locked-note">Resolved on ' +
                escapeHTML(formatDateTime(complaint.resolvedAt || (lastLogFor(complaint, 9) || {}).at)) +
                ". The status is now locked.</p>";

        } else if (isGovernment()) {

            if (stage === 6) {

                html = '<p class="status-hint">Click "Confirmation" in Resolution progress to approve the solution or ask for improvement.</p>';

            } else if (stage === 7) {

                html = '<button type="button" class="btn-resolve" data-act="resolve">Mark as Resolved</button>';

            } else if (stage === 8) {

                html = '<p class="status-hint">Waiting for Academia / Industry to resubmit the revised solution.</p>';
            }

        } else if (isSolver()) {

            if (openPanel === "solution" && (stage === 4 || stage === 8)) {

                const previous = complaint.solution ? complaint.solution.text : "";

                html =
                    '<div class="action-form">' +
                        '<label for="solutionText">' + (stage === 8 ? "Revised solution" : "Your solution") + "</label>" +
                        '<textarea id="solutionText" rows="5" placeholder="Describe your solution and how it can be implemented...">' +
                            escapeHTML(previous) + "</textarea>" +
                        '<div class="action-row">' +
                            '<button type="button" class="btn-light" data-act="solution-cancel">Cancel</button>' +
                            '<button type="button" class="btn-main" data-act="solution-submit">' +
                                (stage === 8 ? "Resubmit solution" : "Submit solution") + "</button>" +
                        "</div>" +
                    "</div>";

            } else if (stage === 8) {

                html =
                    '<p class="status-hint">Government requested improvements. Read the feedback below, then edit and resubmit your solution.</p>' +
                    '<button type="button" class="btn-main" data-act="edit-solution">Edit Solution</button>';

            } else if (stage === 4) {

                html = '<button type="button" class="btn-main" data-act="open-solution">Submit Solution</button>';

            } else if (stage >= 2 && stage <= 3) {

                html = '<p class="status-hint">Next step: click "' + stageTitle(stage + 1) +
                    '" in Resolution progress below.</p>';

            } else if (stage >= 5 && stage <= 7) {

                html = '<p class="status-hint">Waiting for Government. Steps 6 to 8 are updated by Government.</p>';
            }
        }

        actionPanel.innerHTML = html;
    }


    // ---------- solution + feedback cards ----------

    function renderSolutionArea(complaint) {

        if (!solutionArea) return;

        if (getRoleGroup() === "citizen") {
            solutionArea.innerHTML = "";
            return;
        }

        let html = "";

        if (complaint.solution && complaint.solution.text) {

            html +=
                '<div class="info-card">' +
                    "<h4>Submitted solution (version " + (complaint.solution.version || 1) + ")</h4>" +
                    "<p>" + escapeHTML(complaint.solution.text) + "</p>" +
                    "<small>" + escapeHTML(complaint.solution.by || "") +
                        (complaint.solution.at ? " · " + escapeHTML(formatDateTime(complaint.solution.at)) : "") +
                    "</small>" +
                "</div>";
        }

        const feedback = Array.isArray(complaint.feedback) ? complaint.feedback : [];

        if (feedback.length) {

            html +=
                '<div class="info-card warning">' +
                    "<h4>Government feedback</h4>" +
                    feedback.slice().reverse().map(function (item) {
                        return "<p>" + escapeHTML(item.text) + "</p><small>" +
                            escapeHTML(formatDateTime(item.at)) + "</small>";
                    }).join("") +
                "</div>";
        }

        solutionArea.innerHTML = html;
    }


    // ---------- 9-step resolution progress ----------

    function nextClickable(complaint, n) {

        const stage = getStage(complaint);

        if (stage === 9) return false;

        if (isSolver()) {
            if (stage === 8) return n === 5;
            return stage <= 4 && n === stage + 1 && n <= 5;
        }

        if (isGovernment()) {
            if (stage === 5) return n === 6;
            if (stage === 6) return n === 7;
            if (stage === 7) return n === 9;
        }

        return false;
    }

    function stepNote(complaint, n, done) {

        if (!done) return "Waiting";

        if (n === 1) {
            return formatDateTime(getDate(complaint)) || "Report submitted";
        }

        const entry = lastLogFor(complaint, n);
        let note = entry ? formatDateTime(entry.at) : "Completed";

        if (n === 5 && complaint.resubmissions) {
            note += " · Resubmitted " + complaint.resubmissions + "x";
        }

        if (n === 9) {
            const when = complaint.resolvedAt || (entry && entry.at);
            note = "Resolved on " + formatDateTime(when);
        }

        return note;
    }

    function renderSteps(complaint) {

        const stage = getStage(complaint);
        const visited = visitedStages(complaint);

        // 8 steps shown. "Confirmation" covers Approved / Needs improvement.
        const shown = [1, 2, 3, 4, 5, 6, 7, 9];

        resolutionSteps.innerHTML = shown.map(function (n, index) {

            let title = stageTitle(n);
            let done = visited.has(n);
            let current = n === stage && stage < 9;
            let warning = false;
            let note = "";

            if (n === 7) {

                title = "Confirmation";
                done = stage >= 7;
                current = stage === 7 || stage === 8;
                warning = stage === 8;

                if (done) {
                    const result = stage === 8 ? "Needs improvement" : "Approved";
                    const entry = lastLogFor(complaint, stage === 8 ? 8 : 7);
                    note = result + (entry ? " · " + formatDateTime(entry.at) : "");
                }

            } else {

                note = stepNote(complaint, n, done);
            }

            const clickable = nextClickable(complaint, n);

            let inline = "";

            if (n === 7 && isGovernment() && stage === 6) {

                if (openPanel === "feedback") {

                    inline =
                        '<div class="step-actions action-form">' +
                            '<label for="feedbackText">Reason for improvement</label>' +
                            '<textarea id="feedbackText" rows="4" placeholder="Please provide more technical details and explain the practical implementation of the proposed solution."></textarea>' +
                            '<div class="action-row">' +
                                '<button type="button" class="btn-light" data-act="feedback-cancel">Cancel</button>' +
                                '<button type="button" class="btn-main" data-act="feedback-submit">Submit feedback</button>' +
                            "</div>" +
                        "</div>";

                } else if (openPanel === "decision") {

                    inline =
                        '<div class="step-actions">' +
                            '<div class="action-row">' +
                                '<button type="button" class="btn-approve" data-act="approve">Approved</button>' +
                                '<button type="button" class="btn-improve" data-act="improve">Needs Improvement</button>' +
                            "</div>" +
                        "</div>";
                }
            }

            const classes = ["timeline-item"];

            if (done) classes.push("completed");
            if (current) classes.push(warning ? "warning" : "active");
            if (clickable) classes.push("clickable");

            if (!done && !note) note = "Waiting";

            if (clickable && !done) note = "Click to update";

            return '<div class="' + classes.join(" ") + '" data-step="' + n + '">' +
                '<span class="timeline-dot"></span>' +
                "<div><h4>" + (index + 1) + ") " + title + "</h4><p>" + escapeHTML(note) + "</p>" + inline + "</div>" +
                "</div>";

        }).join("");
    }

    function renderTracking(complaint) {

        trackSection.hidden = !trackOpen;

        trackComplaintBtn.classList.toggle("open", trackOpen);
        trackComplaintLabel.textContent = trackOpen ? "Hide tracking" : "Track Complaint";

        renderStatusButtons(complaint);
        renderSolutionArea(complaint);
        renderSteps(complaint);
    }


    // ---------- actions ----------

    function advanceSolver(complaint, n) {

        if (!setStage(complaint, n)) return;

        commit(complaint,
            '"' + stageTitle(n) + '" updated.',
            "progressUpdated");
    }

    function submitSolution(complaint) {

        const box = document.getElementById("solutionText");
        const text = box ? box.value.trim() : "";

        if (!text) {
            denied("Please write your solution before submitting.");
            return;
        }

        const stage = getStage(complaint);
        const id = getReportId(complaint);

        const previous = complaint.solution;

        complaint.solution = {
            text: text,
            version: previous ? (previous.version || 1) + 1 : 1,
            by: window.SmartCivic.getName ? window.SmartCivic.getName() : "",
            at: new Date().toISOString()
        };

        if (stage === 8) {

            complaint.resubmissions = (complaint.resubmissions || 0) + 1;

            setStage(complaint, 5, { resubmitted: true });
            setStage(complaint, 6, { resubmitted: true });

            commit(complaint, "Revised solution resubmitted.",
                "solutionResubmitted");

        } else if (stage === 4) {

            setStage(complaint, 5);

            commit(complaint, "Solution submitted.",
                "solutionSubmitted");
        }
    }

    function handleAction(act) {

        const complaint = currentComplaint();

        if (!complaint) return;

        const stage = getStage(complaint);

        if (stage === 9) {
            denied("This problem is already Resolved and cannot be changed.");
            return;
        }

        const id = getReportId(complaint);

        if (act === "open-solution" || act === "edit-solution") {
            if (!isSolver() || (stage !== 4 && stage !== 8)) return;
            openPanel = "solution";
            renderTracking(complaint);
            return;
        }

        if (act === "solution-cancel" || act === "feedback-cancel") {
            openPanel = act === "feedback-cancel" ? "decision" : "";
            renderTracking(complaint);
            return;
        }

        if (act === "solution-submit") {
            if (isSolver()) submitSolution(complaint);
            return;
        }

        // everything below is Government only
        if (!isGovernment()) return;

        if (act === "approve" && stage === 6) {

            setStage(complaint, 7);

            commit(complaint, "Solution approved.",
                "solutionApproved");

        } else if (act === "improve" && stage === 6) {

            openPanel = "feedback";
            renderTracking(complaint);

        } else if (act === "feedback-submit" && stage === 6) {

            const box = document.getElementById("feedbackText");
            const text = box ? box.value.trim() : "";

            if (!text) {
                denied("Please enter the reason for improvement.");
                return;
            }

            if (!Array.isArray(complaint.feedback)) complaint.feedback = [];

            complaint.feedback.push({
                text: text,
                at: new Date().toISOString(),
                by: window.SmartCivic.getName ? window.SmartCivic.getName() : ""
            });

            setStage(complaint, 8);

            commit(complaint, "Feedback sent to Academia / Industry.",
                "needsImprovement");

        } else if (act === "resolve" && stage === 7) {

            confirmOverlay.hidden = false;
        }
    }

    function handleStepClick(n) {

        const complaint = currentComplaint();

        if (!complaint || getRoleGroup() === "citizen") return;

        const stage = getStage(complaint);

        if (stage === 9) {
            denied("This problem is already Resolved and cannot be changed.");
            return;
        }

        if (isSolver()) {

            if (n >= 6) { denied("Steps 6 to 8 are updated by Government only."); return; }
            if (n === 1) { denied("The report is already submitted."); return; }

            if (stage === 8 && n === 5) { handleAction("edit-solution"); return; }

            if (n <= stage) { denied("This step is already completed."); return; }

            if (n > stage + 1) {
                denied('Please complete "' + stageTitle(stage + 1) + '" first.');
                return;
            }

            if (n === 5) { handleAction("open-solution"); return; }

            advanceSolver(complaint, n);
            return;
        }

        // Government
        if (n <= 5) { denied("Steps 1 to 5 are updated by Academia and Industry."); return; }

        if (stage < 5) { denied("Wait until the solution is submitted."); return; }

        if (stage === 8) { denied("Waiting for the revised solution."); return; }

        if (n === 6) {
            if (stage === 5) startReview(complaint);
            else denied("This step is already completed.");
            return;
        }

        if (stage < 6) { denied('Start "Under review" first.'); return; }

        if (n === 7) {
            if (stage === 6) {
                openPanel = "decision";
                renderTracking(complaint);
            } else {
                denied("The confirmation decision is already made.");
            }
            return;
        }

        if (n === 9) {
            if (stage === 7) handleAction("resolve");
            else denied("Approve the solution first.");
        }
    }

    function startReview(complaint) {

        if (!isGovernment() || getStage(complaint) !== 5) return;

        setStage(complaint, 6);

        commit(complaint, "Final verification started.",
            "reviewStarted");
    }

    function resolveNow() {

        const complaint = currentComplaint();

        confirmOverlay.hidden = true;

        if (!complaint || !isGovernment() || getStage(complaint) !== 7) return;

        if (!setStage(complaint, 9)) return;

        commit(complaint, "Problem marked as Resolved.",
            "problemResolved");
    }

    if (statusButtons) {
        statusButtons.addEventListener("click", function (event) {

            const button = event.target.closest(".status-seg-btn");

            if (!button || button.disabled) return;

            const complaint = currentComplaint();

            if (!complaint) return;

            if (button.dataset.key === "progress" && isSolver() && getStage(complaint) === 1) {
                advanceSolver(complaint, 2);
            }

            if (button.dataset.key === "verification") {
                startReview(complaint);
            }
        });
    }

    if (actionPanel) {
        actionPanel.addEventListener("click", function (event) {
            const button = event.target.closest("[data-act]");
            if (button) handleAction(button.dataset.act);
        });
    }

    if (resolutionSteps) {
        resolutionSteps.addEventListener("click", function (event) {
            const actionButton = event.target.closest("[data-act]");

            if (actionButton) {
                handleAction(actionButton.dataset.act);
                return;
            }

            if (event.target.closest(".step-actions")) return;

            const item = event.target.closest(".timeline-item");
            if (item) handleStepClick(Number(item.dataset.step));
        });
    }

    if (trackComplaintBtn) {
        trackComplaintBtn.addEventListener("click", function () {
            const complaint = currentComplaint();
            if (!complaint) return;
            trackOpen = !trackOpen;
            renderTracking(complaint);
            refreshIcons();
        });
    }

    document.getElementById("confirmYes").addEventListener("click", resolveNow);
    document.getElementById("confirmNo").addEventListener("click", function () {
        confirmOverlay.hidden = true;
    });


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
