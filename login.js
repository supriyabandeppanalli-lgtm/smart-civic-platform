// Show / hide password
document.querySelectorAll(".toggle").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var input = document.getElementById(btn.dataset.target);
    var showing = input.type === "text";
    input.type = showing ? "password" : "text";
    btn.classList.toggle("visible", !showing);
    btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
  });
});

// Login form check
document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();

  var error = document.getElementById("errorMsg");
  var email = document.getElementById("email").value.trim();
  var pass = document.getElementById("password").value;

  if (!email || !pass) {
    error.textContent = "Please enter your email and password.";
  } else if (!/^\S+@\S+\.\S+$/.test(email)) {
    error.textContent = "Enter a valid email address.";
  } else if (pass.length < 8) {
    error.textContent = "Password must be at least 8 characters.";
  } else {
    error.textContent = "";

    // LATER: check the email and password with the backend / Firebase here.
    // For now, go to the role selection page.
    window.location.href = "roles.html";
  }
});