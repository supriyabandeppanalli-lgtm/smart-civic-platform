
/* =========================================
   SMART CIVIC - COLLABORATION JS
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // =====================================
    // STORAGE KEYS
    // =====================================

    const REPORTS_KEY = "smartCivicReports";
    const CITIZEN_INPUTS_KEY = "smartCivicCitizenInputs";
    const MESSAGES_KEY = "smartCivicCollaborationMessages";

    // =====================================
    // TIME LIMITS (in minutes) - change these numbers as you like
    // =====================================

    const EDIT_LIMIT_MINUTES = 30;             // Edit message
    const DELETE_EVERYONE_LIMIT_MINUTES = 15;  // Delete for everyone
    // Delete for me: anytime (no limit)


    // =====================================
    // GET HTML ELEMENTS
    // =====================================

    const discussionList = document.getElementById("discussionList");
    const discussionSearch = document.getElementById("discussionSearch");
    const discussionCount = document.getElementById("discussionCount");

    const conversationEmpty = document.getElementById("conversationEmpty");
    const conversationContent = document.getElementById("conversationContent");

    const selectedReportTitle = document.getElementById("selectedReportTitle");
    const selectedReportId = document.getElementById("selectedReportId");
    const selectedLocation = document.getElementById("selectedLocation");
    const selectedPriority = document.getElementById("selectedPriority");

    const participantCount = document.getElementById("participantCount");
    const onlineCount = document.getElementById("onlineCount");

    const citizenInputsList = document.getElementById("collabCitizenInputs");
    const citizenInputCount = document.getElementById("collabCitizenInputCount");

    const conversationMessages = document.getElementById("conversationMessages");
    const messageComposer = document.getElementById("messageComposer");
    const citizenMessageNotice = document.getElementById("citizenMessageNotice");

    const messageInput = document.getElementById("messageInput");
    const sendMessageBtn = document.getElementById("sendMessageBtn");
    const messageAttachment = document.getElementById("messageAttachment");
    const attachmentName = document.getElementById("attachmentName");

    const contextLocationName = document.getElementById("contextLocationName");
    const locationMap = document.getElementById("locationMap");
    const openLocationBtn = document.getElementById("openLocationBtn");

    const contextStatus = document.getElementById("contextStatus");
    const contextProgressText = document.getElementById("contextProgressText");
    const contextProgressBar = document.getElementById("contextProgressBar");
    const assignedTeam = document.getElementById("assignedTeam");
    const stakeholderList = document.getElementById("stakeholderList");

    const viewReportBtn = document.getElementById("viewReportBtn");
    const reportModal = document.getElementById("reportModal");
    const closeReportModal = document.getElementById("closeReportModal");
    const reportModalDetails = document.getElementById("reportModalDetails");


    // =====================================
    // USER DETAILS
    // =====================================

    const userName = window.SmartCivic.getName();
    const userRole = window.SmartCivic.getRole();

    const isCitizen = window.SmartCivic.isCitizen();


    // =====================================
    // APPLICATION DATA
    // =====================================

    let complaints = [];
    let selectedComplaint = null;
    let collaborationMessages = [];

    function readStorage(key) {

        try {

            const data = JSON.parse(
                localStorage.getItem(key) || "[]"
            );

            return Array.isArray(data) ? data : [];

        } catch (error) {

            console.error("Unable to read storage:", error);
            return [];

        }

    }

    function loadData() {

        complaints = readStorage(REPORTS_KEY);

        collaborationMessages = readStorage(MESSAGES_KEY);

    }

    function saveMessages() {

        try {

            localStorage.setItem(
                MESSAGES_KEY,
                JSON.stringify(collaborationMessages)
            );

            return true;

        } catch (error) {

            window.SmartCivic.toast("Unable to save the message. Please try again.", "error");
            return false;

        }

    }


    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function getReportId(report) {

        return String(
            report.reportId || report.id || ""
        );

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

    function formatDate(dateValue) {

        if (!dateValue) return "";

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    }

    function formatTime(dateValue) {

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit"
        });

    }

    function getStatusClass(status) {

        return String(status || "Pending")
            .toLowerCase()
            .replace(/\s+/g, "-");

    }

    function getInitials(name) {

        return String(name || "U")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(function (word) {
                return word.charAt(0);
            })
            .join("")
            .toUpperCase();

    }

    // "Delete for me" hides the item only for the person who deleted it
    function isHiddenForMe(item) {

        return Array.isArray(item.hiddenFor) &&
            item.hiddenFor.includes(userName);

    }

    // Is the item still inside the time limit?
    function withinMinutes(item, minutes) {

        const created = new Date(item.createdAt).getTime();

        if (isNaN(created)) return false;

        return (Date.now() - created) <= minutes * 60 * 1000;

    }

    function getReportMessages(reportId) {

        return collaborationMessages.filter(function (message) {

            return String(message.reportId) === String(reportId) &&
                !isHiddenForMe(message);

        });

    }


    // =====================================
    // RENDER DISCUSSION LIST
    // =====================================

    function renderDiscussions(searchText = "") {

        const search = searchText.trim().toLowerCase();

        const filteredReports = complaints.filter(function (report) {

            const reportId = getReportId(report).toLowerCase();

            const title = String(report.title || "").toLowerCase();

            const location = String(report.location || "").toLowerCase();

            return (
                reportId.includes(search) ||
                title.includes(search) ||
                location.includes(search)
            );

        });

        discussionCount.textContent = filteredReports.length;

        if (filteredReports.length === 0) {

            discussionList.innerHTML = `
                <p class="discussion-empty">
                    No discussions found.
                </p>
            `;

            return;

        }

        discussionList.innerHTML = filteredReports.map(function (report) {

            const reportId = getReportId(report);

            const messages = getReportMessages(reportId);

            const last = messages[messages.length - 1];

            const lastMessage = last
                ? (last.deleted ? "This message was deleted" : last.content)
                : "No messages yet.";

            const isActive = selectedComplaint &&
                getReportId(selectedComplaint) === reportId;

            return `
                <div
                    class="discussion-item ${isActive ? "active" : ""}"
                    data-report-id="${escapeHTML(reportId)}"
                    tabindex="0"
                    role="button"
                >

                    <div class="discussion-item-top">

                        <span class="discussion-item-id">
                            ${escapeHTML(reportId)}
                        </span>

                        <span class="discussion-item-count">
                            ${messages.length} messages
                        </span>

                    </div>

                    <h3>
                        ${escapeHTML(report.title || "Untitled report")}
                    </h3>

                    <p>
                        ${escapeHTML(lastMessage)}
                    </p>

                </div>
            `;

        }).join("");

    }


    // =====================================
    // SELECT DISCUSSION
    // =====================================

    function selectDiscussion(reportId) {

        selectedComplaint = complaints.find(function (report) {

            return getReportId(report) === reportId;

        });

        if (!selectedComplaint) return;

        conversationEmpty.hidden = true;
        conversationContent.hidden = false;

        renderSelectedReport();

        renderDiscussions(discussionSearch.value);

    }


    // =====================================
    // SELECTED REPORT INFORMATION
    // =====================================

    function renderSelectedReport() {

        if (!selectedComplaint) return;

        const report = selectedComplaint;

        const reportId = getReportId(report);

        selectedReportTitle.textContent =
            report.title || "Untitled report";

        selectedReportId.textContent =
            "Report ID: " + reportId;

        selectedLocation.textContent =
            report.location || "Location unavailable";

        selectedPriority.textContent =
            report.priority || "Normal";

        selectedPriority.className =
            "priority-label " +
            String(report.priority || "Normal").toLowerCase();


        // PARTICIPANTS

        renderParticipants(reportId);


        // CITIZEN QUESTIONS AND SUGGESTIONS

        renderCitizenInputs(reportId);


        // MESSAGES

        renderMessages(reportId);


        // ROLE PERMISSION

        if (isCitizen) {

            messageComposer.hidden = true;
            citizenMessageNotice.hidden = false;

        } else {

            messageComposer.hidden = false;
            citizenMessageNotice.hidden = true;

        }


        // ISSUE CONTEXT

        renderIssueContext(report);

    }


    // =====================================
    // PARTICIPANTS
    // =====================================

    function renderParticipants(reportId) {

        const messages = getReportMessages(reportId);

        const participants = new Set();

        messages.forEach(function (message) {

            if (message.author) {
                participants.add(message.author);
            }

        });

        // Include the current user only if they have participated.
        const totalParticipants = participants.size;

        participantCount.textContent = totalParticipants;

        // This frontend demo does not have real online-presence tracking.
        onlineCount.textContent = "—";

    }


    // =====================================
    // CITIZEN INPUTS
    // =====================================

    // Which item is being edited right now: "input:CI-123" or "msg:MSG-123"
    let editingKey = null;

    function saveCitizenInputs(allInputs) {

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

    // Only the person who wrote it can edit / delete it
    function isOwner(item) {

        return String(item.author || "") === String(userName);

    }

    function menuHTML(kind, item) {

        const id = escapeHTML(item.id);

        // Edit only within the edit time limit
        const editButton = withinMinutes(item, EDIT_LIMIT_MINUTES)
            ? `
                <button type="button" data-action="edit"
                        data-kind="${kind}" data-id="${id}">
                    <i data-lucide="pencil"></i> Edit
                </button>
            `
            : "";

        // Delete for everyone only within its time limit
        const deleteEveryoneButton = withinMinutes(item, DELETE_EVERYONE_LIMIT_MINUTES)
            ? `
                <button type="button" data-action="delete-all"
                        class="danger"
                        data-kind="${kind}" data-id="${id}">
                    <i data-lucide="trash-2"></i> Delete for everyone
                </button>
            `
            : "";

        return `
            <div class="item-menu">

                <button type="button" class="item-menu-btn"
                        data-menu-toggle title="Options">
                    <i data-lucide="more-vertical"></i>
                </button>

                <div class="item-menu-dropdown" hidden>

                    ${editButton}

                    <button type="button" data-action="delete-me"
                            data-kind="${kind}" data-id="${id}">
                        <i data-lucide="eye-off"></i> Delete for me
                    </button>

                    ${deleteEveryoneButton}

                </div>

            </div>
        `;

    }

    // Text area shown while editing
    function editBoxHTML(kind, id, text) {

        return `
            <div class="item-edit-box">

                <textarea rows="3" data-edit-input>${escapeHTML(text)}</textarea>

                <div class="item-edit-actions">

                    <button type="button" data-action="cancel"
                            data-kind="${kind}" data-id="${escapeHTML(id)}">
                        Cancel
                    </button>

                    <button type="button" data-action="save" class="primary"
                            data-kind="${kind}" data-id="${escapeHTML(id)}">
                        Save
                    </button>

                </div>

            </div>
        `;

    }

    function renderCitizenInputs(reportId) {

        const allInputs = readStorage(CITIZEN_INPUTS_KEY);

        const reportInputs = allInputs.filter(function (input) {

            return String(input.complaintId) === String(reportId) &&
                !isHiddenForMe(input);

        });

        citizenInputCount.textContent = reportInputs.length;

        if (reportInputs.length === 0) {

            citizenInputsList.innerHTML = `
                <p>No questions or suggestions yet.</p>
            `;

            return;

        }

        citizenInputsList.innerHTML = reportInputs.map(function (input) {

            const isEditing = editingKey === "input:" + input.id;

            const canManage = isOwner(input) && !input.deleted && !isEditing;

            let bodyHTML;

            if (input.deleted) {

                bodyHTML = `
                    <p class="deleted-text">
                        This message was deleted.
                    </p>
                `;

            } else if (isEditing) {

                bodyHTML = editBoxHTML("input", input.id, input.content);

            } else {

                bodyHTML = `
                    <p>
                        ${escapeHTML(input.content)}
                        ${input.edited ? '<span class="edited-label">Edited</span>' : ""}
                    </p>
                `;

            }

            return `
                <article class="collab-citizen-card">

                    <div class="collab-citizen-card-header">

                        <strong>
                            ${escapeHTML(input.type || "Question / Suggestion")}
                        </strong>

                        <small>
                            ${escapeHTML(input.author || "Citizen")}
                        </small>

                        ${canManage ? menuHTML("input", input) : ""}

                    </div>

                    ${bodyHTML}

                    <small>
                        ${escapeHTML(formatDate(input.createdAt))}
                    </small>

                </article>
            `;

        }).join("");

        refreshIcons();

    }


    // =====================================
    // RENDER CONVERSATION MESSAGES
    // =====================================

    function renderMessages(reportId) {

        const messages = getReportMessages(reportId);

        if (messages.length === 0) {

            conversationMessages.innerHTML = `
                <p class="message-empty">
                    No messages yet. Start the discussion.
                </p>
            `;

            renderParticipants(reportId);

            return;

        }

        conversationMessages.innerHTML = messages.map(function (message) {

            const role = message.role || "Stakeholder";

            const isEditing = editingKey === "msg:" + message.id;

            const canManage = isOwner(message) && !message.deleted && !isEditing;

            const attachmentHTML = (message.attachmentName && !message.deleted)
                ? `
                    <div class="message-attachment">
                        <i data-lucide="paperclip"></i>
                        ${escapeHTML(message.attachmentName)}
                    </div>
                `
                : "";

            let bubbleHTML;

            if (message.deleted) {

                bubbleHTML = `
                    <div class="message-bubble deleted-text">
                        This message was deleted
                    </div>
                `;

            } else if (isEditing) {

                bubbleHTML = editBoxHTML("msg", message.id, message.content);

            } else {

                bubbleHTML = `
                    <div class="message-bubble">
                        ${escapeHTML(message.content)}
                        ${message.edited ? '<span class="edited-label">Edited</span>' : ""}
                    </div>
                `;

            }

            return `
                <article class="message-item">

                    <div class="message-avatar">
                        ${escapeHTML(getInitials(message.author))}
                    </div>

                    <div class="message-content">

                        <div class="message-header">

                            <strong>
                                ${escapeHTML(message.author)}
                            </strong>

                            <span class="message-role">
                                ${escapeHTML(role)}
                            </span>

                            <span class="message-time">
                                ${escapeHTML(formatTime(message.createdAt))}
                            </span>

                            ${canManage ? menuHTML("msg", message) : ""}

                        </div>

                        ${bubbleHTML}

                        ${attachmentHTML}

                    </div>

                </article>
            `;

        }).join("");

        renderParticipants(reportId);

        refreshIcons();

    }


    // =====================================
    // EDIT / DELETE (three-dot menu)
    // =====================================

    function refreshCurrentReport() {

        const reportId = getReportId(selectedComplaint);

        renderCitizenInputs(reportId);
        renderMessages(reportId);
        renderDiscussions(discussionSearch.value);

    }

    function handleItemAction(button) {

        const action = button.dataset.action;
        const kind = button.dataset.kind;
        const id = button.dataset.id;

        const key = kind + ":" + id;

        const label = kind === "input" ? "question" : "message";

        closeAllMenus();

        // ----- Edit: open the edit box -----
        if (action === "edit") {

            if (!isEditAllowedNow(kind, id)) return;

            editingKey = key;
            refreshCurrentReport();
            return;

        }

        // ----- Cancel -----
        if (action === "cancel") {

            editingKey = null;
            refreshCurrentReport();
            return;

        }

        // Find the item in storage
        let allItems = kind === "input"
            ? readStorage(CITIZEN_INPUTS_KEY)
            : collaborationMessages;

        const item = allItems.find(function (entry) {
            return String(entry.id) === String(id);
        });

        // Safety checks: must exist, must be the owner, must not be deleted
        if (!item || !isOwner(item) || item.deleted) return;

        // ----- Save edit -----
        if (action === "save") {

            if (!withinMinutes(item, EDIT_LIMIT_MINUTES)) {

                editingKey = null;
                refreshCurrentReport();
                window.SmartCivic.toast("Edit time is over (" + EDIT_LIMIT_MINUTES + " minutes).", "error");
                return;

            }

            const box = button.closest(".item-edit-box");
            const newText = box.querySelector("[data-edit-input]").value.trim();

            if (!newText && !item.attachmentName) {

                window.SmartCivic.toast("Please enter some text.", "error");
                return;

            }

            if (newText !== String(item.content || "")) {

                item.history = item.history || [];

                item.history.push({
                    action: "edited",
                    previousContent: item.content,
                    at: new Date().toISOString()
                });

                item.content = newText;
                item.edited = true;
                item.editedAt = new Date().toISOString();

                const saved = kind === "input"
                    ? saveCitizenInputs(allItems)
                    : saveMessages();

                if (!saved) return;

            }

            editingKey = null;
            refreshCurrentReport();
            return;

        }

        // ----- Delete for me (anytime): hidden only for this user -----
        if (action === "delete-me") {

            item.hiddenFor = item.hiddenFor || [];

            if (!item.hiddenFor.includes(userName)) {
                item.hiddenFor.push(userName);
            }

            const saved = kind === "input"
                ? saveCitizenInputs(allItems)
                : saveMessages();

            if (!saved) return;

            editingKey = null;
            refreshCurrentReport();

            window.SmartCivic.toast("Deleted for you.");
            return;

        }

        // ----- Delete for everyone (within time limit, soft delete) -----
        if (action === "delete-all") {

            if (!withinMinutes(item, DELETE_EVERYONE_LIMIT_MINUTES)) {

                refreshCurrentReport();
                window.SmartCivic.toast(
                    "Delete for everyone time is over (" + DELETE_EVERYONE_LIMIT_MINUTES + " minutes).",
                    "error"
                );
                return;

            }

            item.history = item.history || [];

            item.history.push({
                action: "deleted",
                at: new Date().toISOString()
            });

            item.deleted = true;
            item.deletedAt = new Date().toISOString();

            const saved = kind === "input"
                ? saveCitizenInputs(allItems)
                : saveMessages();

            if (!saved) return;

            editingKey = null;
            refreshCurrentReport();

            window.SmartCivic.toast("Deleted for everyone.");

        }

    }

    // Check the edit time limit when Edit is clicked
    function isEditAllowedNow(kind, id) {

        const list = kind === "input"
            ? readStorage(CITIZEN_INPUTS_KEY)
            : collaborationMessages;

        const item = list.find(function (entry) {
            return String(entry.id) === String(id);
        });

        if (item && withinMinutes(item, EDIT_LIMIT_MINUTES)) return true;

        refreshCurrentReport();
        window.SmartCivic.toast("Edit time is over (" + EDIT_LIMIT_MINUTES + " minutes).", "error");
        return false;

    }

    function handleMenuClick(event) {

        // Open / close the three-dot menu
        const toggle = event.target.closest("[data-menu-toggle]");

        if (toggle) {

            const dropdown = toggle.parentElement.querySelector(".item-menu-dropdown");
            const wasHidden = dropdown.hidden;

            closeAllMenus();
            dropdown.hidden = !wasHidden;
            return;

        }

        const button = event.target.closest("[data-action]");

        if (button) handleItemAction(button);

    }

    function closeAllMenus() {

        document.querySelectorAll(".item-menu-dropdown").forEach(function (menu) {
            menu.hidden = true;
        });

    }

    citizenInputsList.addEventListener("click", handleMenuClick);
    conversationMessages.addEventListener("click", handleMenuClick);

    document.addEventListener("click", function (event) {

        if (!event.target.closest(".item-menu")) closeAllMenus();

    });


    // =====================================
    // SEND MESSAGE
    // =====================================

    function sendMessage() {

        if (isCitizen) {

            window.SmartCivic.toast("Citizens cannot send collaboration messages.", "error");
            return;

        }

        if (!selectedComplaint) {

            window.SmartCivic.toast("Please select a discussion first.", "error");
            return;

        }

        const content = messageInput.value.trim();

        const file = messageAttachment.files[0];

        if (!content && !file) {

            window.SmartCivic.toast("Please enter a message or attach a file.", "error");
            return;

        }

        const newMessage = {

            id: "MSG-" + Date.now(),

            reportId: getReportId(selectedComplaint),

            author: userName,

            role: userRole,

            content: content,

            attachmentName: file ? file.name : "",

            createdAt: new Date().toISOString()

        };

        collaborationMessages.push(newMessage);

        if (!saveMessages()) {

            collaborationMessages.pop();
            return;

        }

        messageInput.value = "";
        messageAttachment.value = "";
        attachmentName.textContent = "";

        window.SmartCivic.notify(
            "New collaboration message",
            userName + " posted in " + getReportId(selectedComplaint),
            "info"
        );

        renderMessages(getReportId(selectedComplaint));

        renderDiscussions(discussionSearch.value);

    }

    sendMessageBtn.addEventListener("click", sendMessage);


    // =====================================
    // ATTACHMENT DISPLAY
    // =====================================

    messageAttachment.addEventListener("change", function () {

        const file = this.files[0];

        attachmentName.textContent = file
            ? file.name
            : "";

    });


    // =====================================
    // DISCUSSION SEARCH
    // =====================================

    discussionSearch.addEventListener("input", function () {

        renderDiscussions(this.value);

    });


    // =====================================
    // DISCUSSION CLICK
    // =====================================

    discussionList.addEventListener("click", function (event) {

        const item = event.target.closest(".discussion-item");

        if (!item) return;

        selectDiscussion(item.dataset.reportId);

    });

    discussionList.addEventListener("keydown", function (event) {

        if (event.key !== "Enter" && event.key !== " ") return;

        const item = event.target.closest(".discussion-item");

        if (!item) return;

        event.preventDefault();

        selectDiscussion(item.dataset.reportId);

    });


    // =====================================
    // ISSUE CONTEXT
    // =====================================

    function renderIssueContext(report) {

        const location = String(report.location || "").trim();

        const status = report.status || "Pending";

        const progress = Math.max(
            0,
            Math.min(100, Number(report.progress) || 0)
        );

        contextLocationName.textContent =
            location || "Location unavailable";

        contextStatus.textContent = status;

        contextStatus.className =
            "context-status " + getStatusClass(status);

        contextProgressText.textContent = progress + "%";

        contextProgressBar.style.width = progress + "%";

        assignedTeam.textContent =
            report.assignedTeam ||
            report.department ||
            "Not assigned";


        // MAP

        if (location) {

            const mapQuery = encodeURIComponent(location);

            locationMap.innerHTML = `
                <iframe
                    title="Reported location map"
                    src="https://www.google.com/maps?q=${mapQuery}&output=embed"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade">
                </iframe>
            `;

            openLocationBtn.hidden = false;

            openLocationBtn.onclick = function () {

                window.open(
                    "https://www.google.com/maps/search/?api=1&query=" +
                    mapQuery,
                    "_blank",
                    "noopener"
                );

            };

        } else {

            locationMap.innerHTML = `
                <div class="map-placeholder">
                    <i data-lucide="map-pin"></i>
                    <p>Location is not available for this report.</p>
                </div>
            `;

            openLocationBtn.hidden = true;

        }


        // STAKEHOLDERS

        renderStakeholders(report);

        refreshIcons();

    }


    // =====================================
    // STAKEHOLDER LIST
    // =====================================

    function renderStakeholders(report) {

        const messages = getReportMessages(getReportId(report));

        const stakeholders = new Map();

        messages.forEach(function (message) {

            if (message.author) {

                stakeholders.set(message.author, {
                    name: message.author,
                    role: message.role || "Stakeholder"
                });

            }

        });

        // Show the current user's role only if they have sent a message.
        if (stakeholders.size === 0) {

            stakeholderList.innerHTML = `
                <p>No participants yet.</p>
            `;

            return;

        }

        stakeholderList.innerHTML = Array.from(stakeholders.values())
            .map(function (person) {

                return `
                    <div class="stakeholder-item">

                        <div class="stakeholder-avatar">
                            ${escapeHTML(getInitials(person.name))}
                        </div>

                        <div class="stakeholder-details">

                            <strong>
                                ${escapeHTML(person.name)}
                            </strong>

                            <span>
                                ${escapeHTML(person.role)}
                            </span>

                        </div>

                    </div>
                `;

            }).join("");

    }


    // =====================================
    // VIEW REPORT
    // =====================================

    viewReportBtn.addEventListener("click", function () {

        if (!selectedComplaint) return;

        const report = selectedComplaint;

        const details = [

            {
                label: "Report ID",
                value: getReportId(report)
            },

            {
                label: "Title",
                value: report.title || "Not available"
            },

            {
                label: "Category",
                value: report.category || "Not available"
            },

            {
                label: "Priority",
                value: report.priority || "Normal"
            },

            {
                label: "Status",
                value: report.status || "Pending"
            },

            {
                label: "Department",
                value: report.department || "Not assigned"
            },

            {
                label: "Location",
                value: report.location || "Not available"
            },

            {
                label: "Description",
                value: report.description || "Not available"
            },

            {
                label: "Reported Date",
                value: formatDate(report.createdAt)
            }

        ];

        reportModalDetails.innerHTML = details.map(function (detail) {

            return `
                <div class="report-detail-item">

                    <span>${escapeHTML(detail.label)}</span>

                    <p>${escapeHTML(detail.value)}</p>

                </div>
            `;

        }).join("");

        if (report.photo) {

            reportModalDetails.innerHTML += `
                <div class="report-detail-item">

                    <span>Uploaded Photo</span>

                    <img
                        src="${escapeHTML(report.photo)}"
                        class="report-detail-photo"
                        alt="Complaint photo"
                    >

                </div>
            `;

        }

        reportModal.hidden = false;

    });


    // =====================================
    // CLOSE REPORT MODAL
    // =====================================

    closeReportModal.addEventListener("click", function () {

        reportModal.hidden = true;

    });

    reportModal.addEventListener("click", function (event) {

        if (event.target === reportModal) {

            reportModal.hidden = true;

        }

    });

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            reportModal.hidden = true;

        }

    });


    // =====================================
    // REFRESH LUCIDE ICONS
    // =====================================

    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }

    }


    // =====================================
    // INITIAL SETUP
    // =====================================

    loadData();

    renderDiscussions();

    // Open the report from the URL (?reportId=SC-...) or the first one.
    if (complaints.length > 0) {

        const requestedId = new URLSearchParams(window.location.search).get("reportId");

        const requested = complaints.find(function (report) {
            return getReportId(report) === requestedId;
        });

        selectDiscussion(getReportId(requested || complaints[0]));

    }

    refreshIcons();

});
