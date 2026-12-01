
/* =========================================
   SMART CIVIC - REPORT.JS
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // GET ELEMENTS

    const reportForm = document.getElementById("reportForm");

    const titleInput = document.getElementById("title");
    const descriptionInput = document.getElementById("description");
    const categoryInput = document.getElementById("category");
    const locationInput = document.getElementById("location");
    const photoInput = document.getElementById("photo");

    const categorySuggestion = document.getElementById("categorySuggestion");
    const suggestionText = document.getElementById("suggestionText");

    const aiDepartment = document.getElementById("aiDepartment");
    const aiDepartmentPreview = document.getElementById("aiDepartmentPreview");
    const aiCategoryPreview = document.getElementById("aiCategory");

    const categoryButtons = document.querySelectorAll(".category-option");

    const charCount = document.getElementById("charCount");
    const fileLabel = document.getElementById("fileLabel");

    const formStage = document.getElementById("formStage");
    const reviewStage = document.getElementById("reviewStage");
    const submittedStage = document.getElementById("submittedStage");

    const editDetailsButton = document.getElementById("editDetails");
    const submitReportButton = document.getElementById("submitReport");

    const trackReportButton = document.getElementById("trackReport");
    const newReportButton = document.getElementById("newReport");
    const copyReportIdButton = document.getElementById("copyReportId");

    let detectedCategory = "";
    let detectedDepartment = "";
    let submittedReportId = "";

    const STORAGE_KEY = "smartCivicReports";

    // DEPARTMENT DATA

    const departmentData = {
        "Roads": "Roads and Infrastructure Department",
        "Water Supply": "Water Supply Department",
        "Electricity": "Electricity Department",
        "Waste Management": "Waste Management Department",
        "Public Safety": "Public Safety Department",
        "Environment": "Environment Department",
        "Other": "General Administration Department"
    };


    // CATEGORY DETECTION

    function detectCategory(text) {

        const problem = text.toLowerCase();

        const rules = [
            {
                category: "Electricity",
                keywords: [
                    "street light", "streetlight", "street lamp",
                    "light not working", "lights not working",
                    "no light", "power cut", "power failure",
                    "electricity", "electric", "electric pole",
                    "wire", "wires", "transformer",
                    "short circuit", "current problem", "power supply"
                ]
            },
            {
                category: "Water Supply",
                keywords: [
                    "water leakage", "water leak", "no water",
                    "water shortage", "pipeline", "pipe leakage",
                    "drinking water", "tap", "water supply",
                    "dirty water", "drain water", "water"
                ]
            },
            {
                category: "Waste Management",
                keywords: [
                    "garbage", "waste", "dustbin", "trash",
                    "rubbish", "litter", "waste collection",
                    "garbage collection", "overflowing dustbin",
                    "dumping", "plastic waste"
                ]
            },
            {
                category: "Public Safety",
                keywords: [
                    "accident", "unsafe", "crime", "theft",
                    "danger", "dangerous", "safety",
                    "harassment", "emergency", "broken signal",
                    "traffic signal", "signal not working"
                ]
            },
            {
                category: "Environment",
                keywords: [
                    "pollution", "air pollution", "noise pollution",
                    "tree", "trees", "cutting trees", "smoke",
                    "environment", "contamination",
                    "dirty surroundings", "open burning"
                ]
            },
            {
                category: "Roads",
                keywords: [
                    "road", "roads", "pothole", "potholes",
                    "damaged road", "road damage", "road damages",
                    "broken road", "bad road", "footpath",
                    "pavement", "street damage", "road repair",
                    "cracked road", "uneven road", "road construction"
                ]
            }
        ];

        for (const rule of rules) {
            for (const keyword of rule.keywords) {
                if (problem.includes(keyword)) {
                    return rule.category;
                }
            }
        }

        return "";
    }


    // SELECT CATEGORY

    function selectCategory(category) {

        categoryInput.value = category;

        categoryButtons.forEach(function (button) {

            button.classList.remove("selected", "active");

            if (button.dataset.category === category) {
                button.classList.add("selected");
            }

        });
    }


    categoryButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            selectCategory(button.dataset.category);

        });

    });


    // UPDATE AI SUGGESTION

    function updateAISuggestion() {

        const combinedText =
            titleInput.value.trim() + " " +
            descriptionInput.value.trim();

        const category = detectCategory(combinedText);

        if (!category) {

            categorySuggestion.hidden = true;

            detectedCategory = "";
            detectedDepartment = "";

            suggestionText.textContent = "Not detected";
            aiDepartment.textContent = "Not detected";

            if (aiCategoryPreview) {
                aiCategoryPreview.textContent = "Waiting for detection...";
            }

            if (aiDepartmentPreview) {
                aiDepartmentPreview.textContent = "Waiting for detection...";
            }

            return;
        }

        detectedCategory = category;
        detectedDepartment = departmentData[category];

        categorySuggestion.hidden = false;

        suggestionText.textContent = category;
        aiDepartment.textContent = detectedDepartment;

        if (aiCategoryPreview) {
            aiCategoryPreview.textContent = category;
        }

        if (aiDepartmentPreview) {
            aiDepartmentPreview.textContent = detectedDepartment;
        }

        selectCategory(category);

    }


    titleInput.addEventListener("input", updateAISuggestion);

    descriptionInput.addEventListener("input", function () {

        charCount.textContent = descriptionInput.value.length;

        updateAISuggestion();

    });


    // PHOTO UPLOAD - OPTIONAL

    photoInput.addEventListener("change", function () {

        const file = photoInput.files[0];

        if (!file) {
            fileLabel.textContent = "No file selected";
            return;
        }

        const allowedTypes = ["image/jpeg", "image/png"];

        if (!allowedTypes.includes(file.type)) {

            window.SmartCivic.toast("Please upload JPG, JPEG or PNG image only.", "error");

            photoInput.value = "";
            fileLabel.textContent = "No file selected";

            return;
        }

        if (file.size > 3 * 1024 * 1024) {

            window.SmartCivic.toast("Photo size should not exceed 3 MB.", "error");

            photoInput.value = "";
            fileLabel.textContent = "No file selected";

            return;
        }

        fileLabel.textContent = "Selected: " + file.name;

    });


    // PRIORITY

    function getPriority(text) {

        const words = [
            "emergency", "danger", "dangerous",
            "accident", "fire", "electric shock",
            "open manhole", "flood", "urgent",
            "life threatening"
        ];

        const lowerText = text.toLowerCase();

        return words.some(word => lowerText.includes(word))
            ? "High"
            : "Normal";
    }


    // UPDATE REVIEW PAGE

    function showReview() {

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();
        const category = categoryInput.value;
        const location = locationInput.value.trim();

        if (!title || !description || !category || !location) {

            window.SmartCivic.toast("Please fill all required details.", "error");

            return;
        }

        const department =
            departmentData[category] ||
            "General Administration Department";

        const priority = getPriority(title + " " + description);

        document.getElementById("reviewTitle").textContent = title;

        document.getElementById("reviewDescription").textContent = description;

        document.getElementById("reviewCategory").textContent = category;

        document.getElementById("reviewLocation").textContent = location;

        document.getElementById("reviewDepartment").textContent = department;

        document.getElementById("reviewPriority").textContent =
            priority + " priority";

        document.getElementById("reviewConfidence").textContent =
             detectedCategory === category ? "85% confidence" : "Category selected";

        document.getElementById("reviewCategoryPreview").textContent = category;

        document.getElementById("reviewDepartmentPreview").textContent = department;

        document.getElementById("similarReportMessage").textContent =
            "No verified nearby similar-report data is available yet.";

        formStage.hidden = true;
        reviewStage.hidden = false;
        submittedStage.hidden = true;

        updateProgress(2);

        window.scrollTo({ top: 0, behavior: "smooth" });

        refreshIcons();

    }


    // FORM SUBMIT

    reportForm.addEventListener("submit", function (event) {

        event.preventDefault();

        if (!reportForm.checkValidity()) {
            reportForm.reportValidity();
            return;
        }

        showReview();

    });
    // EDIT DETAILS AND BACK BUTTON

function goBackToForm() {

    reviewStage.hidden = true;
    submittedStage.hidden = true;
    formStage.hidden = false;

    updateProgress(1);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}

editDetailsButton.addEventListener("click", goBackToForm);

const reviewBackButton = document.getElementById("reviewBackButton");

if (reviewBackButton) {
    reviewBackButton.addEventListener("click", goBackToForm);
}

    // GENERATE REPORT ID

    function generateReportId() {

        return "SC-" +
            Date.now().toString().slice(-6) +
            Math.floor(100 + Math.random() * 900);

    }


    // READ PHOTO (resized to max 1024px so browser storage does not fill up)

    function readPhoto(file) {

        return new Promise(function (resolve, reject) {

            if (!file) {
                resolve("");
                return;
            }

            const reader = new FileReader();

            reader.onerror = function () {
                reject(new Error("Unable to read uploaded photo."));
            };

            reader.onload = function () {

                const image = new Image();

                image.onerror = function () {
                    reject(new Error("Unable to open the uploaded photo."));
                };

                image.onload = function () {

                    const maxSize = 1024;

                    const scale = Math.min(
                        1,
                        maxSize / Math.max(image.width, image.height)
                    );

                    const canvas = document.createElement("canvas");

                    canvas.width = Math.round(image.width * scale);
                    canvas.height = Math.round(image.height * scale);

                    const context = canvas.getContext("2d");

                    context.fillStyle = "#ffffff";
                    context.fillRect(0, 0, canvas.width, canvas.height);
                    context.drawImage(image, 0, 0, canvas.width, canvas.height);

                    resolve(canvas.toDataURL("image/jpeg", 0.8));

                };

                image.src = reader.result;

            };

            reader.readAsDataURL(file);

        });

    }


    // SAVE COMPLAINT

    async function saveComplaint() {

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();
        const category = categoryInput.value;
        const location = locationInput.value.trim();
        const photo = photoInput.files[0];

        if (!title || !description || !category || !location) {

            window.SmartCivic.toast("Please fill all required details.", "error");
            return;

        }

        let photoData = "";

        try {

            photoData = await readPhoto(photo);

        } catch (error) {

            window.SmartCivic.toast("Unable to read the uploaded photo. Please try again.", "error");
            return;

        }

        const reportId = generateReportId();

        const complaint = {

            id: reportId,
            reportId: reportId,

            title: title,
            description: description,
            category: category,
            location: location,

            department: departmentData[category] ||
                "General Administration Department",

            priority: getPriority(title + " " + description),

            status: "Pending",

            photo: photoData,
            photoName: photo ? photo.name : "",

            createdAt: new Date().toISOString(),

            reportedBy: window.SmartCivic.getName(),
            reporterRole: window.SmartCivic.getRole(),

            progress: 0

        };


        let complaints = [];

        try {

            const savedComplaints =
                localStorage.getItem(STORAGE_KEY);

            complaints = savedComplaints
                ? JSON.parse(savedComplaints)
                : [];

            if (!Array.isArray(complaints)) {
                complaints = [];
            }

            complaints.unshift(complaint);

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(complaints)
            );

        } catch (error) {

            window.SmartCivic.toast(
                "Unable to save this report in browser storage. Please try again with a smaller photo.",
                "error"
            );

            return;

        }


        submittedReportId = reportId;

        document.getElementById("submittedId").textContent = reportId;

        document.getElementById("submittedDept").textContent =
            complaint.department;

        formStage.hidden = true;
        reviewStage.hidden = true;
        submittedStage.hidden = false;

        updateProgress(3);

        updateComplaintCount();

        window.SmartCivic.notify(
            "Report submitted",
            reportId + " - " + title,
            "success"
        );

        window.scrollTo({ top: 0, behavior: "smooth" });

        refreshIcons();

    } // END OF saveComplaint()

    submitReportButton.addEventListener("click", function () {

        saveComplaint();

    });


    // COPY REPORT ID (copies directly, no popup)

    function copyText(text) {

        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }

        // Fallback for pages opened directly from a file (file://)
        return new Promise(function (resolve, reject) {

            const area = document.createElement("textarea");

            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";

            document.body.appendChild(area);
            area.select();

            let copied = false;

            try {
                copied = document.execCommand("copy");
            } catch (error) {
                copied = false;
            }

            area.remove();

            copied ? resolve() : reject(new Error("Copy failed"));

        });

    }

    const copyButtonHTML = copyReportIdButton.innerHTML;
    let copyResetTimer;

    copyReportIdButton.addEventListener("click", function () {

        if (!submittedReportId) return;

        function showCopyState(label, className) {

            clearTimeout(copyResetTimer);

            copyReportIdButton.classList.remove("copied", "copy-failed");

            if (className) {
                copyReportIdButton.classList.add(className);
            }

            copyReportIdButton.innerHTML =
                '<i data-lucide="' + (className === "copied" ? "check" : "copy") + '"></i> ' + label;

            refreshIcons();

            copyResetTimer = setTimeout(function () {

                copyReportIdButton.classList.remove("copied", "copy-failed");
                copyReportIdButton.innerHTML = copyButtonHTML;
                refreshIcons();

            }, 1800);

        }

        copyText(submittedReportId)
            .then(function () {
                showCopyState("Copied!", "copied");
            })
            .catch(function () {
                showCopyState("Copy failed", "copy-failed");
            });

    });


    // TRACK REPORT

    trackReportButton.addEventListener("click", function () {

        if (submittedReportId) {

            window.location.href =
                "complaints.html?reportId=" +
                encodeURIComponent(submittedReportId);

        } else {

            window.location.href = "complaints.html";

        }

    });


    // CREATE NEW REPORT

    newReportButton.addEventListener("click", function () {

        reportForm.reset();

        categoryInput.value = "";

        detectedCategory = "";
        detectedDepartment = "";
        submittedReportId = "";

        categoryButtons.forEach(function (button) {
            button.classList.remove("selected", "active");
        });

        categorySuggestion.hidden = true;

        suggestionText.textContent = "Not detected";
        aiDepartment.textContent = "Not detected";

        aiCategoryPreview.textContent = "Waiting for detection...";
        aiDepartmentPreview.textContent = "Waiting for detection...";

        charCount.textContent = "0";
        fileLabel.textContent = "No file selected";

        submittedStage.hidden = true;
        reviewStage.hidden = true;
        formStage.hidden = false;

        updateProgress(1);

        window.scrollTo({ top: 0, behavior: "smooth" });

    });


    // PROGRESS STEPS

    function updateProgress(currentStep) {

        const steps = document.querySelectorAll(".report-step");

        steps.forEach(function (step, index) {

            step.classList.remove("active", "completed");

            if (index + 1 < currentStep) {
                step.classList.add("completed");
            } else if (index + 1 === currentStep) {
                step.classList.add("active");
            }

        });

        const dot1 = document.getElementById("dot1");
        const dot2 = document.getElementById("dot2");
        const dot3 = document.getElementById("dot3");

        const line1 = document.getElementById("line1");
        const line2 = document.getElementById("line2");

        if (dot1) dot1.textContent = currentStep > 1 ? "✓" : "1";
        if (dot2) dot2.textContent = currentStep > 2 ? "✓" : "2";
        if (dot3) dot3.textContent = "3";

        if (line1) {
            line1.style.background =
                currentStep > 1 ? "#1762ff" : "#e3e9f2";
        }

        if (line2) {
            line2.style.background =
                currentStep > 2 ? "#1762ff" : "#e3e9f2";
        }

    }


    // SIDEBAR COMPLAINT COUNT

    function updateComplaintCount() {

        window.SmartCivic.updateSidebarCounts();

    }


    // ICONS

    function refreshIcons() {

        if (window.lucide) {
            window.lucide.createIcons();
        }

    }


    // INITIAL SETUP

    updateProgress(1);
    updateComplaintCount();
    refreshIcons();

});
