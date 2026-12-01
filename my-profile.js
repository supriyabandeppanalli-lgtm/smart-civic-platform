/* =========================================
   SMART CIVIC - MY PROFILE JS
   (photo upload, personal details, My Reports)
========================================= */

(function () {

    const SC = window.SmartCivic;

    const details = SC.getProfile();
    const role = SC.getRole();
    const name = SC.getName();

    // ---------- HEADER ----------

    document.getElementById("profileName").textContent = name;
    document.getElementById("profileRole").textContent = role;

    // ---------- PROFILE PHOTO ----------

    const photoInput = document.getElementById("photoInput");
    const removePhotoBtn = document.getElementById("removePhotoBtn");
    const photoMessage = document.getElementById("photoMessage");

    function showPhotoMessage(text, isError) {
        photoMessage.textContent = text;
        photoMessage.style.color = isError ? "#dc2626" : "#059669";
    }

    function updatePhotoButtons() {
        removePhotoBtn.hidden = !SC.getPhoto();
    }

    function openPhotoPicker() {
        photoInput.click();
    }

    document.getElementById("changePhotoBtn")
        .addEventListener("click", openPhotoPicker);

    document.getElementById("changePhotoLink")
        .addEventListener("click", openPhotoPicker);

    document.getElementById("profileAvatar")
        .addEventListener("click", openPhotoPicker);

    photoInput.addEventListener("change", function () {

        const file = photoInput.files[0];

        if (!file) return;

        SC.setPhoto(file)
            .then(function () {
                showPhotoMessage("Profile photo updated.", false);
                updatePhotoButtons();
                SC.notify("Profile photo updated", "Your new photo is now shown on every page.", "success");
            })
            .catch(function (error) {
                showPhotoMessage(error.message, true);
            })
            .finally(function () {
                photoInput.value = "";
            });

    });

    removePhotoBtn.addEventListener("click", function () {
        SC.removePhoto();
        showPhotoMessage("Profile photo removed.", false);
        updatePhotoButtons();
    });

    updatePhotoButtons();

    // ---------- PERSONAL DETAILS (unchanged) ----------

    const container = document.getElementById("profileDetails");

    if (Object.keys(details).length === 0) {
        container.textContent = "No profile details found. Please complete your profile.";
    } else {
        Object.entries(details).forEach(([key, value]) => {
            if (
                value === "" ||
                value === null ||
                value === undefined
            ) return;

            const item = document.createElement("div");
            item.className = "detail-item";

            const label = document.createElement("p");
            label.textContent = key
                .replace(/([A-Z])/g, " $1")
                .replace(/^./, char => char.toUpperCase());

            const content = document.createElement("h3");
            content.textContent = Array.isArray(value)
                ? value.join(", ")
                : String(value);

            item.append(label, content);
            container.appendChild(item);
        });
    }

    // ---------- MY REPORTS ----------

    function reportId(report) {
        return report.reportId || report.id || "";
    }

    function formatDate(value) {
        const date = new Date(value);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function renderMyReports() {

        const list = document.getElementById("myReportsList");

        // Reports saved by this account (older reports had no name saved)
        const mine = SC.getReports()
            .filter(function (report) {
                return !report.reportedBy || report.reportedBy === name;
            })
            .sort(function (a, b) {
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            });

        document.getElementById("myReportsCount").textContent = mine.length;

        if (mine.length === 0) {
            list.innerHTML =
                '<p class="my-reports-empty">You have not reported any problems yet. ' +
                '<a href="report.html">Report a problem</a></p>';
            return;
        }

        list.innerHTML = mine.map(function (report) {

            const status = report.status || "Pending";
            const statusClass = status.toLowerCase().replace(/\s+/g, "-");
            const id = reportId(report);

            return (
                '<a class="my-report-item" href="complaints.html?reportId=' +
                    encodeURIComponent(id) + '">' +

                    '<div class="my-report-main">' +
                        '<span class="my-report-id">' + SC.escapeHTML(id) + "</span>" +
                        "<h3>" + SC.escapeHTML(report.title || "Untitled report") + "</h3>" +
                        "<p>" +
                            SC.escapeHTML(report.category || "Other") + " &middot; " +
                            SC.escapeHTML(report.location || "Location not provided") +
                            (formatDate(report.createdAt) ? " &middot; " + formatDate(report.createdAt) : "") +
                        "</p>" +
                    "</div>" +

                    '<span class="my-report-status ' + statusClass + '">' +
                        SC.escapeHTML(status) +
                    "</span>" +

                "</a>"
            );

        }).join("");
    }

    renderMyReports();

    // Scroll to My Reports when opened from the profile menu
    if (window.location.hash === "#myReports") {
        document.getElementById("myReports").scrollIntoView();
    }

})();
