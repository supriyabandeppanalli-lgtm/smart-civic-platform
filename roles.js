// Get the elements from the page
var academiaWrap = document.getElementById("academiaWrap");
var academiaCard = document.getElementById("academiaCard");
var academiaMenu = document.getElementById("academiaMenu");
var selectedMsg  = document.getElementById("selectedMsg");

// 1. Click on "Academia" -> open / close the dropdown
academiaCard.addEventListener("click", function () {
  var isOpen = academiaMenu.classList.toggle("show");
  academiaCard.classList.toggle("open", isOpen);
  academiaCard.setAttribute("aria-expanded", isOpen);
});

// 2. Click anywhere outside Academia -> close the dropdown
document.addEventListener("click", function (e) {
  if (!academiaWrap.contains(e.target)) {
    academiaMenu.classList.remove("show");
    academiaCard.classList.remove("open");
    academiaCard.setAttribute("aria-expanded", "false");
  }
});

// 3. Click on any role and open registration page
document.querySelectorAll("[data-role]").forEach(function (button) {
  button.addEventListener("click", function () {

    localStorage.setItem("smartCivicRole", button.dataset.role);

    window.location.href = "profile.html";

  });
});