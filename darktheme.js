import { supabase } from "./supabase.js";
const html = document.documentElement;
const toggleBtn = document.getElementById("themeToggle");
const icon = document.getElementById("themeIcon");
const text = document.getElementById("themeText");

// Load saved theme
if (localStorage.getItem("theme") === "dark") {
    html.classList.remove("light");
    html.classList.add("dark");

    icon.textContent = "light_mode";
    text.textContent = "Light Mode";
}

toggleBtn.addEventListener("click", () => {

    if (html.classList.contains("dark")) {

        html.classList.remove("dark");
        html.classList.add("light");

        localStorage.setItem("theme", "light");

        icon.textContent = "dark_mode";
        text.textContent = "Dark Mode";

    } else {

        html.classList.remove("light");
        html.classList.add("dark");

        localStorage.setItem("theme", "dark");

        icon.textContent = "light_mode";
        text.textContent = "Light Mode";

    }

});