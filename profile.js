
const role = localStorage.getItem("smartCivicRole") || "Citizen";

document.getElementById("roleTitle").textContent =
  role + " Registration";

const roleFields = document.getElementById("roleFields");

function addField(label, name, type = "text", required = true, options = []) {
  const wrapper = document.createElement("div");

  const fieldLabel = document.createElement("label");
  fieldLabel.textContent = label + (required ? " *" : " (Optional)");

  let field;

  if (type === "select") {
    field = document.createElement("select");
    field.innerHTML = '<option value="">Select ' + label + '</option>';

    options.forEach(option => {
      const item = document.createElement("option");
      item.value = option;
      item.textContent = option;
      field.appendChild(item);
    });
  } else {
    field = document.createElement("input");
    field.type = type;
    field.placeholder = "Enter " + label;
  }

  field.name = name;
  field.required = required;

  wrapper.appendChild(fieldLabel);
  wrapper.appendChild(field);
  roleFields.appendChild(wrapper);
}

function addSection(title) {
  const heading = document.createElement("h3");
  heading.textContent = title;
  roleFields.appendChild(heading);
}

// Citizen Only Details
if (role.trim().toLowerCase() === "citizen") {

  addSection("Citizen Identity Details");

  addField("Aadhaar Card Number", "aadhaarNumber", "text", false);
  addField("PAN Card Number", "panNumber", "text", false);

  // Aadhaar validation
  const aadhaarInput = roleFields.querySelector(
    'input[name="aadhaarNumber"]'
  );

  aadhaarInput.maxLength = 12;
  aadhaarInput.minLength = 12;
  aadhaarInput.inputMode = "numeric";
  aadhaarInput.pattern = "[0-9]{12}";
  aadhaarInput.placeholder = "Enter 12-digit Aadhaar number";

  // PAN validation
  const panInput = roleFields.querySelector(
    'input[name="panNumber"]'
  );

  panInput.maxLength = 10;
  panInput.minLength = 10;
  panInput.pattern = "[A-Z]{5}[0-9]{4}[A-Z]";
  panInput.placeholder = "Enter PAN number";

  panInput.addEventListener("input", function () {
    this.value = this.value.toUpperCase();
  });
}

// Academia roles
const academiaRoles = [
  "Students",
  "Research Scholars",
  "Research Scholar",
  "Faculty Members",
  "Faculty Member",
  "Other Academic Staff"
];

if (academiaRoles.includes(role)) {
  addSection("Academic Details");

  
  if (role === "Students") {
    addField("College Name", "college");
    addField("USN ID", "studentId");
    addField("Course", "course", "text", true);
    addField("Branch", "department");
    addField("Current Year of Study", "year", "select", true,
      ["1st Year", "2nd Year", "3rd Year", "4th Year"]);
    addField("Skills", "skills", "text", true);
    addField("Area of Interest", "interest", "text", false);
  }


  if (role === "Research Scholars" || role === "Research Scholar") {
    addField("College / University Name", "college");
    addField("Research Scholar ID", "researchId");
    addField("Research Programme", "programme", "text", true);
    addField("Research Department / Field", "department");
    addField("Research Area / Topic", "researchTopic");
    addField("Research Area of Interest", "interest", "text", false);
    addField("Research Skills", "skills", "text", true);
    addField("Research Supervisor Name", "supervisor");
    addField("Expected Year of Completion", "completionYear", "number");
  }
  if (role === "Faculty Members" || role === "Faculty Member") {
  addField("College / University Name", "college");
  addField("Faculty / Employee ID", "employeeId");
  addField("Highest Qualification", "qualification");
  addField("Department", "department");

  // Designation dropdown
  addField("Designation", "designation", "select", true,
    [
      "Professor",
      "Associate Professor",
      "Assistant Professor",
      "Lecturer",
      "HOD (Head of Department)",
      "Dean",
      "Other"
    ]);

  // Job Role field - initially hidden
  const designationField = roleFields.querySelector('select[name="designation"]');

  const otherJobWrapper = document.createElement("div");

  const otherJobLabel = document.createElement("label");
  otherJobLabel.textContent = "Enter Your Job Role *";

  const otherJobInput = document.createElement("input");
  otherJobInput.type = "text";
  otherJobInput.name = "otherJobRole";
  otherJobInput.placeholder = "Enter Your Job Role";
  otherJobInput.disabled = true;

  otherJobWrapper.appendChild(otherJobLabel);
  otherJobWrapper.appendChild(otherJobInput);
  roleFields.appendChild(otherJobWrapper);

  otherJobWrapper.style.display = "none";

  designationField.addEventListener("change", function () {
    if (this.value === "Other") {
      otherJobWrapper.style.display = "block";
      otherJobInput.disabled = false;
      otherJobInput.required = true;
    } else {
      otherJobWrapper.style.display = "none";
      otherJobInput.disabled = true;
      otherJobInput.required = false;
      otherJobInput.value = "";
    }
  });

  addField("Areas of Expertise", "expertise", "text", false);
  addField("Research Interest", "researchInterest", "text", false);
  addField("Years of Experience", "experience", "number", false);
  addField("Skills", "skills", "text", true);
}

  if (role === "Other Academic Staff") {
    addField("College / University Name", "college");
    addField("Department / Office", "department");
    addField("Job Role", "jobRole", "select", true,
      ["Lab Assistant", "Librarian", "Office Staff", "Administrative Staff", "Other"]);
  }
}

