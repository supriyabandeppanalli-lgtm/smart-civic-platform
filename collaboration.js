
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
    const contextPhotoSection = document.getElementById("contextPhotoSection");
    const contextPhoto = document.getElementById("contextPhoto");
    const reportedByBox = document.getElementById("reportedByBox");
    const openLocationBtn = document.getElementById("openLocationBtn");

    const contextStatus = document.getElementById("contextStatus");
    const contextProgressText = document.getElementById("contextProgressText");
    const contextProgressBar = document.getElementById("contextProgressBar");
    const assignedTeam = document.getElementById("assignedTeam");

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

    // =====================================
    // MEMBER DIRECTORY (front-end demo)
    // Remembers name, role and photo of everyone who logs in on this
    // browser, so other people's cards can show a photo too.
    // Aadhaar, PAN, IDs, e-mails and phone numbers are NEVER stored here.
    // LATER: replace with a backend (MySQL) call.
    // =====================================

    const MEMBERS_KEY = "smartCivicMembers";
    const LAST_REPORT_KEY = "smartCivicLastDiscussion";

    function readMembers() {

        try {
            const data = JSON.parse(localStorage.getItem(MEMBERS_KEY) || "{}");
            return data && typeof data === "object" ? data : {};
        } catch (error) {
            return {};
        }

    }

    function memberKey(name) {
        return String(name || "").trim().toLowerCase();
    }

    // Only safe, public details of the logged-in user: name, role, photo
    function buildPublicCard() {

        return {
            name: userName,
            role: userRole,
            photo: window.SmartCivic.getPhoto ? window.SmartCivic.getPhoto() : ""
        };

    }

    // Student / Faculty Member etc. (singular, easy to read)
    function displayRole(role) {

        const names = {
            "Students": "Student",
            "Research Scholars": "Research Scholar",
            "Faculty Members": "Faculty Member"
        };

            return names[role] || role || "User";
    }

    function rememberCurrentUser() {

        try {

            const members = readMembers();

            members[memberKey(userName)] = buildPublicCard();

            localStorage.setItem(MEMBERS_KEY, JSON.stringify(members));

        } catch (error) {
            // storage full: the list still works without photos
        }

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

        try {
            localStorage.setItem(LAST_REPORT_KEY, reportId);
        } catch (error) {
            // not important
        }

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

        rememberCurrentUser();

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

        // messages never create stakeholders; just keep the panel fresh
        renderStakeholders(selectedComplaint);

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

    // Cards opened when someone clicks a person (Reported By / Stakeholder)
    let stakeholderCards = {};

    function renderIssueContext(report) {

        const location = String(report.location || "").trim();

        const status = report.status || "Pending";

        const progress = Math.max(
            0,
            Math.min(100, Number(report.progress) || 0)
        );

        stakeholderCards = {};

        // PROBLEM PHOTO (only when the reporter uploaded one)

        if (report.photo) {

            contextPhoto.src = report.photo;
            contextPhotoSection.hidden = false;

        } else {

            contextPhoto.removeAttribute("src");
            contextPhotoSection.hidden = true;

        }

        // REPORTED LOCATION: location is mandatory, so the map button is always shown

        contextLocationName.textContent =
            location || "Location unavailable";

        openLocationBtn.disabled = !location;

        openLocationBtn.onclick = function () {

            if (location) openMapModal(location);

        };

        // STATUS / PROGRESS / TEAM

        contextStatus.textContent = status;

        contextStatus.className =
            "context-status " + getStatusClass(status);

        contextProgressText.textContent = progress + "%";

        contextProgressBar.style.width = progress + "%";

        assignedTeam.textContent =
            report.assignedTeam ||
            report.department ||
            "Not assigned";

        // REPORTED BY + STAKEHOLDERS

        renderReportedBy(report);

        renderStakeholders(report);

        refreshIcons();

    }


    // =====================================
    // MAP POP-UP (View on Map)
    // =====================================

    function ensureMapModal() {

        if (document.getElementById("mapModal")) return;

        document.body.insertAdjacentHTML("beforeend", `
            <div class="map-overlay" id="mapModal">
                <div class="map-card">

                    <div class="map-card-header">
                        <div>
                            <h3>Reported Location</h3>
                            <p id="mapModalPlace"></p>
                        </div>
                        <button type="button" class="map-close" data-close-map aria-label="Close">&times;</button>
                    </div>

                    <div class="map-frame" id="mapModalFrame"></div>

                    <a id="mapModalOpen" class="map-open-link" target="_blank" rel="noopener">
                        Open in Google Maps
                    </a>

                </div>
            </div>
        `);

        const modal = document.getElementById("mapModal");

        function closeMap() {
            modal.classList.remove("show");
            document.getElementById("mapModalFrame").innerHTML = "";
        }

        modal.addEventListener("click", function (event) {

            if (event.target === modal ||
                event.target.closest("[data-close-map]")) {
                closeMap();
            }

        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeMap();
        });

    }

    function openMapModal(location) {

        ensureMapModal();

        const query = encodeURIComponent(location);

        document.getElementById("mapModalPlace").textContent = location;

        document.getElementById("mapModalFrame").innerHTML = `
            <iframe
                title="Reported location map"
                src="https://www.google.com/maps?q=${query}&output=embed"
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade">
            </iframe>
        `;

        document.getElementById("mapModalOpen").href =
            "https://www.google.com/maps/search/?api=1&query=" + query;

        document.getElementById("mapModal").classList.add("show");

    }


    // =====================================
    // PERSON ROW (used by Reported By and Stakeholders)
    // =====================================

    function personRowHTML(card, cardKey) {

        stakeholderCards[cardKey] = card;

        const avatarStyle = card.photo
            ? ` style="background-image:url('${escapeHTML(card.photo)}');background-size:cover;background-position:center;"`
            : "";

        return `
            <button type="button" class="stakeholder-item"
                    data-person="${escapeHTML(cardKey)}"
                    title="View details">

                <div class="stakeholder-avatar"${avatarStyle}>
                    ${card.photo ? "" : escapeHTML(getInitials(card.name))}
                </div>

                <div class="stakeholder-details">

                    <strong>${escapeHTML(card.name)}</strong>

                    <span class="stakeholder-role">
                        ${escapeHTML(card.role)}
                    </span>

                    ${card.contribution
                        ? `<span class="stakeholder-note">${escapeHTML(card.contribution)}</span>`
                        : ""}

                </div>

            </button>
        `;

    }


    // =====================================
    // REPORTED BY  (name + photo + role of whoever submitted the complaint)
    // =====================================

    function renderReportedBy(report) {

        const name = report.reportedBy || "Unknown";

        const key = memberKey(name);

        const saved = readMembers()[key] || {};

        const card = {
            name: name,
            role: displayRole(report.reporterRole || saved.role || "Citizen"),
            photo: saved.photo || "",
            contribution: "",
            reported: true
        };

        reportedByBox.innerHTML = personRowHTML(card, "reporter:" + key);

    }

    // =====================================
    // PERSON CARD (click Reported By / a stakeholder)
    // =====================================

    document.querySelector(".issue-context-panel").addEventListener("click", function (event) {

        const item = event.target.closest("[data-person]");

        if (!item) return;

        const card = stakeholderCards[item.getAttribute("data-person")];

        if (card) openPersonCard(card);

    });

    function ensurePersonModal() {

        if (document.getElementById("personModal")) return;

        document.body.insertAdjacentHTML("beforeend", `
            <div class="person-overlay" id="personModal">
                <div class="person-card" id="personCard"></div>
            </div>
        `);

        const modal = document.getElementById("personModal");

        modal.addEventListener("click", function (event) {

            if (event.target === modal ||
                event.target.closest("[data-close-person]")) {
                modal.classList.remove("show");
            }

        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") modal.classList.remove("show");
        });

    }

    function openPersonCard(card) {

        ensurePersonModal();

        const photoStyle = card.photo
            ? ` style="background-image:url('${escapeHTML(card.photo)}');background-size:cover;background-position:center;"`
            : "";

        document.getElementById("personCard").innerHTML = `
            <button type="button" class="person-close" data-close-person aria-label="Close">&times;</button>

            <div class="person-photo"${photoStyle}>
                ${card.photo ? "" : escapeHTML(getInitials(card.name))}
            </div>

            <h3>${escapeHTML(card.name)}</h3>

            <span class="person-role">${escapeHTML(card.role)}</span>

            ${card.reported ? '<div><span class="reported-badge">Reported this problem</span></div>' : ""}

            ${card.contribution ? `<p class="person-contribution">${escapeHTML(card.contribution)}</p>` : ""}
        `;

        document.getElementById("personModal").classList.add("show");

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

    rememberCurrentUser();

    renderDiscussions();

    // Open the report from the URL (?reportId=SC-...) or the first one.
    if (complaints.length > 0) {

        let lastId = "";

        try {
            lastId = localStorage.getItem(LAST_REPORT_KEY) || "";
        } catch (error) {
            lastId = "";
        }

        const requestedId =
            new URLSearchParams(window.location.search).get("reportId") || lastId;

        const requested = complaints.find(function (report) {
            return getReportId(report) === requestedId;
        });

        selectDiscussion(getReportId(requested || complaints[0]));

    }

    refreshIcons();

});
