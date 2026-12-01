// ---------- Elements ----------
var form        = document.getElementById("registerForm");
var contactEl   = document.getElementById("contact");
var otpEl       = document.getElementById("otp");
var passEl      = document.getElementById("password");
var confirmEl   = document.getElementById("confirmPassword");
var otpBlock    = document.getElementById("otpBlock");
var otpInfo     = document.getElementById("otpInfo");
var errorMsg    = document.getElementById("errorMsg");
var successMsg  = document.getElementById("successMsg");

var otpSent = false;
var verified = false;

// ---------- Helpers ----------
function isValidContact(value) {
  return /^[0-9]{10}$/.test(value) || /^\S+@\S+\.\S+$/.test(value);
}

function clearMessages() {
  errorMsg.textContent = "";
  successMsg.textContent = "";
}

// Lock or unlock the two password fields
function setPasswordLocked(locked) {
  passEl.disabled = locked;
  confirmEl.disabled = locked;
  document.getElementById("passField").classList.toggle("locked", locked);
  document.getElementById("confirmField").classList.toggle("locked", locked);
}

// Go back to the starting state
function resetFlow() {
  otpSent = false;
  verified = false;
  otpBlock.classList.add("hidden");
  otpEl.value = "";
  otpEl.disabled = false;
  document.getElementById("verifyOtp").disabled = false;
  passEl.value = "";
  confirmEl.value = "";
  setPasswordLocked(true);
}

// ---------- Show / hide password ----------
document.querySelectorAll(".toggle").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var input = document.getElementById(btn.dataset.target);
    var showing = input.type === "text";
    input.type = showing ? "password" : "text";
    btn.classList.toggle("visible", !showing);
    btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });
});

// ---------- Send OTP ----------
function sendOtp() {
  clearMessages();
  var contact = contactEl.value.trim();

  if (!isValidContact(contact)) {
    errorMsg.textContent = "Enter a valid 10-digit phone number or email ID.";
    return;
  }

  // DEMO ONLY: replace with backend call to send a real OTP later
  otpSent = true;
  otpBlock.classList.remove("hidden");
  otpInfo.textContent = "OTP sent to " + contact + " (demo mode: type any 4 digits)";
  otpEl.focus();
}

document.getElementById("sendOtp").addEventListener("click", sendOtp);

// If the user changes the phone/email, start again
contactEl.addEventListener("input", function () {
  if (otpSent || verified) {
    resetFlow();
    clearMessages();
  }
});

// ---------- Verify OTP ----------
function verifyOtp() {
  clearMessages();
  var otp = otpEl.value.trim();

  if (!/^[0-9]{4}$/.test(otp)) {
  errorMsg.textContent = "Enter the 4-digit OTP.";
  return;
}

  // DEMO ONLY: replace with backend check. The server must verify the OTP.
  verified = true;
  otpEl.disabled = true;
  document.getElementById("verifyOtp").disabled = true;
  setPasswordLocked(false);
  successMsg.textContent = "OTP verified. Now create your password.";
  passEl.focus();
}

document.getElementById("verifyOtp").addEventListener("click", verifyOtp);

// ---------- Resend OTP ----------
document.getElementById("resendOtp").addEventListener("click", function () {
  clearMessages();
  // DEMO ONLY: replace with backend call to resend OTP
  successMsg.textContent = "OTP sent again (demo mode).";
});

// ---------- Register ----------
function register() {
  clearMessages();

  var contact = contactEl.value.trim();
  var pass = passEl.value;
  var confirm = confirmEl.value;

  if (!verified) {
    errorMsg.textContent = "Please verify your OTP first.";
  } else if (!pass || !confirm) {
    errorMsg.textContent = "Please fill in both password fields.";
  } else if (pass.length < 8) {
    errorMsg.textContent = "Password must be at least 8 characters.";
  } else if (pass !== confirm) {
    errorMsg.textContent = "Passwords do not match.";
  } else {
    // DEMO ONLY: later send contact + password to the backend to create the account
    localStorage.setItem("smartCivicContact", contact);
    window.location.href = "roles.html";
  }
}

// ---------- Form submit (Register button or Enter key) ----------
form.addEventListener("submit", function (e) {
  e.preventDefault();

  if (!otpSent) {
    sendOtp();
  } else if (!verified) {
    if (otpEl.value.trim() === "") {
      errorMsg.textContent = "Enter the OTP and click Verify.";
    } else {
      verifyOtp();
    }
  } else {
    register();
  }
});

// Start with password fields locked
setPasswordLocked(true);