// Industry
if (role === "Industry") {
  addSection("Industry Details");

  addField("Company Name", "company");
  addField("Company Email Address", "companyEmail", "email");
  addField("Employee ID", "employeeId");
  addField("Industry Type", "industryType", "select", true,
    ["IT", "Manufacturing", "Construction", "Healthcare", "Education", "Other"]);
  addField("Job Designation", "designation");
  addField("Department", "department");
  addField("Areas of Expertise", "expertise", "text", false);
  addField("Technical Skills", "skills", "text", true);
  addField("Years of Experience", "experience", "number", false);
}

// Government
if (role === "Government") {
  addSection("Government Details");

  addField("Government Department Name", "govDepartment");
  addField("Organization / Office Name", "office");
  addField("Official Email Address", "officialEmail", "email");
  addField("Employee ID", "employeeId");
  addField("Designation", "designation");
  addField("Department / Division", "division");
  addField("Area of Responsibility", "responsibility");
  addField("Expertise / Skills", "skills", "text", false);
  addField("Years of Experience", "experience", "number", false);
}

// Karnataka district suggestions
const districts = [
  "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural",
  "Bengaluru Urban", "Bidar", "Chamarajanagar", "Chikkaballapur",
  "Chikkamagaluru", "Chitradurga", "Dakshina Kannada",
  "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri",
  "Kalaburagi", "Kodagu", "Kolar", "Koppal", "Mandya",
  "Mysuru", "Raichur", "Ramanagara", "Shivamogga",
  "Tumakuru", "Udupi", "Uttara Kannada", "Vijayapura",
  "Yadgir", "Vijayanagara"
];

const state = document.getElementById("state");
const district = document.getElementById("district");
const districtList = document.getElementById("districtList");

function updateDistrictSuggestions() {
  districtList.innerHTML = "";

  // Karnataka suggestions are included.
  // For other states, users can enter their district manually.
  if (state.value === "Karnataka") {
    districts.forEach(name => {
      const option = document.createElement("option");
      option.value = name;
      districtList.appendChild(option);
    });
  }
}

state.addEventListener("change", function () {
  district.value = "";
  updateDistrictSuggestions();
});

// Fill the form with saved details when the user opens "Edit Profile"
(function fillSavedProfile() {
  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem("smartCivicProfile") || "{}");
  } catch (error) {
    saved = {};
  }

  if (!saved || !saved.fullName) return;

  document.getElementById("fullName").value = saved.fullName || "";

  state.value = saved.state || "";
  updateDistrictSuggestions();

  district.value = saved.district || "";
  document.getElementById("locality").value = saved.locality || "";

  // Role specific fields are filled only when the role is unchanged
  if (saved.role !== role) return;

  roleFields.querySelectorAll("[name]").forEach(function (field) {
    if (saved[field.name] !== undefined && field.name !== "otherJobRole") {
      field.value = saved[field.name];
    }
  });

  const designation = roleFields.querySelector('select[name="designation"]');
  const otherJob = roleFields.querySelector('input[name="otherJobRole"]');

  if (designation && otherJob && designation.value === "Other") {
    designation.dispatchEvent(new Event("change"));
    otherJob.value = saved.otherJobRole || "";
  }
})();

// Submit form (front-end demo only)
document.getElementById("profileForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const formData = new FormData(this);
    const details = Object.fromEntries(formData.entries());

    details.role = role;
    details.fullName = document.getElementById("fullName").value.trim();
    details.state = state.value;
    details.district = district.value;
    details.locality = document.getElementById("locality").value;

    // Save complete user profile
    localStorage.setItem("smartCivicProfile", JSON.stringify(details));

    // Go to dashboard
    window.location.href = "dashboard.html";
});
