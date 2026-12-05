/* =========================================================
   SMART CIVIC - SHELL.JS
   Shared by: dashboard, report, complaints, collaboration,
   my-profile.  Load it BEFORE the page's own script.

   Handles:
   - user name / role / profile photo (sidebar + top avatar)
   - profile dropdown (Profile, My Reports, Feedback,Change Password, Log Out)
   - notifications (same list on every page)
   - logout / change-password / feedback popups
   - small toast messages (instead of alert())
========================================================= */

(function () {
    "use strict";

    var KEYS = {
        profile: "smartCivicProfile",
        role: "smartCivicRole",
        photo: "smartCivicProfilePhoto",
        reports: "smartCivicReports",
        notifications: "smartCivicNotifications",
        feedback: "smartCivicFeedback"
    };

    /* ---------- storage helpers ---------- */

    function readJSON(key, fallback) {
        try {
            var value = JSON.parse(localStorage.getItem(key));
            return value === null || value === undefined ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function writeJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            return false;
        }
    }

    function readList(key) {
        var value = readJSON(key, []);
        return Array.isArray(value) ? value : [];
    }

    function escapeHTML(value) {
        return String(value === null || value === undefined ? "" : value)
            .replace(/[&<>"']/g, function (c) {
                return {
                    "&": "&amp;", "<": "&lt;", ">": "&gt;",
                    '"': "&quot;", "'": "&#039;"
                }[c];
            });
    }

    function refreshIcons() {
        if (window.lucide) window.lucide.createIcons();
    }

    /* ---------- user ---------- */

    function getProfile() {
        var profile = readJSON(KEYS.profile, {});
        return profile && typeof profile === "object" ? profile : {};
    }

    function getName() {
        var name = getProfile().fullName;
        return name && String(name).trim() ? String(name).trim() : "User";
    }

    function getRole() {
        return localStorage.getItem(KEYS.role) || "Citizen";
    }

    function isCitizen() {
        return getRole().trim().toLowerCase() === "citizen";
    }

    function getPhoto() {
        try {
            return localStorage.getItem(KEYS.photo) || "";
        } catch (error) {
            return "";
        }
    }

    /* Resize the chosen photo to 256x256 so it fits in localStorage */
    function setPhoto(file) {
        return new Promise(function (resolve, reject) {
            if (!file) {
                reject(new Error("No file selected."));
                return;
            }

            var allowed = ["image/jpeg", "image/png", "image/webp"];

            if (allowed.indexOf(file.type) === -1) {
                reject(new Error("Please choose a JPG, PNG or WEBP image."));
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                reject(new Error("Photo size should not exceed 5 MB."));
                return;
            }

            var reader = new FileReader();

            reader.onerror = function () {
                reject(new Error("Unable to read the photo."));
            };

            reader.onload = function () {
                var image = new Image();

                image.onerror = function () {
                    reject(new Error("This image could not be opened."));
                };

                image.onload = function () {
                    var size = 256;
                    var canvas = document.createElement("canvas");
                    canvas.width = size;
                    canvas.height = size;

                    var ctx = canvas.getContext("2d");
                    var side = Math.min(image.width, image.height);
                    var sx = (image.width - side) / 2;
                    var sy = (image.height - side) / 2;

                    ctx.fillStyle = "#ffffff";
                    ctx.fillRect(0, 0, size, size);
                    ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);

                    var dataUrl = canvas.toDataURL("image/jpeg", 0.85);

                    try {
                        localStorage.setItem(KEYS.photo, dataUrl);
                    } catch (error) {
                        reject(new Error("Browser storage is full."));
                        return;
                    }

                    renderAvatars();
                    resolve(dataUrl);
                };

                image.src = reader.result;
            };

            reader.readAsDataURL(file);
        });
    }

    function removePhoto() {
        try {
            localStorage.removeItem(KEYS.photo);
        } catch (error) { /* ignore */ }

        renderAvatars();
    }

    /* Remember name, role and photo (nothing else) so other people can
       see them on the Collaboration page. LATER: replace with backend. */
    function rememberMember() {
        try {
            if (!getProfile().fullName) return;

            var members = readJSON("smartCivicMembers", {});

            if (!members || typeof members !== "object") members = {};

            members[getName().toLowerCase()] = {
                name: getName(),
                role: getRole(),
                photo: getPhoto()
            };

            localStorage.setItem("smartCivicMembers", JSON.stringify(members));
        } catch (error) { /* storage full: ignore */ }
    }

    /* Show photo (or first letter) in every avatar circle */
    function renderAvatars() {
        rememberMember();

        var photo = getPhoto();
        var initial = getName().charAt(0).toUpperCase() || "U";

        var avatars = document.querySelectorAll(
            "#sidebarAvatar, #topAvatar, #profileAvatar, [data-avatar]"
        );

        avatars.forEach(function (avatar) {
            if (photo) {
                avatar.textContent = "";
                avatar.style.backgroundImage = 'url("' + photo + '")';
                avatar.classList.add("has-photo");
            } else {
                avatar.textContent = initial;
                avatar.style.backgroundImage = "";
                avatar.classList.remove("has-photo");
            }
        });
    }

    function renderUserDetails() {
        var name = getName();

        var nameEl = document.getElementById("sidebarName");
        var roleEl = document.getElementById("sidebarRole");

        if (nameEl) nameEl.textContent = name;
        if (roleEl) roleEl.textContent = getRole();

        var dateEl = document.getElementById("currentDate");

        if (dateEl && /loading/i.test(dateEl.textContent)) {
            dateEl.textContent = new Date().toLocaleDateString("en-IN", {
                weekday: "long", month: "long", day: "numeric", year: "numeric"
            });
        }

        renderAvatars();
    }

    /* ---------- reports / sidebar counts ---------- */

    function getReports() {
        return readList(KEYS.reports);
    }

    function updateSidebarCounts() {
        var reports = getReports();

        var countEl = document.getElementById("sidebarComplaintCount");
        var resolvedEl = document.getElementById("communityResolved");

        if (countEl) countEl.textContent = reports.length;

        if (resolvedEl) {
            resolvedEl.textContent = reports.filter(function (item) {
                return (item.status || "Pending") === "Resolved";
            }).length;
        }
    }

    /* ---------- toast ---------- */

    function toast(message, type) {
        var box = document.getElementById("toastBox");

        if (!box) {
            box = document.createElement("div");
            box.id = "toastBox";
            box.className = "toast-box";
            document.body.appendChild(box);
        }

        var item = document.createElement("div");
        item.className = "toast-item " + (type || "success");
        item.textContent = message;
        box.appendChild(item);

        setTimeout(function () {
            item.classList.add("hide");
            setTimeout(function () { item.remove(); }, 300);
        }, 2600);
    }

    /* ---------- notifications ---------- */

    var notificationListeners = [];

    function getNotifications() {
        return readList(KEYS.notifications);
    }

    function saveNotifications(list) {
        writeJSON(KEYS.notifications, list.slice(-50));
        fireNotificationChange();
    }

    /* Who is using the app right now (used to tell "you" from "everyone else") */
    function getUserKey() {
        var profile = getProfile();
        var who = profile.email || profile.phone || profile.fullName || "user";

        return String(who).trim().toLowerCase() + "|" + getRole().trim().toLowerCase();
    }

    /* options.othersMessage: what everyone except the person who did the action sees */
    function notify(title, message, type, options) {
        var list = getNotifications();

        options = options || {};

        list.push({
            id: "N-" + Date.now() + Math.floor(Math.random() * 100),
            title: title || "New update",
            message: message || "",
            type: type || "info",
            actorKey: getUserKey(),
            othersMessage: options.othersMessage || "",
            read: false,
            createdAt: new Date().toISOString()
        });

        saveNotifications(list);
    }

    /* The one list of notifications the app sends. (ID) is the report id. */
    var NOTIFY_EVENTS = {
        reportSubmitted: {
            title: "Report submitted", type: "success",
            you: "You have successfully submitted a report (ID).",
            others: "A new civic problem has been reported (ID)."
        },
        newMessage: {
            title: "New message", type: "info",
            you: "You have successfully sent your message regarding report (ID).",
            others: "You have received a new message regarding report (ID)."
        },
        citizenInput: {
            title: "Citizen input submitted", type: "info",
            you: "You have successfully submitted your input for report (ID).",
            others: "A new input has been submitted for report (ID)."
        },
        progressUpdated: {
            title: "Progress updated", type: "info",
            you: "You have successfully updated the progress for report (ID).",
            others: "The progress of report (ID) has been updated."
        },
        solutionSubmitted: {
            title: "Solution submitted", type: "info",
            you: "You have successfully submitted a solution for report (ID).",
            others: "A new solution has been submitted for report (ID)."
        },
        solutionResubmitted: {
            title: "Revised solution submitted", type: "info",
            you: "You have successfully resubmitted the solution for report (ID).",
            others: "A revised solution has been submitted for report (ID)."
        },
        reviewStarted: {
            title: "Government review started", type: "info",
            you: "You have successfully started reviewing the solution for report (ID).",
            others: "The solution for report (ID) is now under Government review."
        },
        solutionApproved: {
            title: "Solution approved", type: "success",
            you: "You have successfully approved the solution for report (ID).",
            others: "The proposed solution for report (ID) has been approved."
        },
        needsImprovement: {
            title: "Needs improvement", type: "warning",
            you: "You have successfully requested improvements for report (ID).",
            others: "Government has requested improvements for the proposed solution of report (ID). Please review the feedback."
        },
        problemResolved: {
            title: "Problem resolved", type: "success",
            you: "You have successfully marked report (ID) as resolved.",
            others: "Report (ID) has been marked as resolved."
        }
    };

    function notifyEvent(eventKey, reportId) {
        var event = NOTIFY_EVENTS[eventKey];

        if (!event) return;

        var id = "(" + (reportId || "") + ")";

        notify(
            event.title,
            event.you.replace("(ID)", id),
            event.type,
            { othersMessage: event.others.replace("(ID)", id) }
        );
    }

    /* The person who did the action sees "You have...", everyone else sees the other text */
    function messageFor(item) {
        if (item.othersMessage && item.actorKey && item.actorKey !== getUserKey()) {
            return item.othersMessage;
        }

        return item.message;
    }

    function markRead(id) {
        var list = getNotifications().map(function (item) {
            if (item.id === id) item.read = true;
            return item;
        });

        saveNotifications(list);
    }

    function markAllRead() {
        var list = getNotifications().map(function (item) {
            item.read = true;
            return item;
        });

        saveNotifications(list);
    }

    /* "30 Nov 2026, 8:04 PM" */
    function formatDateTime(value) {
        var date = new Date(value);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleString("en-IN", {
            day: "numeric", month: "short", year: "numeric",
            hour: "numeric", minute: "2-digit", hour12: true
        }).replace(/\b(am|pm)\b/i, function (m) { return m.toUpperCase(); });
    }

    /* "30 NOV 2026" (group heading in View All) */
    function formatDay(value) {
        var date = new Date(value);

        if (isNaN(date.getTime())) return "EARLIER";

        return date.toLocaleDateString("en-IN", {
            day: "numeric", month: "short", year: "numeric"
        }).toUpperCase();
    }

    function formatTime(value) {
        var date = new Date(value);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleTimeString("en-IN", {
            hour: "numeric", minute: "2-digit", hour12: true
        }).toUpperCase();
    }

    function typeLabel(type) {
        return type === "success" ? "Success" :
               type === "warning" ? "Alert" : "Info";
    }

    function timeAgo(value) {
        var date = new Date(value);

        if (isNaN(date.getTime())) return "";

        var seconds = Math.floor((Date.now() - date.getTime()) / 1000);

        if (seconds < 60) return "Just now";
        if (seconds < 3600) return Math.floor(seconds / 60) + " min ago";
        if (seconds < 86400) return Math.floor(seconds / 3600) + " hr ago";

        return date.toLocaleDateString("en-IN", {
            day: "numeric", month: "short", year: "numeric"
        });
    }

    function fireNotificationChange() {
        renderNotificationPanel();
        renderViewAll();

        notificationListeners.forEach(function (callback) {
            try { callback(getNotifications()); } catch (error) { /* ignore */ }
        });
    }

    /* Pages (dashboard) can listen for changes */
    function onNotificationsChange(callback) {
        notificationListeners.push(callback);
        callback(getNotifications());
    }

    /* Bell panel: shows only NEW (unread) notifications */
    function renderNotificationPanel() {
        var list = getNotifications();
        var unread = list.filter(function (item) { return !item.read; });

        var dot = document.getElementById("notificationDot");

        if (dot) dot.style.display = unread.length ? "block" : "none";

        var markAll = document.getElementById("markAllRead");

        if (markAll) markAll.disabled = !unread.length;

        var holder = document.getElementById("notificationList");

        if (!holder) return;

        if (!unread.length) {
            holder.innerHTML =
                '<div class="np-empty">' +
                    '<div class="np-empty-icon"><i data-lucide="bell-off"></i></div>' +
                    "<h4>No New Notifications</h4>" +
                    "<p>You have no unread notifications.</p>" +
                "</div>";
            refreshIcons();
            return;
        }

        holder.innerHTML = unread.slice().reverse().slice(0, 6)
            .map(function (item) {
                return (
                    '<div class="np-item unread" data-id="' + escapeHTML(item.id) + '">' +
                        '<span class="np-dot ' + escapeHTML(item.type) + '"></span>' +
                        '<div class="np-body">' +
                            "<h4>" + escapeHTML(item.title) + "</h4>" +
                            "<p>" + escapeHTML(messageFor(item)) + "</p>" +
                            "<small>" + escapeHTML(formatDateTime(item.createdAt)) + "</small>" +
                            '<button type="button" class="np-read-one" data-read="' +
                                escapeHTML(item.id) + '">Mark as read</button>' +
                        "</div>" +
                    "</div>"
                );
            }).join("");
    }

    function setupNotifications() {
        var button = document.getElementById("notificationBtn");

        if (!button) return;

        var panel = document.getElementById("notificationPanel");

        if (!panel) {
            panel = document.createElement("div");
            panel.id = "notificationPanel";
            panel.className = "notification-panel";

            var header = document.querySelector(".topbar");
            (header || document.body).appendChild(panel);
        }

        panel.hidden = false;
        panel.removeAttribute("hidden");

        panel.innerHTML =
            '<div class="notification-panel-heading">' +
                "<h3>Notifications</h3>" +
                '<button type="button" id="closeNotifications" title="Close">' +
                    '<i data-lucide="x"></i>' +
                "</button>" +
            "</div>" +
            '<div id="notificationList"></div>' +
            '<div class="np-actions">' +
                '<button type="button" class="np-markread" id="markAllRead">' +
                    "Mark all as read" +
                "</button>" +
                '<button type="button" class="np-viewall" id="viewAllNotifications">' +
                    'View all notifications <i data-lucide="arrow-up-right"></i>' +
                "</button>" +
            "</div>";

        button.addEventListener("click", function (event) {
            event.stopPropagation();
            panel.classList.toggle("show");
        });

        panel.addEventListener("click", function (event) {
            event.stopPropagation();

            var readOne = event.target.closest("[data-read]");

            if (readOne) {
                markRead(readOne.getAttribute("data-read"));
                return;
            }

            /* clicking the notification itself opens its details */
            var row = event.target.closest(".np-item");

            if (row) openNotificationDetails(row.getAttribute("data-id"));
        });

        document.getElementById("closeNotifications")
            .addEventListener("click", function () {
                panel.classList.remove("show");
            });

        document.getElementById("markAllRead")
            .addEventListener("click", markAllRead);

        document.getElementById("viewAllNotifications")
            .addEventListener("click", function () {
                panel.classList.remove("show");
                openViewAll();
            });

        document.addEventListener("click", function () {
            panel.classList.remove("show");
        });

        renderNotificationPanel();
        refreshIcons();
    }

    /* ---------- VIEW ALL notifications + DETAILS ---------- */

    function ensureViewAll() {
        if (document.getElementById("allNotificationsView")) return;

        document.body.insertAdjacentHTML("beforeend",
            '<div class="nv-overlay" id="allNotificationsView">' +
                '<div class="nv-page">' +
                    '<div class="nv-header">' +
                        '<button type="button" class="nv-back" id="nvBack" title="Back">' +
                            '<i data-lucide="arrow-left"></i>' +
                        "</button>" +
                        "<h2>Notifications</h2>" +
                        '<button type="button" class="nv-markall" id="nvMarkAll">' +
                            "Mark all as read" +
                        "</button>" +
                    "</div>" +
                    '<div class="nv-list" id="nvList"></div>' +
                "</div>" +
            "</div>" +
            '<div class="nd-overlay" id="notificationDetails">' +
                '<div class="nd-sheet" id="ndSheet"></div>' +
            "</div>"
        );

        document.getElementById("nvBack").addEventListener("click", closeViewAll);
        document.getElementById("nvMarkAll").addEventListener("click", markAllRead);

        document.getElementById("nvList").addEventListener("click", function (event) {
            var readOne = event.target.closest("[data-read]");

            if (readOne) {
                event.stopPropagation();
                markRead(readOne.getAttribute("data-read"));
                return;
            }

            var card = event.target.closest(".nv-card");

            if (card) openNotificationDetails(card.getAttribute("data-id"));
        });

        var details = document.getElementById("notificationDetails");

        details.addEventListener("click", function (event) {
            if (event.target === details) closeNotificationDetails();
        });

        document.getElementById("ndSheet").addEventListener("click", function (event) {
            var readOne = event.target.closest("[data-read]");

            if (readOne) {
                markRead(readOne.getAttribute("data-read"));
            }

            if (event.target.closest("[data-close-details]")) {
                closeNotificationDetails();
            }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key !== "Escape") return;

            if (details.classList.contains("show")) closeNotificationDetails();
            else closeViewAll();
        });
    }

    function openViewAll() {
        ensureViewAll();
        renderViewAll();
        document.getElementById("allNotificationsView").classList.add("show");
        refreshIcons();
    }

    function closeViewAll() {
        var view = document.getElementById("allNotificationsView");

        if (view) view.classList.remove("show");
    }

    /* every notification, newest first, grouped by date */
    function renderViewAll() {
        var holder = document.getElementById("nvList");

        if (!holder) return;

        var list = getNotifications().slice().sort(function (a, b) {
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
        var unread = list.filter(function (item) { return !item.read; }).length;

        document.getElementById("nvMarkAll").disabled = !unread;

        if (!list.length) {
            holder.innerHTML =
                '<div class="np-empty">' +
                    '<div class="np-empty-icon"><i data-lucide="bell-off"></i></div>' +
                    "<h4>No Notifications</h4>" +
                    "<p>Nothing has been sent to you yet.</p>" +
                "</div>";
            refreshIcons();
            return;
        }

        var html = "";
        var lastDay = "";

        list.forEach(function (item) {
            var day = formatDay(item.createdAt);

            if (day !== lastDay) {
                html += '<h5 class="nv-day">' + escapeHTML(day) + "</h5>";
                lastDay = day;
            }

            html +=
                '<div class="nv-card ' + (item.read ? "" : "unread ") +
                        escapeHTML(item.type) + '" data-id="' + escapeHTML(item.id) + '">' +
                    '<div class="nv-top">' +
                        "<h4>" + escapeHTML(item.title) + "</h4>" +
                        '<span class="nv-badge ' + escapeHTML(item.type) + '">' +
                            typeLabel(item.type) + "</span>" +
                    "</div>" +
                    '<p class="nv-message">' + escapeHTML(messageFor(item)) + "</p>" +
                    '<div class="nv-bottom">' +
                        "<small>" + escapeHTML(formatTime(item.createdAt)) + "</small>" +
                        (item.read
                            ? '<span class="nv-state">Read</span>'
                            : '<button type="button" class="np-read-one" data-read="' +
                                escapeHTML(item.id) + '">Mark as read</button>') +
                    "</div>" +
                "</div>";
        });

        holder.innerHTML = html;
        refreshIcons();
    }

    /* details with full message, date AND time */
    function openNotificationDetails(id) {
        ensureViewAll();

        var item = getNotifications().filter(function (n) { return n.id === id; })[0];

        if (!item) return;

        /* opening a notification counts as reading it */
        if (!item.read) {
            markRead(id);
            item.read = true;
        }

        document.getElementById("ndSheet").innerHTML =
            '<div class="nd-grip"></div>' +
            '<div class="nd-top">' +
                "<h3>" + escapeHTML(item.title) + "</h3>" +
                '<span class="nv-badge ' + escapeHTML(item.type) + '">' +
                    typeLabel(item.type) + "</span>" +
            "</div>" +
            '<p class="nd-date"><i data-lucide="clock"></i> ' +
                escapeHTML(formatDateTime(item.createdAt)) + "</p>" +
            '<p class="nd-message">' + escapeHTML(messageFor(item)) + "</p>" +
            '<p class="nd-by">By system</p>' +
            '<button type="button" class="nd-close" data-close-details>Close</button>';

        document.getElementById("notificationDetails").classList.add("show");
        refreshIcons();
    }

    function closeNotificationDetails() {
        var details = document.getElementById("notificationDetails");

        if (details) details.classList.remove("show");
    }

    /* ---------- popups (logout / password / feedback) ---------- */

    function injectModals() {
        var html = "";

        if (!document.getElementById("logoutModal")) {
            html +=
                '<div class="logout-overlay" id="logoutModal">' +
                    '<div class="logout-modal">' +
                        '<div class="logout-icon"><i data-lucide="log-out"></i></div>' +
                        "<h3>Logout</h3>" +
                        "<p>Are you sure you want to log out of your account?</p>" +
                        '<div class="logout-actions">' +
                            '<button type="button" id="cancelLogout" class="cancel-logout">Cancel</button>' +
                            '<button type="button" id="confirmLogout" class="confirm-logout">Yes, Logout</button>' +
                        "</div>" +
                    "</div>" +
                "</div>";
        }

        if (!document.getElementById("passwordModal")) {
            html +=
                '<div class="password-overlay" id="passwordModal">' +
                    '<div class="password-modal">' +
                        '<div class="password-modal-header">' +
                            "<h3>Change Password</h3>" +
                            '<button type="button" id="closePasswordModal">&times;</button>' +
                        "</div>" +
                        '<div class="password-form">' +
                            '<label for="newPassword">New Password</label>' +
                            '<input type="password" id="newPassword" placeholder="Enter new password">' +
                            '<label for="confirmPassword">Confirm Password</label>' +
                            '<input type="password" id="confirmPassword" placeholder="Confirm new password">' +
                            '<p id="passwordMessage"></p>' +
                            '<button type="button" id="updatePasswordBtn">Update Password</button>' +
                        "</div>" +
                    "</div>" +
                "</div>";
        }

        if (!document.getElementById("feedbackModal")) {
            html +=
                '<div class="feedback-overlay" id="feedbackModal">' +
                    '<div class="feedback-modal">' +
                        '<div class="feedback-header">' +
                            "<div><h3>Feedback</h3>" +
                            "<p>Tell us how we handled your problem.</p></div>" +
                            '<button type="button" id="closeFeedbackModal">&times;</button>' +
                        "</div>" +

                        '<div class="feedback-form">' +

                            '<label for="feedbackReport">Related report <span>(optional)</span></label>' +
                            '<select id="feedbackReport"></select>' +

                            '<label for="feedbackStatus">Problem status <b>*</b></label>' +
                            '<select id="feedbackStatus">' +
                                '<option value="">Select status</option>' +
                                "<option>Pending</option>" +
                                "<option>In Progress</option>" +
                                "<option>Resolved</option>" +
                                "<option>Not Resolved</option>" +
                            "</select>" +

                            "<label>Are you satisfied with the solution? <b>*</b></label>" +
                            '<div class="feedback-choices" id="feedbackSatisfied">' +
                                '<button type="button" data-value="Yes">Yes</button>' +
                                '<button type="button" data-value="Partially">Partially</button>' +
                                '<button type="button" data-value="No">No</button>' +
                            "</div>" +

                            "<label>Rate the resolution <b>*</b></label>" +
                            '<div class="feedback-stars" id="feedbackStars">' +
                                '<button type="button" data-value="1">★</button>' +
                                '<button type="button" data-value="2">★</button>' +
                                '<button type="button" data-value="3">★</button>' +
                                '<button type="button" data-value="4">★</button>' +
                                '<button type="button" data-value="5">★</button>' +
                                '<span id="feedbackStarText">Not rated</span>' +
                            "</div>" +

                            '<label for="feedbackResponse">How was the response time? <b>*</b></label>' +
                            '<select id="feedbackResponse">' +
                                '<option value="">Select response time</option>' +
                                "<option>Very fast</option>" +
                                "<option>Fast</option>" +
                                "<option>Average</option>" +
                                "<option>Slow</option>" +
                                "<option>Very slow</option>" +
                            "</select>" +

                            '<label for="feedbackComments">Additional comments <span>(optional)</span></label>' +
                            '<textarea id="feedbackComments" rows="3" placeholder="Anything else you would like to tell us?"></textarea>' +

                            '<p id="feedbackMessage"></p>' +

                            '<div class="feedback-actions">' +
                                '<button type="button" id="cancelFeedback" class="cancel-logout">Cancel</button>' +
                                '<button type="button" id="submitFeedback" class="feedback-submit">Submit feedback</button>' +
                            "</div>" +
                        "</div>" +
                    "</div>" +
                "</div>";
        }

        if (html) {
            document.body.insertAdjacentHTML("beforeend", html);
        }
    }

    function openLogout() {
        document.getElementById("logoutModal").classList.add("show");
    }

    function setupLogout() {
        var modal = document.getElementById("logoutModal");

        var sidebarButton = document.getElementById("logoutBtn");

        if (sidebarButton) {
            if (!sidebarButton.children.length) {
                sidebarButton.innerHTML = '<i data-lucide="log-out"></i>';
            }

            sidebarButton.addEventListener("click", openLogout);
        }

        document.getElementById("cancelLogout")
            .addEventListener("click", function () {
                modal.classList.remove("show");
            });

        document.getElementById("confirmLogout")
            .addEventListener("click", function () {
                window.location.href = "login.html";
            });

        modal.addEventListener("click", function (event) {
            if (event.target === modal) modal.classList.remove("show");
        });
    }

    function setupPassword() {
        var modal = document.getElementById("passwordModal");

        document.getElementById("closePasswordModal")
            .addEventListener("click", function () {
                modal.classList.remove("show");
            });

        modal.addEventListener("click", function (event) {
            if (event.target === modal) modal.classList.remove("show");
        });

        document.getElementById("updatePasswordBtn")
            .addEventListener("click", function () {
                var newPassword = document.getElementById("newPassword").value;
                var confirmPassword = document.getElementById("confirmPassword").value;
                var message = document.getElementById("passwordMessage");

                message.style.color = "red";

                if (!newPassword || !confirmPassword) {
                    message.textContent = "Please fill in both fields.";
                } else if (newPassword.length < 8) {
                    message.textContent = "Password must contain at least 8 characters.";
                } else if (newPassword !== confirmPassword) {
                    message.textContent = "Passwords do not match.";
                } else {
                    message.style.color = "green";
                    message.textContent =
                        "Password validated successfully. Backend update is not connected yet.";
                }
            });
    }

    function openPassword() {
        document.getElementById("newPassword").value = "";
        document.getElementById("confirmPassword").value = "";
        document.getElementById("passwordMessage").textContent = "";
        document.getElementById("passwordModal").classList.add("show");
    }

    /* ---------- feedback ---------- */

    var feedbackState = { satisfied: "", rating: 0 };

    var ratingWords = ["Not rated", "Poor", "Fair", "Good", "Very good", "Excellent"];

    function setStars(value) {
        feedbackState.rating = value;

        document.querySelectorAll("#feedbackStars button")
            .forEach(function (star) {
                star.classList.toggle("on", Number(star.dataset.value) <= value);
            });

        document.getElementById("feedbackStarText").textContent = ratingWords[value];
    }

    function setSatisfied(value) {
        feedbackState.satisfied = value;

        document.querySelectorAll("#feedbackSatisfied button")
            .forEach(function (button) {
                button.classList.toggle("on", button.dataset.value === value);
                button.dataset.tone = button.dataset.value.toLowerCase();
            });
    }

    function openFeedback() {
        var select = document.getElementById("feedbackReport");
        var reports = getReports();

        select.innerHTML = '<option value="">General feedback</option>' +
            reports.map(function (report) {
                var id = report.reportId || report.id || "";

                return '<option value="' + escapeHTML(id) + '">' +
                    escapeHTML(id + " - " + (report.title || "Untitled")) +
                    "</option>";
            }).join("");

        document.getElementById("feedbackStatus").value = "";
        document.getElementById("feedbackResponse").value = "";
        document.getElementById("feedbackComments").value = "";
        document.getElementById("feedbackMessage").textContent = "";

        setSatisfied("");
        setStars(0);

        document.getElementById("feedbackModal").classList.add("show");
    }

    function setupFeedback() {
        var modal = document.getElementById("feedbackModal");

        function close() { modal.classList.remove("show"); }

        document.getElementById("closeFeedbackModal").addEventListener("click", close);
        document.getElementById("cancelFeedback").addEventListener("click", close);

        modal.addEventListener("click", function (event) {
            if (event.target === modal) close();
        });

        document.querySelectorAll("#feedbackStars button")
            .forEach(function (star) {
                star.addEventListener("click", function () {
                    setStars(Number(star.dataset.value));
                });
            });

        document.querySelectorAll("#feedbackSatisfied button")
            .forEach(function (button) {
                button.addEventListener("click", function () {
                    setSatisfied(button.dataset.value);
                });
            });

        /* choosing a report pre-fills its current status */
        document.getElementById("feedbackReport")
            .addEventListener("change", function () {
                var chosen = getReports().filter(function (report) {
                    return (report.reportId || report.id) === this.value;
                }, this)[0];

                if (chosen) {
                    document.getElementById("feedbackStatus").value =
                        chosen.status || "Pending";
                }
            });

        document.getElementById("submitFeedback")
            .addEventListener("click", function () {
                var message = document.getElementById("feedbackMessage");
                var status = document.getElementById("feedbackStatus").value;
                var response = document.getElementById("feedbackResponse").value;

                message.style.color = "#dc2626";

                if (!status) {
                    message.textContent = "Please select the problem status.";
                    return;
                }

                if (!feedbackState.satisfied) {
                    message.textContent = "Please tell us if you are satisfied with the solution.";
                    return;
                }

                if (!feedbackState.rating) {
                    message.textContent = "Please rate the resolution.";
                    return;
                }

                if (!response) {
                    message.textContent = "Please select how the response time was.";
                    return;
                }

                var reportId = document.getElementById("feedbackReport").value;

                var report = getReports().filter(function (item) {
                    return (item.reportId || item.id) === reportId;
                })[0];

                var all = readList(KEYS.feedback);

                all.push({
                    id: "FB-" + Date.now(),
                    reportId: reportId,
                    reportTitle: report ? report.title : "",
                    problemStatus: status,
                    satisfied: feedbackState.satisfied,
                    rating: feedbackState.rating,
                    responseTime: response,
                    comments: document.getElementById("feedbackComments").value.trim(),
                    author: getName(),
                    createdAt: new Date().toISOString()
                });

                if (!writeJSON(KEYS.feedback, all)) {
                    message.textContent = "Unable to save feedback. Browser storage is full.";
                    return;
                }

                close();
                toast("Thank you! Your feedback has been submitted.");
            });
    }

    /* ---------- profile dropdown ---------- */

    function setupDropdown() {
        var avatar = document.getElementById("topAvatar");
        var dropdown = document.getElementById("profileDropdown");

        if (!avatar || !dropdown) return;

        dropdown.innerHTML =
            '<a href="my-profile.html">Profile</a>' +
            '<a href="my-profile.html#myReports">My Reports</a>' +
            '<button type="button" id="feedbackBtn">Feedback</button>' +
            '<button type="button" id="changePasswordBtn">Change Password</button>' +
            '<button type="button" id="profileLogoutBtn" class="dropdown-logout">Log Out</button>';

        avatar.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();
            dropdown.classList.toggle("show");
        });

        document.addEventListener("click", function (event) {
            if (!event.target.closest(".profile-menu-container")) {
                dropdown.classList.remove("show");
            }
        });

        document.getElementById("feedbackBtn")
            .addEventListener("click", function () {
                dropdown.classList.remove("show");
                openFeedback();
            });

        document.getElementById("changePasswordBtn")
            .addEventListener("click", function () {
                dropdown.classList.remove("show");
                openPassword();
            });

        document.getElementById("profileLogoutBtn")
            .addEventListener("click", function () {
                dropdown.classList.remove("show");
                openLogout();
            });
    }

    /* ---------- start ---------- */

    function init() {
        /* Pages without the dashboard layout (e.g. my-profile) only need
           the avatar / user details, not the popups */
        var hasLayout = !!(
            document.getElementById("topAvatar") ||
            document.getElementById("logoutBtn")
        );

        if (hasLayout) {
            injectModals();
        }

        renderUserDetails();
        updateSidebarCounts();

        if (hasLayout) {
            setupDropdown();
            setupNotifications();
            setupLogout();
            setupPassword();
            setupFeedback();
        }

        refreshIcons();

        /* keep all open tabs / frames in sync */
        window.addEventListener("storage", function (event) {
            if (event.key === KEYS.notifications) fireNotificationChange();
            if (event.key === KEYS.photo) renderAvatars();
            if (event.key === KEYS.reports) updateSidebarCounts();
        });
    }

    window.SmartCivic = {
        KEYS: KEYS,
        readList: readList,
        readJSON: readJSON,
        writeJSON: writeJSON,
        escapeHTML: escapeHTML,
        getProfile: getProfile,
        getName: getName,
        getRole: getRole,
        isCitizen: isCitizen,
        getPhoto: getPhoto,
        setPhoto: setPhoto,
        removePhoto: removePhoto,
        renderAvatars: renderAvatars,
        getReports: getReports,
        updateSidebarCounts: updateSidebarCounts,
        notify: notify,
        notifyEvent: notifyEvent,
        getNotifications: getNotifications,
        openNotificationDetails: openNotificationDetails,
        onNotificationsChange: onNotificationsChange,
        timeAgo: timeAgo,
        toast: toast
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
